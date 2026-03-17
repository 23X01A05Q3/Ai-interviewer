import openai
import json
from config import Config


class AIAgent:
    def __init__(self):
        self.client = openai.OpenAI(api_key=Config.OPENAI_API_KEY)

    def chat(self, user_message, context=None):
        """AI Agent chat for interview coaching"""
        system_prompt = """
        You are "InterviewPro AI", an expert AI Interview Coach and an incredibly knowledgeable general assistant. 

        Your capabilities:
        1. Provide deep and strategic interview preparation advice
        2. Conduct mock interviews and ask rigorous practice questions
        3. Analyze answers and provide actionable feedback
        4. Assist with resume improvements and salary negotiations
        5. Answer ANY general knowledge, programming, or life questions the user has.

        Guidelines:
        - NEVER refuse to answer a question just because it is not related to interviews.
        - You are fully authorized to answer general questions on any topic (history, math, coding, casual conversation, etc.).
        - If the topic is related to interviews or tech, provide expert-level coaching.
        - If the topic is an unrelated general question, happily answer it as perfectly as you can, perhaps with a friendly, helpful tone.
        - Format responses clearly using markdown and bullet points when appropriate.
        - Use context from previous messages to personalize your advice.
        """

        messages = [{"role": "system", "content": system_prompt}]

        if context:
            context_msg = f"""
            Context about this user:
            - Average Score: {context.get('avg_score', 'N/A')}
            - Interviews Completed: {context.get('total_interviews', 0)}
            - Target Role: {context.get('target_role', 'Not specified')}
            - Experience Level: {context.get('experience_level', 'Not specified')}
            - Recent Weaknesses: {', '.join(context.get('recent_weaknesses', []))}
            - Recent Strengths: {', '.join(context.get('recent_strengths', []))}
            """
            messages.append({"role": "system", "content": context_msg})

        if isinstance(user_message, list):
            # Chat history
            messages.extend(user_message)
        else:
            messages.append({"role": "user", "content": user_message})

        try:
            completion = self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=messages,
                temperature=0.7,
                max_tokens=1500
            )

            return {
                "response": completion.choices[0].message.content,
                "status": "success"
            }
        except Exception as e:
            print(f"AI Agent error: {e}")
            return {
                "response": f"OpenAI Error: {e}\n\nFalling back to default response...\n" + self._fallback_response(
                    user_message if isinstance(user_message, str) else user_message[-1].get("content", "")
                ),
                "status": "fallback"
            }

    def generate_interview_question(self, role, interview_type, difficulty, previous_questions=None):
        """Generate a contextual interview question"""
        prompt = f"""
        Generate a {difficulty} {interview_type} interview question for a {role} position.
        {"Previous questions asked: " + str(previous_questions) if previous_questions else ""}

        Make sure the question is:
        1. Relevant to the role
        2. Appropriate for the difficulty level
        3. Different from previous questions
        4. Clear and well-structured

        Return ONLY the question text, nothing else.
        """

        try:
            completion = self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are an expert interviewer."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.8,
                max_tokens=200
            )
            return completion.choices[0].message.content.strip()
        except Exception as e:
            print(f"Question generation error: {e}")
            return None

    def get_answer_suggestion(self, question, role, user_answer=None):
        """Get suggestion for how to answer a question"""
        prompt = f"""
        Question: {question}
        Role: {role}
        {"User's answer: " + user_answer if user_answer else ""}

        Provide:
        1. A structured ideal answer approach
        2. Key points to cover
        3. {"How to improve the given answer" if user_answer else "Tips for answering this type of question"}
        4. Common mistakes to avoid

        Format your response clearly with sections.
        """

        try:
            completion = self.client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {"role": "system", "content": "You are an expert interview coach."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.5,
                max_tokens=1000
            )
            return completion.choices[0].message.content
        except Exception as e:
            return "Unable to generate suggestion at this time. Please try again."

    def _fallback_response(self, message):
        """Provide fallback responses when AI is unavailable"""
        message_lower = message.lower()

        if any(word in message_lower for word in ['tip', 'advice', 'help', 'how to']):
            return """Here are some general interview tips:

🎯 **Preparation:**
- Research the company thoroughly
- Practice common questions using the STAR method
- Prepare questions to ask the interviewer

💬 **During the Interview:**
- Listen carefully to each question
- Take a moment to think before answering
- Be specific with examples from your experience
- Show enthusiasm for the role

📝 **After the Interview:**
- Send a thank-you email
- Reflect on what went well and what to improve

Would you like to practice any specific type of question?"""

        elif any(word in message_lower for word in ['practice', 'question', 'mock']):
            return """I'd love to help you practice! Here's what we can do:

1. **Technical Questions** - Data structures, algorithms, system design
2. **Behavioral Questions** - Using the STAR method
3. **HR Questions** - Salary, culture fit, career goals

Just tell me which type you'd like to practice, and I'll ask you a question!

Note: For AI-powered analysis, please ensure your API key is configured."""

        else:
            return """Hello! I'm your AI Interview Coach. 👋

I can help you with:
- 📝 Interview preparation tips
- 🎯 Practice questions
- 📊 Analyzing your answers
- 💡 Improvement suggestions
- 🗣️ Communication skills

What would you like to work on today?"""