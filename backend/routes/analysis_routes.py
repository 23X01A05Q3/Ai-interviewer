from flask import Blueprint, request, jsonify
from routes.auth_routes import token_required
from routes.interview_routes import serialize_doc

analysis_bp = Blueprint('analysis', __name__)


def init_analysis_routes(analysis_model):
    @analysis_bp.route('/<interview_id>', methods=['GET'])
    @token_required
    def get_analysis(current_user_id, interview_id):
        analysis = analysis_model.get_analysis(interview_id)
        if not analysis:
            return jsonify({"error": "Analysis not found"}), 404
        return jsonify({"analysis": serialize_doc(analysis)})

    @analysis_bp.route('/progress', methods=['GET'])
    @token_required
    def get_progress(current_user_id):
        progress = analysis_model.get_progress_data(current_user_id)
        return jsonify({"progress": serialize_doc(progress)})

    @analysis_bp.route('/history', methods=['GET'])
    @token_required
    def get_analysis_history(current_user_id):
        analyses = analysis_model.get_user_analyses(current_user_id)
        return jsonify({"analyses": serialize_doc(analyses)})

    return analysis_bp