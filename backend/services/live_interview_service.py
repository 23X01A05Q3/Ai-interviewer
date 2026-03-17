import openai
import json
from config import Config
import re


class LiveInterviewService:
    def __init__(self):
        self.client = openai.OpenAI(api_key=Config.OPENAI_API_KEY)

    def generate_question(self, context):
        """Generate next interview question based on conversation context"""
        prompt = f"""
        You are conducting a live interview. Based on the conversation so far, 
        ask the next relevant question.
        
        Context:
        - Role: {context.get('role', 'Software Engineer')}
        - Type: {context.get('type', 'technical')}
        - Questions asked: {context.get('questions_count', 0)}
        - Previous topic: {context.get('last_topic', 'Introduction')}
        
        Generate a clear, natural interview question. Keep it conversational.
        Return only the question, nothing else.
        """
        
        try:
            completion = self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[{"role": "system", "content": prompt}],
                temperature=0.7,
                max_tokens=100
            )
            return completion.choices[0].message.content.strip()
        except Exception as e:
            print(f"Question generation error: {e}")
            return "Tell me about your experience with problem-solving."

    def analyze_speech(self, transcript, question):
        """Analyze user's spoken response in real-time"""
        
        # Count filler words
        filler_words = ['um', 'uh', 'like', 'you know', 'basically', 'actually', 'literally']
        filler_count = sum(transcript.lower().count(word) for word in filler_words)
        
        # Word count and pace estimation
        word_count = len(transcript.split())
        
        # Get AI analysis
        prompt = f"""
        Analyze this spoken interview response:
        
        Question: {question}
        Response: {transcript}
        
        Provide quick feedback in JSON format:
        {{
            "clarity_score": <1-10>,
            "relevance_score": <1-10>,
            "confidence_score": <1-10>,
            "speaking_pace": "<too fast/good/too slow>",
            "key_points": ["point1", "point2"],
            "improvement_tip": "<one quick tip>",
            "pronunciation_issues": ["word1", "word2"] or []
        }}
        
        Be encouraging but honest. Return only valid JSON.
        """
        
        try:
            completion = self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[{"role": "system", "content": prompt}],
                temperature=0.3,
                max_tokens=300
            )
            
            analysis = json.loads(completion.choices[0].message.content)
            
            # Add filler word analysis
            analysis['filler_word_count'] = filler_count
            analysis['word_count'] = word_count
            
            return analysis
        except Exception as e:
            print(f"Speech analysis error: {e}")
            return {
                "clarity_score": 7,
                "relevance_score": 7,
                "confidence_score": 7,
                "speaking_pace": "good",
                "key_points": ["Response received"],
                "improvement_tip": "Keep practicing!",
                "filler_word_count": filler_count,
                "word_count": word_count,
                "pronunciation_issues": []
            }

    def generate_feedback_speech(self, analysis):
        """Convert feedback to natural speech text"""
        score_avg = (analysis['clarity_score'] + 
                     analysis['relevance_score'] + 
                     analysis['confidence_score']) / 3
        
        if score_avg >= 8:
            opener = "Great answer! "
        elif score_avg >= 6:
            opener = "Good response. "
        else:
            opener = "Thanks for sharing. "
        
        feedback = opener
        
        if analysis['filler_word_count'] > 3:
            feedback += f"Try to reduce filler words - I counted {analysis['filler_word_count']}. "
        
        if analysis['improvement_tip']:
            feedback += analysis['improvement_tip']
        
        return feedback

    def get_overall_speaking_analysis(self, session_data):
        """Comprehensive analysis of entire speaking session"""
        total_questions = len(session_data.get('responses', []))
        
        avg_clarity = sum(r.get('clarity_score', 0) for r in session_data['responses']) / max(total_questions, 1)
        avg_confidence = sum(r.get('confidence_score', 0) for r in session_data['responses']) / max(total_questions, 1)
        total_filler_words = sum(r.get('filler_word_count', 0) for r in session_data['responses'])
        
        return {
            "overall_clarity": round(avg_clarity, 1),
            "overall_confidence": round(avg_confidence, 1),
            "total_filler_words": total_filler_words,
            "avg_filler_per_response": round(total_filler_words / max(total_questions, 1), 1),
            "total_questions_answered": total_questions,
            "speaking_strengths": self._identify_strengths(session_data),
            "speaking_weaknesses": self._identify_weaknesses(session_data),
            "improvement_plan": self._create_improvement_plan(session_data)
        }

    def _identify_strengths(self, session_data):
        strengths = []
        responses = session_data.get('responses', [])
        
        if not responses:
            return ["Completed the interview"]
        
        avg_clarity = sum(r.get('clarity_score', 0) for r in responses) / len(responses)
        if avg_clarity >= 8:
            strengths.append("Clear and articulate speech")
        
        avg_confidence = sum(r.get('confidence_score', 0) for r in responses) / len(responses)
        if avg_confidence >= 8:
            strengths.append("Confident delivery")
        
        low_filler = all(r.get('filler_word_count', 0) < 3 for r in responses)
        if low_filler:
            strengths.append("Minimal use of filler words")
        
        if not strengths:
            strengths = ["Willingness to practice", "Completing the session"]
        
        return strengths

    def _identify_weaknesses(self, session_data):
        weaknesses = []
        responses = session_data.get('responses', [])
        
        if not responses:
            return ["Need more practice"]
        
        total_filler = sum(r.get('filler_word_count', 0) for r in responses)
        if total_filler / len(responses) > 3:
            weaknesses.append("Frequent use of filler words (um, uh, like)")
        
        avg_clarity = sum(r.get('clarity_score', 0) for r in responses) / len(responses)
        if avg_clarity < 6:
            weaknesses.append("Speech clarity needs improvement")
        
        short_responses = sum(1 for r in responses if r.get('word_count', 0) < 30)
        if short_responses > len(responses) / 2:
            weaknesses.append("Responses tend to be too brief")
        
        return weaknesses if weaknesses else ["Minor improvements needed"]

    def _create_improvement_plan(self, session_data):
        responses = session_data.get('responses', [])
        
        if not responses:
            return "Practice regularly with mock interviews to build confidence."
        
        total_filler = sum(r.get('filler_word_count', 0) for r in responses)
        avg_clarity = sum(r.get('clarity_score', 0) for r in responses) / len(responses)
        
        plan = "Speaking Improvement Plan:\n\n"
        
        if total_filler / len(responses) > 3:
            plan += "1. Filler Word Reduction: Practice pausing instead of using 'um' or 'uh'. Record yourself and count filler words daily.\n"
        
        if avg_clarity < 7:
            plan += "2. Clarity Enhancement: Practice tongue twisters and read aloud for 10 minutes daily.\n"
        
        plan += "3. Regular Practice: Conduct 2-3 mock interviews per week using this platform.\n"
        plan += "4. Record & Review: Record your responses and listen back to identify patterns.\n"
        
        return plan