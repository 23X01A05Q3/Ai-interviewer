from flask import Flask
from flask_cors import CORS
from flask_pymongo import PyMongo
from config import Config

# Import models
from models.user import User
from models.interview import Interview
from models.analysis import Analysis

# Import services
from services.ai_analyzer import AIAnalyzer
from services.ai_agent import AIAgent
from services.speech_service import SpeechService
from services.live_interview_service import LiveInterviewService

# Import routes
from routes.auth_routes import init_auth_routes
from routes.interview_routes import init_interview_routes
from routes.analysis_routes import init_analysis_routes
from routes.agent_routes import init_agent_routes
from routes.live_interview_routes import init_live_interview_routes

import os


def create_app():
    app = Flask(__name__)
    app.config['MONGO_URI'] = Config.MONGO_URI
    app.config['SECRET_KEY'] = Config.SECRET_KEY

    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Initialize MongoDB
    mongo = PyMongo(app)
    db = mongo.db

    # Initialize models
    user_model = User(db)
    interview_model = Interview(db)
    analysis_model = Analysis(db)

    # Initialize services
    ai_analyzer = AIAnalyzer()
    ai_agent = AIAgent()
    speech_service = SpeechService()
    live_service = LiveInterviewService()

    # Register routes
    auth_bp = init_auth_routes(user_model)
    interview_bp = init_interview_routes(interview_model, ai_analyzer, ai_agent)
    analysis_bp = init_analysis_routes(analysis_model)
    agent_bp = init_agent_routes(ai_agent, interview_model, user_model)
    live_bp = init_live_interview_routes(live_service, interview_model)

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(interview_bp, url_prefix='/api/interview')
    app.register_blueprint(analysis_bp, url_prefix='/api/analysis')
    app.register_blueprint(agent_bp, url_prefix='/api/agent')
    app.register_blueprint(live_bp, url_prefix='/api/live-interview')

    # Health check
    @app.route('/api/health')
    def health():
        return {"status": "healthy", "message": "AI Interview Analyzer API is running"}

    # Create upload folder
    os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)

    return app


if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, port=5000)