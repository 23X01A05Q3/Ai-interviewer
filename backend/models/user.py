from datetime import datetime
from bson import ObjectId
import bcrypt


class User:
    def __init__(self, db):
        self.collection = db['users']

    def create_user(self, name, email, password):
        """Create a new user"""
        if self.collection.find_one({"email": email}):
            return None, "Email already exists"

        hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())

        user = {
            "name": name,
            "email": email,
            "password": hashed_password,
            "created_at": datetime.utcnow(),
            "profile": {
                "target_role": "",
                "experience_level": "fresher",
                "skills": [],
                "interviews_completed": 0,
                "average_score": 0
            }
        }

        result = self.collection.insert_one(user)
        return str(result.inserted_id), None

    def find_by_email(self, email):
        return self.collection.find_one({"email": email})

    def find_by_id(self, user_id):
        return self.collection.find_one({"_id": ObjectId(user_id)})

    def verify_password(self, stored_password, provided_password):
        return bcrypt.checkpw(provided_password.encode('utf-8'), stored_password)

    def update_profile(self, user_id, profile_data):
        self.collection.update_one(
            {"_id": ObjectId(user_id)},
            {"$set": {"profile": profile_data}}
        )

    def update_stats(self, user_id, new_score):
        user = self.find_by_id(user_id)
        if user:
            profile = user.get('profile', {})
            completed = profile.get('interviews_completed', 0) + 1
            current_avg = profile.get('average_score', 0)
            new_avg = ((current_avg * (completed - 1)) + new_score) / completed

            self.collection.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": {
                    "profile.interviews_completed": completed,
                    "profile.average_score": round(new_avg, 1)
                }}
            )