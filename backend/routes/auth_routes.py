from flask import Blueprint, request, jsonify
import jwt
import datetime
from config import Config
from functools import wraps

auth_bp = Blueprint('auth', __name__)


def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({"error": "Token is missing"}), 401

        try:
            if token.startswith('Bearer '):
                token = token[7:]
            data = jwt.decode(token, Config.SECRET_KEY, algorithms=["HS256"])
            kwargs['current_user_id'] = data['user_id']
        except jwt.ExpiredSignatureError:
            return jsonify({"error": "Token has expired"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"error": "Token is invalid"}), 401

        return f(*args, **kwargs)
    return decorated


def init_auth_routes(user_model):
    @auth_bp.route('/register', methods=['POST'])
    def register():
        data = request.get_json()

        if not data or not data.get('email') or not data.get('password') or not data.get('name'):
            return jsonify({"error": "Name, email and password are required"}), 400

        user_id, error = user_model.create_user(
            name=data['name'],
            email=data['email'],
            password=data['password']
        )

        if error:
            return jsonify({"error": error}), 400

        token = jwt.encode({
            'user_id': user_id,
            'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=Config.JWT_EXPIRATION_HOURS)
        }, Config.SECRET_KEY, algorithm="HS256")

        return jsonify({
            "message": "User created successfully",
            "token": token,
            "user_id": user_id
        }), 201

    @auth_bp.route('/login', methods=['POST'])
    def login():
        data = request.get_json()

        if not data or not data.get('email') or not data.get('password'):
            return jsonify({"error": "Email and password are required"}), 400

        user = user_model.find_by_email(data['email'])

        if not user or not user_model.verify_password(user['password'], data['password']):
            return jsonify({"error": "Invalid email or password"}), 401

        token = jwt.encode({
            'user_id': str(user['_id']),
            'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=Config.JWT_EXPIRATION_HOURS)
        }, Config.SECRET_KEY, algorithm="HS256")

        return jsonify({
            "message": "Login successful",
            "token": token,
            "user": {
                "id": str(user['_id']),
                "name": user['name'],
                "email": user['email'],
                "profile": user.get('profile', {})
            }
        })

    @auth_bp.route('/profile', methods=['GET'])
    @token_required
    def get_profile(current_user_id):
        user = user_model.find_by_id(current_user_id)
        if not user:
            return jsonify({"error": "User not found"}), 404

        return jsonify({
            "id": str(user['_id']),
            "name": user['name'],
            "email": user['email'],
            "profile": user.get('profile', {})
        })

    @auth_bp.route('/profile', methods=['PUT'])
    @token_required
    def update_profile(current_user_id):
        data = request.get_json()
        user_model.update_profile(current_user_id, data)
        return jsonify({"message": "Profile updated successfully"})

    return auth_bp