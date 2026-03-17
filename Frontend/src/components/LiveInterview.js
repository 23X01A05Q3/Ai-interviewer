import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import axios from 'axios';

const LiveInterview = () => {
  const navigate = useNavigate();
  const [sessionId, setSessionId] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [questionCount, setQuestionCount] = useState(0);
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);

  const api = axios.create({
    baseURL: 'http://localhost:5000/api',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  });

  useEffect(() => {
    startLiveInterview();
    setupSpeechRecognition();
    
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      synthRef.current.cancel();
    };
  }, []);

  const setupSpeechRecognition = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      toast.error('Speech recognition not supported in this browser. Please use Chrome.');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let finalTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        }
      }
      if (finalTranscript) {
        setTranscript((prev) => prev + ' ' + finalTranscript);
      }
    };

    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
      if (event.error === 'not-allowed') {
        toast.error('Microphone access denied. Please allow microphone access.');
      }
    };

    recognitionRef.current = recognition;
  };

  const startLiveInterview = async () => {
    try {
      setLoading(true);
      const response = await api.post('/live-interview/start-live', {
        type: 'technical',
        role: 'Software Engineer'
      });
      
      setSessionId(response.data.session_id);
      setCurrentQuestion(response.data.first_question);
      setQuestionCount(1);
      setLoading(false);
      
      // Speak the question
      setTimeout(() => {
        speakText(response.data.first_question);
      }, 500);
    } catch (err) {
      setLoading(false);
      toast.error('Failed to start live interview. Please check backend connection.');
      console.error(err);
    }
  };

  const speakText = (text) => {
    synthRef.current.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    utterance.volume = 1;
    
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    
    synthRef.current.speak(utterance);
  };

  const startListening = () => {
    if (recognitionRef.current && !isListening) {
      setTranscript('');
      setFeedback(null);
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.error('Failed to start recognition:', err);
        toast.error('Failed to start microphone. Please try again.');
      }
    }
  };

  const stopListening = async () => {
    if (recognitionRef.current && isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      
      if (transcript.trim()) {
        await processResponse();
      } else {
        toast.warning('No speech detected. Please try again.');
      }
    }
  };

  const processResponse = async () => {
    try {
      const response = await api.post('/live-interview/process-speech', {
        session_id: sessionId,
        transcript: transcript.trim(),
        question: currentQuestion
      });
      
      setFeedback(response.data.analysis);
      
      if (response.data.feedback_speech) {
        setTimeout(() => {
          speakText(response.data.feedback_speech);
        }, 300);
      }
    } catch (err) {
      toast.error('Failed to process response');
      console.error(err);
    }
  };

  const nextQuestion = async () => {
    try {
      const response = await api.post('/live-interview/next-question', {
        session_id: sessionId
      });
      
      setCurrentQuestion(response.data.question);
      setQuestionCount(response.data.question_number);
      setTranscript('');
      setFeedback(null);
      
      setTimeout(() => {
        speakText(response.data.question);
      }, 300);
    } catch (err) {
      toast.error('Failed to get next question');
      console.error(err);
    }
  };

  const endInterview = async () => {
    try {
      await api.post('/live-interview/end-live', {
        session_id: sessionId
      });
      
      toast.success('Interview completed! 🎉');
      navigate('/');
    } catch (err) {
      toast.error('Failed to end interview');
      console.error(err);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 8) return '#22c55e';
    if (score >= 5) return '#f59e0b';
    return '#ef4444';
  };

  if (loading) {
    return (
      <div className="live-interview-page">
        <div className="loading-screen">
          <h2>🎤 Starting Live Interview...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="live-interview-page">
      <div className="live-header">
        <h1>🎤 Live AI Interview</h1>
        <div className="question-counter">Question {questionCount}</div>
      </div>

      <div className="question-display">
        <div className="ai-avatar">
          <div className={`avatar-circle ${speaking ? 'speaking' : ''}`}>🤖</div>
          {speaking && <div className="speaking-indicator">Speaking...</div>}
        </div>
        <div className="question-bubble">
          <p>{currentQuestion}</p>
        </div>
      </div>

      <div className="response-area">
        <div className="mic-control">
          {!isListening ? (
            <button 
              className="btn-mic" 
              onClick={startListening}
              disabled={speaking}
            >
              <span className="mic-icon">🎤</span>
              <span>Start Speaking</span>
            </button>
          ) : (
            <button className="btn-mic recording" onClick={stopListening}>
              <span className="mic-icon pulse">🔴</span>
              <span>Stop & Analyze</span>
            </button>
          )}
        </div>

        {transcript && (
          <div className="transcript-box">
            <h4>Your Response:</h4>
            <p>{transcript}</p>
          </div>
        )}

        {feedback && (
          <div className="live-feedback">
            <h4>💡 Quick Feedback</h4>
            <div className="feedback-scores">
              <div className="score-item">
                <span>Clarity</span>
                <strong style={{color: getScoreColor(feedback.clarity_score)}}>
                  {feedback.clarity_score}/10
                </strong>
              </div>
              <div className="score-item">
                <span>Relevance</span>
                <strong style={{color: getScoreColor(feedback.relevance_score)}}>
                  {feedback.relevance_score}/10
                </strong>
              </div>
              <div className="score-item">
                <span>Confidence</span>
                <strong style={{color: getScoreColor(feedback.confidence_score)}}>
                  {feedback.confidence_score}/10
                </strong>
              </div>
            </div>
            
            {feedback.filler_word_count > 0 && (
              <div className="filler-alert">
                ⚠️ Filler words detected: {feedback.filler_word_count}
              </div>
            )}
            
            <div className="tip-box">
              <strong>💡 Tip:</strong> {feedback.improvement_tip}
            </div>

            <div className="action-buttons">
              <button className="btn btn-primary" onClick={nextQuestion}>
                Next Question →
              </button>
              <button className="btn btn-danger" onClick={endInterview}>
                End Interview
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveInterview;