from datetime import datetime
from bson import ObjectId


class Analysis:
    def __init__(self, db):
        self.collection = db['analyses']

    def save_analysis(self, interview_id, user_id, analysis_data):
        analysis = {
            "interview_id": ObjectId(interview_id),
            "user_id": ObjectId(user_id),
            "overall_score": analysis_data.get("overall_score", 0),
            "category_scores": analysis_data.get("category_scores", {}),
            "strengths": analysis_data.get("strengths", []),
            "weaknesses": analysis_data.get("weaknesses", []),
            "suggestions": analysis_data.get("suggestions", []),
            "detailed_feedback": analysis_data.get("detailed_feedback", []),
            "improvement_plan": analysis_data.get("improvement_plan", ""),
            "created_at": datetime.utcnow()
        }

        result = self.collection.insert_one(analysis)
        return str(result.inserted_id)

    def get_analysis(self, interview_id):
        return self.collection.find_one({"interview_id": ObjectId(interview_id)})

    def get_user_analyses(self, user_id):
        return list(self.collection.find(
            {"user_id": ObjectId(user_id)}
        ).sort("created_at", -1))

    def get_progress_data(self, user_id):
        pipeline = [
            {"$match": {"user_id": ObjectId(user_id)}},
            {"$sort": {"created_at": 1}},
            {"$project": {
                "date": "$created_at",
                "overall_score": 1,
                "category_scores": 1
            }}
        ]
        return list(self.collection.aggregate(pipeline))