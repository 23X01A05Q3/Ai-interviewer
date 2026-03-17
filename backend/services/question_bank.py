QUESTION_BANK = {
    "technical": {
        "Software Engineer": {
            "easy": [
                "What is the difference between a stack and a queue?",
                "Explain what Object-Oriented Programming is.",
                "What is the difference between an array and a linked list?",
                "What is a REST API?",
                "Explain the concept of version control.",
                "What is the difference between SQL and NoSQL databases?",
                "What is HTTP and how does it work?",
                "Explain the concept of recursion with an example.",
                "What are the main principles of OOP?",
                "What is the difference between GET and POST requests?"
            ],
            "medium": [
                "Explain the concept of time complexity and Big O notation.",
                "How would you design a URL shortener?",
                "Explain the difference between process and thread.",
                "What is database normalization? Explain different normal forms.",
                "How does garbage collection work?",
                "Explain the concept of design patterns. Give examples.",
                "What is the CAP theorem?",
                "How would you optimize a slow database query?",
                "Explain microservices architecture vs monolithic architecture.",
                "What is the difference between TCP and UDP?"
            ],
            "hard": [
                "Design a distributed cache system like Redis.",
                "How would you design Twitter's news feed?",
                "Explain consensus algorithms like Raft or Paxos.",
                "How would you handle a system that needs to process 1 million requests per second?",
                "Design a real-time collaborative editing system like Google Docs.",
                "Explain how you would build a search engine from scratch.",
                "What are the trade-offs between consistency and availability in distributed systems?",
                "How would you design a rate limiter?",
                "Explain the internals of a database engine.",
                "Design a fault-tolerant message queue system."
            ]
        },
        "Data Scientist": {
            "easy": [
                "What is the difference between supervised and unsupervised learning?",
                "Explain what overfitting is and how to prevent it.",
                "What is the difference between classification and regression?",
                "What is a confusion matrix?",
                "Explain the bias-variance tradeoff.",
            ],
            "medium": [
                "Explain how Random Forest works.",
                "What is gradient descent and how does it work?",
                "Explain the concept of regularization (L1 vs L2).",
                "How would you handle imbalanced datasets?",
                "What is cross-validation and why is it important?",
            ],
            "hard": [
                "Explain the transformer architecture in detail.",
                "How would you build a recommendation system for Netflix?",
                "Explain how attention mechanisms work in neural networks.",
                "Design an A/B testing framework from scratch.",
                "How would you deploy and monitor ML models in production?",
            ]
        },
        "Frontend Developer": {
            "easy": [
                "What is the difference between HTML, CSS, and JavaScript?",
                "Explain the CSS box model.",
                "What is the Virtual DOM in React?",
                "What is the difference between let, const, and var?",
                "Explain what responsive design is.",
            ],
            "medium": [
                "Explain how React hooks work.",
                "What is the event loop in JavaScript?",
                "How does CSS specificity work?",
                "Explain state management in React applications.",
                "What are Web Components?",
            ],
            "hard": [
                "How would you optimize a React application for performance?",
                "Explain server-side rendering vs client-side rendering.",
                "Design a micro-frontend architecture.",
                "How would you implement real-time features in a web app?",
                "Explain how browser rendering engines work.",
            ]
        }
    },
    "behavioral": {
        "default": {
            "easy": [
                "Tell me about yourself.",
                "Why are you interested in this role?",
                "What are your greatest strengths?",
                "Where do you see yourself in 5 years?",
                "Why are you leaving your current job?",
            ],
            "medium": [
                "Tell me about a time you faced a conflict at work. How did you resolve it?",
                "Describe a situation where you had to learn something quickly.",
                "Tell me about a project you're most proud of.",
                "How do you handle pressure and tight deadlines?",
                "Describe a time when you had to work with a difficult team member.",
                "Tell me about a time you failed. What did you learn?",
                "How do you prioritize your tasks when you have multiple deadlines?",
                "Describe a situation where you showed leadership.",
                "Tell me about a time you had to make a decision with incomplete information.",
                "How do you handle feedback and criticism?",
            ],
            "hard": [
                "Tell me about a time you had to convince stakeholders to change direction.",
                "Describe a situation where you had to make an unpopular decision.",
                "Tell me about the most challenging project you've ever worked on.",
                "How would you handle a situation where your manager disagrees with your approach?",
                "Describe a time when you had to balance quality with speed.",
            ]
        }
    },
    "hr": {
        "default": {
            "easy": [
                "What is your expected salary range?",
                "When can you start?",
                "Are you open to relocation?",
                "What do you know about our company?",
                "What motivates you in your work?",
            ],
            "medium": [
                "How do you handle work-life balance?",
                "What kind of work environment do you prefer?",
                "How do you stay updated with industry trends?",
                "What are your career goals?",
                "Describe your ideal manager.",
            ],
            "hard": [
                "If you had competing offers, how would you decide?",
                "What would you do if you disagreed with company policy?",
                "How do you handle ethical dilemmas at work?",
                "Tell me about a time cultural differences affected your work.",
                "What would you do in your first 90 days in this role?",
            ]
        }
    }
}


def get_questions(interview_type, role, difficulty, count=5):
    """Get questions based on interview parameters"""
    type_questions = QUESTION_BANK.get(interview_type, {})

    if interview_type == "technical":
        role_questions = type_questions.get(role, type_questions.get("Software Engineer", {}))
    else:
        role_questions = type_questions.get("default", {})

    questions = role_questions.get(difficulty, role_questions.get("medium", []))

    import random
    selected = random.sample(questions, min(count, len(questions)))
    return selected