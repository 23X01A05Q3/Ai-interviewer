from flask import Blueprint, request, jsonify
from routes.auth_routes import token_required
from services.question_bank import get_questions
from bson import ObjectId
import json

interview_bp = Blueprint('interview', __name__)


def serialize_doc(doc):
    """Convert MongoDB document to JSON serializable dict"""
    if doc is None:
        return None
    if isinstance(doc, list):
        return [serialize_doc(d) for d in doc]
    if isinstance(doc, dict):
        result = {}
        for key, value in doc.items():
            if isinstance(value, ObjectId):
                result[key] = str(value)
            elif isinstance(value, dict):
                result[key] = serialize_doc(value)
            elif isinstance(value, list):
                result[key] = serialize_doc(value)
            else:
                result[key] = value
        return result
    return doc


def init_interview_routes(interview_model, ai_analyzer, ai_agent):
    @interview_bp.route('/start', methods=['POST'])
    @token_required
    def start_interview(current_user_id):
        data = request.get_json()

        interview_type = data.get('type', 'technical')
        role = data.get('role', 'Software Engineer')
        difficulty = data.get('difficulty', 'medium')
        num_questions = data.get('num_questions', 5)

        # Create interview record
        interview_id = interview_model.create_interview(current_user_id, {
            "type": interview_type,
            "role": role,
            "difficulty": difficulty
        })

        # Get questions
        questions = get_questions(interview_type, role, difficulty, num_questions)

        # Also try to generate AI questions if available
        ai_questions = []
        for i in range(min(2, num_questions)):
            ai_q = ai_agent.generate_interview_question(
                role, interview_type, difficulty,
                previous_questions=questions + ai_questions
            )
            if ai_q:
                ai_questions.append(ai_q)

        # Mix questions
        all_questions = questions[:num_questions - len(ai_questions)] + ai_questions

        return jsonify({
            "interview_id": interview_id,
            "questions": all_questions,
            "type": interview_type,
            "role": role,
            "difficulty": difficulty,
            "total_questions": len(all_questions)
        })

    @interview_bp.route('/submit-answer', methods=['POST'])
    @token_required
    def submit_answer(current_user_id):
        data = request.get_json()

        interview_id = data.get('interview_id')
        question = data.get('question')
        answer = data.get('answer')
        question_number = data.get('question_number')
        role = data.get('role', 'Software Engineer')
        interview_type = data.get('type', 'technical')

        if not all([interview_id, question, answer]):
            return jsonify({"error": "Missing required fields"}), 400

        # Save Q&A
        interview_model.add_question_response(
            interview_id, question, answer, question_number
        )

        # Analyze individual response
        analysis = ai_analyzer.analyze_response(question, answer, role, interview_type)

        return jsonify({
            "question_number": question_number,
            "analysis": analysis
        })

    @interview_bp.route('/complete', methods=['POST'])
    @token_required
    def complete_interview(current_user_id):
        data = request.get_json()

        interview_id = data.get('interview_id')
        questions = data.get('questions', [])
        responses = data.get('responses', [])
        role = data.get('role', 'Software Engineer')
        interview_type = data.get('type', 'technical')

        if not interview_id:
            return jsonify({"error": "Interview ID is required"}), 400

        # Generate overall analysis
        analysis = ai_analyzer.generate_overall_analysis(
            questions, responses, role, interview_type
        )

        # Save analysis and complete interview
        interview_model.complete_interview(interview_id, analysis)

        return jsonify({
            "interview_id": interview_id,
            "analysis": analysis
        })

    @interview_bp.route('/history', methods=['GET'])
    @token_required
    def get_history(current_user_id):
        interviews = interview_model.get_user_interviews(current_user_id)
        return jsonify({"interviews": serialize_doc(interviews)})

    @interview_bp.route('/<interview_id>', methods=['GET'])
    @token_required
    def get_interview(current_user_id, interview_id):
        interview = interview_model.get_interview(interview_id)
        if not interview:
            return jsonify({"error": "Interview not found"}), 404
        return jsonify({"interview": serialize_doc(interview)})

    @interview_bp.route('/stats', methods=['GET'])
    @token_required
    def get_stats(current_user_id):
        stats = interview_model.get_user_stats(current_user_id)
        return jsonify({"stats": serialize_doc(stats)})

    return interview_bp