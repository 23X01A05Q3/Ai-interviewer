from flask import Blueprint, request, jsonify
from routes.auth_routes import token_required
from datetime import datetime
from bson import ObjectId

live_bp = Blueprint('live_interview', __name__)


def init_live_interview_routes(live_service, interview_model):
    
    @live_bp.route('/start-live', methods=['POST'])
    @token_required
    def start_live_interview(current_user_id):
        """Start a live voice interview session"""
        data = request.get_json()
        
        session = {
            "user_id": ObjectId(current_user_id),
            "type": data.get('type', 'technical'),
            "role": data.get('role', 'Software Engineer'),
            "started_at": datetime.utcnow(),
            "questions": [],
            "responses": [],
            "status": "active"
        }
        
        # Generate first question
        first_question = live_service.generate_question({
            "role": session['role'],
            "type": session['type'],
            "questions_count": 0,
            "last_topic": "Introduction"
        })
        
        session['questions'].append({
            "text": first_question,
            "asked_at": datetime.utcnow()
        })
        
        # Save session
        session_id = interview_model.create_interview(current_user_id, session)
        
        return jsonify({
            "session_id": session_id,
            "first_question": first_question,
            "status": "started"
        })
    
    @live_bp.route('/process-speech', methods=['POST'])
    @token_required
    def process_speech(current_user_id):
        """Process user's spoken response"""
        data = request.get_json()
        
        session_id = data.get('session_id')
        transcript = data.get('transcript')
        question = data.get('question')
        
        if not all([session_id, transcript, question]):
            return jsonify({"error": "Missing required fields"}), 400
        
        # Analyze speech
        analysis = live_service.analyze_speech(transcript, question)
        
        # Generate feedback speech
        feedback_text = live_service.generate_feedback_speech(analysis)
        
        # Save response
        interview_model.add_question_response(
            session_id, 
            question, 
            transcript, 
            len(interview_model.get_interview(session_id).get('responses', [])) + 1
        )
        
        # Update with analysis
        interview = interview_model.get_interview(session_id)
        if interview and 'responses' in interview:
            responses = interview['responses']
            if responses:
                responses[-1]['analysis'] = analysis
        
        return jsonify({
            "analysis": analysis,
            "feedback_speech": feedback_text,
            "status": "processed"
        })
    
    @live_bp.route('/next-question', methods=['POST'])
    @token_required
    def get_next_question(current_user_id):
        """Generate next interview question"""
        data = request.get_json()
        session_id = data.get('session_id')
        
        interview = interview_model.get_interview(session_id)
        if not interview:
            return jsonify({"error": "Session not found"}), 404
        
        context = {
            "role": interview.get('role'),
            "type": interview.get('type'),
            "questions_count": len(interview.get('questions', [])),
            "last_topic": interview.get('questions', [{}])[-1].get('text', '')
        }
        
        next_question = live_service.generate_question(context)
        
        # Save question
        interview_model.collection.update_one(
            {"_id": ObjectId(session_id)},
            {"$push": {"questions": {"text": next_question, "asked_at": datetime.utcnow()}}}
        )
        
        return jsonify({
            "question": next_question,
            "question_number": len(interview.get('questions', [])) + 1
        })
    
    @live_bp.route('/end-live', methods=['POST'])
    @token_required
    def end_live_interview(current_user_id):
        """End live interview and get comprehensive analysis"""
        data = request.get_json()
        session_id = data.get('session_id')
        
        interview = interview_model.get_interview(session_id)
        if not interview:
            return jsonify({"error": "Session not found"}), 404
        
        # Generate overall analysis
        overall_analysis = live_service.get_overall_speaking_analysis(interview)
        
        # Update interview
        interview_model.collection.update_one(
            {"_id": ObjectId(session_id)},
            {"$set": {
                "status": "completed",
                "ended_at": datetime.utcnow(),
                "speaking_analysis": overall_analysis
            }}
        )
        
        return jsonify({
            "session_id": session_id,
            "analysis": overall_analysis
        })
    
    return live_bp