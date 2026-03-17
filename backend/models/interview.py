from datetime import datetime
from bson import ObjectId


class Interview:
    def __init__(self, db):
        self.collection = db['interviews']

    def create_interview(self, user_id, interview_data):
        interview = {
            "user_id": ObjectId(user_id),
            "type": interview_data.get("type", "technical"),  # technical, behavioral, hr
            "role": interview_data.get("role", "Software Engineer"),
            "difficulty": interview_data.get("difficulty", "medium"),
            "questions": [],
            "responses": [],
            "status": "in_progress",
            "created_at": datetime.utcnow(),
            "completed_at": None,
            "overall_score": None,
            "analysis": None
        }

        result = self.collection.insert_one(interview)
        return str(result.inserted_id)

    def add_question_response(self, interview_id, question, response, question_number):
        self.collection.update_one(
            {"_id": ObjectId(interview_id)},
            {
                "$push": {
                    "questions": {
                        "number": question_number,
                        "text": question,
                        "asked_at": datetime.utcnow()
                    },
                    "responses": {
                        "number": question_number,
                        "text": response,
                        "answered_at": datetime.utcnow()
                    }
                }
            }
        )

    def complete_interview(self, interview_id, analysis):
        self.collection.update_one(
            {"_id": ObjectId(interview_id)},
            {
                "$set": {
                    "status": "completed",
                    "completed_at": datetime.utcnow(),
                    "overall_score": analysis.get("overall_score"),
                    "analysis": analysis
                }
            }
        )

    def get_interview(self, interview_id):
        return self.collection.find_one({"_id": ObjectId(interview_id)})

    def get_user_interviews(self, user_id, limit=20):
        interviews = self.collection.find(
            {"user_id": ObjectId(user_id)}
        ).sort("created_at", -1).limit(limit)
        return list(interviews)

    def get_user_stats(self, user_id):
        pipeline = [
            {"$match": {"user_id": ObjectId(user_id), "status": "completed"}},
            {"$group": {
                "_id": None,
                "total_interviews": {"$sum": 1},
                "avg_score": {"$avg": "$overall_score"},
                "max_score": {"$max": "$overall_score"},
                "min_score": {"$min": "$overall_score"}
            }}
        ]
        result = list(self.collection.aggregate(pipeline))
        if result:
            return result[0]
        return {"total_interviews": 0, "avg_score": 0, "max_score": 0, "min_score": 0}