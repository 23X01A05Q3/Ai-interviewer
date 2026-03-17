import openai
import json
from config import Config


class AIAnalyzer:
    def __init__(self):
        self.client = openai.OpenAI(api_key=Config.OPENAI_API_KEY)

    def analyze_response(self, question, response, role, interview_type):
        """Analyze a single interview response"""
        prompt = f"""
        You are an expert interview coach. Analyze this interview response.

        Interview Type: {interview_type}
        Target Role: {role}
        Question: {question}
        Candidate's Response: {response}

        Provide analysis in the following JSON format:
        {{
            "score": <score out of 10>,
            "relevance": <how relevant the answer is, score out of 10>,
            "clarity": <how clear and structured the answer is, score out of 10>,
            "depth": <depth of knowledge shown, score out of 10>,
            "communication": <communication quality, score out of 10>,
            "feedback": "<detailed feedback paragraph>",
            "ideal_answer_points": ["<key point 1>", "<key point 2>", ...],
            "improvement_tips": ["<tip 1>", "<tip 2>", ...]
        }}

        Return ONLY valid JSON.
        """

        try:
            completion = self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are an expert interview evaluator. Always respond with valid JSON only."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3,
                max_tokens=1000
            )

            result = json.loads(completion.choices[0].message.content)
            return result
        except Exception as e:
            print(f"Error analyzing response: {e}")
            return self._fallback_analysis(response)

    def generate_overall_analysis(self, questions, responses, role, interview_type):
        """Generate comprehensive analysis for the entire interview"""
        qa_pairs = ""
        for i, (q, r) in enumerate(zip(questions, responses), 1):
            qa_pairs += f"\nQ{i}: {q}\nA{i}: {r}\n"

        prompt = f"""
        You are an expert interview coach. Analyze this complete mock interview.

        Interview Type: {interview_type}
        Target Role: {role}

        Interview Transcript:
        {qa_pairs}

        Provide a comprehensive analysis in the following JSON format:
        {{
            "overall_score": <score out of 100>,
            "category_scores": {{
                "technical_knowledge": <score out of 100>,
                "communication": <score out of 100>,
                "problem_solving": <score out of 100>,
                "confidence": <score out of 100>,
                "relevance": <score out of 100>,
                "structure": <score out of 100>
            }},
            "strengths": [
                "<strength 1>",
                "<strength 2>",
                "<strength 3>"
            ],
            "weaknesses": [
                "<weakness 1>",
                "<weakness 2>",
                "<weakness 3>"
            ],
            "suggestions": [
                {{
                    "area": "<area name>",
                    "suggestion": "<detailed suggestion>",
                    "priority": "<high/medium/low>"
                }}
            ],
            "detailed_feedback": [
                {{
                    "question_number": 1,
                    "score": <score out of 10>,
                    "feedback": "<feedback for this question>",
                    "ideal_points": ["<point 1>", "<point 2>"]
                }}
            ],
            "improvement_plan": "<A detailed paragraph describing a study/practice plan for improvement>",
            "ready_for_interview": <true/false>,
            "estimated_success_rate": "<percentage>"
        }}

        Return ONLY valid JSON.
        """

        try:
            completion = self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are an expert interview evaluator. Always respond with valid JSON only."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3,
                max_tokens=3000
            )

            result = json.loads(completion.choices[0].message.content)
            return result
        except Exception as e:
            print(f"Error generating analysis: {e}")
            return self._fallback_overall_analysis()

    def _fallback_analysis(self, response):
        """Fallback analysis when AI is unavailable"""
        word_count = len(response.split())
        base_score = min(7, max(3, word_count // 20))

        return {
            "score": base_score,
            "relevance": base_score,
            "clarity": base_score,
            "depth": base_score - 1,
            "communication": base_score,
            "feedback": "Analysis generated using basic metrics. For detailed AI analysis, please check your API configuration.",
            "ideal_answer_points": ["Provide specific examples", "Structure your answer clearly"],
            "improvement_tips": ["Practice the STAR method", "Be more specific with examples"]
        }

    def _fallback_overall_analysis(self):
        """Fallback overall analysis"""
        return {
            "overall_score": 60,
            "category_scores": {
                "technical_knowledge": 60,
                "communication": 65,
                "problem_solving": 55,
                "confidence": 60,
                "relevance": 65,
                "structure": 60
            },
            "strengths": ["Completed the interview", "Showed willingness to answer"],
            "weaknesses": ["Could provide more detailed answers", "Practice more structured responses"],
            "suggestions": [
                {
                    "area": "General",
                    "suggestion": "Practice more mock interviews to build confidence",
                    "priority": "high"
                }
            ],
            "detailed_feedback": [],
            "improvement_plan": "Focus on practicing common interview questions daily. Use the STAR method for behavioral questions.",
            "ready_for_interview": False,
            "estimated_success_rate": "50%"
        }