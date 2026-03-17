from flask import Blueprint, request, jsonify
from routes.auth_routes import token_required

agent_bp = Blueprint('agent', __name__)


def init_agent_routes(ai_agent, interview_model, user_model):
    @agent_bp.route('/chat', methods=['POST'])
    @token_required
    def chat(current_user_id):
        data = request.get_json()
        message = data.get('message')
        chat_history = data.get('history', [])

        if not message:
            return jsonify({"error": "Message is required"}), 400

        # Get user context
        user = user_model.find_by_id(current_user_id)
        stats = interview_model.get_user_stats(current_user_id)

        context = {
            "avg_score": stats.get('avg_score', 0) if stats else 0,
            "total_interviews": stats.get('total_interviews', 0) if stats else 0,
            "target_role": user.get('profile', {}).get('target_role', '') if user else '',
            "experience_level": user.get('profile', {}).get('experience_level', '') if user else '',
            "recent_weaknesses": [],
            "recent_strengths": []
        }

        # Get recent analysis for context
        recent_interviews = interview_model.get_user_interviews(current_user_id, limit=3)
        for interview in recent_interviews:
            analysis = interview.get('analysis', {})
            if analysis:
                context['recent_weaknesses'].extend(analysis.get('weaknesses', [])[:2])
                context['recent_strengths'].extend(analysis.get('strengths', [])[:2])

        # Build messages with history
        messages = []
        for msg in chat_history[-10:]:  # Keep last 10 messages for context
            messages.append({
                "role": msg.get("role", "user"),
                "content": msg.get("content", "")
            })
        messages.append({"role": "user", "content": message})

        result = ai_agent.chat(messages, context)

        return jsonify({
            "response": result['response'],
            "status": result['status']
        })

    @agent_bp.route('/suggest-answer', methods=['POST'])
    @token_required
    def suggest_answer(current_user_id):
        data = request.get_json()
        question = data.get('question')
        role = data.get('role', 'Software Engineer')
        user_answer = data.get('user_answer')

        if not question:
            return jsonify({"error": "Question is required"}), 400

        suggestion = ai_agent.get_answer_suggestion(question, role, user_answer)
        return jsonify({"suggestion": suggestion})

    @agent_bp.route('/generate-question', methods=['POST'])
    @token_required
    def generate_question(current_user_id):
        data = request.get_json()
        role = data.get('role', 'Software Engineer')
        interview_type = data.get('type', 'technical')
        difficulty = data.get('difficulty', 'medium')

        question = ai_agent.generate_interview_question(role, interview_type, difficulty)
        if question:
            return jsonify({"question": question})
        return jsonify({"error": "Failed to generate question"}), 500

    return agent_bp