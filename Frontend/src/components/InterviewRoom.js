import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { interviewAPI } from '../services/api';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';

const InterviewRoom = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { interviewId, questions, type, role, difficulty } = location.state || {};

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answer, setAnswer] = useState('');
  const [answers, setAnswers] = useState([]);
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [timer, setTimer] = useState(0);
  const [isTyping, setIsTyping] = useState(false);

  // Voice & Interaction states
  const [isListening, setIsListening] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');

  const timerRef = useRef(null);
  const textareaRef = useRef(null);
  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);

  // Initialize Speech Recognition
  useEffect(() => {
    if ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event) => {
        let finalStr = '';
        let interimStr = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalStr += event.results[i][0].transcript;
          } else {
            interimStr += event.results[i][0].transcript;
          }
        }

        if (finalStr) {
          setAnswer((prev) => prev + (prev.length > 0 && !prev.endsWith(' ') ? ' ' : '') + finalStr);
        }

        setInterimTranscript(interimStr);
        setIsTyping(true);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error', event.error);
        if (event.error === 'not-allowed') {
          toast.error("Microphone access denied.");
        }
        setIsListening(false);
        setInterimTranscript('');
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
      };
    } else {
      console.warn('Speech recognition not supported in this browser.');
    }

    return () => {
      if (recognitionRef.current) recognitionRef.current.stop();
      if (synthRef.current) synthRef.current.cancel();
    };
  }, []);

  useEffect(() => {
    if (!interviewId || !questions) {
      navigate('/interview/setup');
      return;
    }
    timerRef.current = setInterval(() => {
      setTimer((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [interviewId, questions, navigate]);

  // AI speaks the question when it changes
  useEffect(() => {
    if (questions && questions[currentQuestion]) {
      speakText(questions[currentQuestion]);
    }
  }, [currentQuestion, questions]);

  // Auto-scroll the textarea if it fills up
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.scrollTop = textareaRef.current.scrollHeight;
    }
  }, [answer, interimTranscript]);

  const speakText = (text) => {
    if (!synthRef.current) return;
    synthRef.current.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    // Find a good english voice if available
    const voices = synthRef.current.getVoices();
    const englishVoice = voices.find(v => v.lang.includes('en-US')) || voices.find(v => v.lang.includes('en'));
    if (englishVoice) utterance.voice = englishVoice;

    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    utterance.onstart = () => setAiSpeaking(true);
    utterance.onend = () => setAiSpeaking(false);
    utterance.onerror = () => setAiSpeaking(false);

    synthRef.current.speak(utterance);
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      toast.warning('Speech recognition is not supported in your browser.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setInterimTranscript('');
    } else {
      // Pause AI if it's speaking
      if (synthRef.current.speaking) synthRef.current.cancel();
      setAiSpeaking(false);

      try {
        setInterimTranscript('');
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const combinedAnswer = answer + (interimTranscript ? ((answer.length > 0 && !answer.endsWith(' ')) ? ' ' : '') + interimTranscript : '');
  const currentWordCount = combinedAnswer.split(/\s+/).filter(Boolean).length;

  const handleSubmitAnswer = async () => {
    if (isListening) {
      recognitionRef.current.stop();
      setInterimTranscript('');
    }
    if (synthRef.current) synthRef.current.cancel();

    // Use combined answer in case they hit submit while there's interim text
    const finalSubmitText = combinedAnswer.trim();

    if (!finalSubmitText) {
      toast.warning('Please provide an answer before submitting.');
      return;
    }

    setLoading(true);
    setFeedback(null);
    try {
      const response = await interviewAPI.submitAnswer({
        interview_id: interviewId,
        question: questions[currentQuestion],
        answer: finalSubmitText,
        question_number: currentQuestion + 1,
        role, type,
      });
      setFeedback(response.data.analysis);
      setAnswers((prev) => [...prev, finalSubmitText]);
      // Update actual answer state to match the submitted one 
      setAnswer(finalSubmitText);
      setInterimTranscript('');

      // AI Gives short acknowledgement
      speakText(`Thank you. Your answer scored ${response.data.analysis.score} out of 10.`);
    } catch (err) {
      toast.error('Failed to submit answer.');
    } finally {
      setLoading(false);
    }
  };

  const handleNextQuestion = () => {
    setFeedback(null);
    setAnswer('');
    setInterimTranscript('');
    setIsTyping(false);
    setCurrentQuestion((prev) => prev + 1);
  };

  const handleCompleteInterview = async () => {
    setCompleting(true);
    clearInterval(timerRef.current);
    if (synthRef.current) synthRef.current.cancel();

    try {
      const response = await interviewAPI.complete({
        interview_id: interviewId,
        questions,
        responses: [...answers, combinedAnswer.trim()].filter(Boolean),
        role, type,
      });
      toast.success('Interview completed!');
      navigate(`/analysis/${interviewId}`, { state: { analysis: response.data.analysis } });
    } catch (err) {
      toast.error('Failed to complete interview.');
      setCompleting(false);
    }
  };

  if (!interviewId || !questions) return null;

  const isLastQuestion = currentQuestion === questions.length - 1;

  const getScoreColor = (score) => {
    if (score >= 8) return 'var(--success)';
    if (score >= 5) return 'var(--warning)';
    return 'var(--danger)';
  };

  return (
    <div className="interview-room-container">
      {/* Top Header Section */}
      <div className="interview-topbar">
        <div className="room-info">
          <div className="ai-badge">
            <span className={`pulsing-dot ${aiSpeaking ? 'active' : ''}`}></span>
            AI Interviewer
          </div>
          <h2>{role} Mock Interview</h2>
          <span className="room-meta">{type} • {difficulty}</span>
        </div>
        <div className="room-stats">
          <div className="question-tracker">
            <span className="current-q">{currentQuestion + 1}</span>
            <span className="total-q">/ {questions.length}</span>
          </div>
          <div className="timer-pill">
            <span className="timer-dot"></span>
            {formatTime(timer)}
          </div>
        </div>
      </div>

      <div className="interview-space">
        {/* Left Column: AI Video Frame */}
        <div className="video-section">
          <motion.div
            className="ai-video-frame"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <div className={`video-placeholder ${loading ? 'thinking' : ''} ${aiSpeaking ? 'speaking' : ''}`}>
              <div className="ai-avatar-large">
                <span role="img" aria-label="robot">🤖</span>
                {aiSpeaking && (
                  <>
                    <div className="speech-ring ring-1"></div>
                    <div className="speech-ring ring-2"></div>
                    <div className="speech-ring ring-3"></div>
                  </>
                )}
              </div>
              <div className="interviewer-name">
                <span className="online-indicator"></span>
                Alex (AI Interviewer)
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentQuestion}
                  className="subtitle-box"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ delay: 0.2 }}
                >
                  <p>"{questions[currentQuestion]}"</p>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </div>

        {/* Right Column: User Chat/Response Area */}
        <div className="interaction-section">

          <div className={`feedback-panel ${feedback ? 'visible' : ''}`}>
            <AnimatePresence>
              {feedback && (
                <motion.div
                  className="quick-feedback-modern"
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -20, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                >
                  <div className="feedback-header-modern">
                    <div className="feedback-title">
                      <span className="icon-pulse">📊</span>
                      <h4>Analysis Complete</h4>
                    </div>
                    <div className="score-circle-container">
                      <svg className="score-svg" viewBox="0 0 36 36">
                        <path className="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                        <motion.path
                          className="circle-fill"
                          stroke={getScoreColor(feedback.score)}
                          strokeDasharray={`${feedback.score * 10}, 100`}
                          d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          initial={{ strokeDasharray: "0, 100" }}
                          animate={{ strokeDasharray: `${feedback.score * 10}, 100` }}
                          transition={{ duration: 1.5, ease: "easeOut" }}
                        />
                      </svg>
                      <div className="score-content">
                        <span className="score-number" style={{ color: getScoreColor(feedback.score) }}>{feedback.score}</span>
                      </div>
                    </div>
                  </div>

                  <div className="metrics-grid">
                    <div className="metric-bar-container">
                      <div className="metric-label"><span>🎯 Relevance</span> <span>{feedback.relevance}/10</span></div>
                      <div className="metric-track">
                        <motion.div className="metric-fill" style={{ backgroundColor: getScoreColor(feedback.relevance) }} initial={{ width: 0 }} animate={{ width: `${feedback.relevance * 10}%` }} transition={{ duration: 1, delay: 0.2 }} />
                      </div>
                    </div>
                    <div className="metric-bar-container">
                      <div className="metric-label"><span>🗣️ Clarity</span> <span>{feedback.clarity}/10</span></div>
                      <div className="metric-track">
                        <motion.div className="metric-fill" style={{ backgroundColor: getScoreColor(feedback.clarity) }} initial={{ width: 0 }} animate={{ width: `${feedback.clarity * 10}%` }} transition={{ duration: 1, delay: 0.4 }} />
                      </div>
                    </div>
                    <div className="metric-bar-container">
                      <div className="metric-label"><span>🧠 Depth</span> <span>{feedback.depth}/10</span></div>
                      <div className="metric-track">
                        <motion.div className="metric-fill" style={{ backgroundColor: getScoreColor(feedback.depth) }} initial={{ width: 0 }} animate={{ width: `${feedback.depth * 10}%` }} transition={{ duration: 1, delay: 0.6 }} />
                      </div>
                    </div>
                  </div>

                  <motion.div
                    className="feedback-ai-message"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.8 }}
                  >
                    <div className="ai-message-avatar">🤖</div>
                    <p>{feedback.feedback}</p>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="user-input-area">
            <div className="input-header">
              <h3>✏️ Your Response</h3>
              <div className="input-indicators">
                {isListening && <span className="listening-indicator">🎙️ Listening...</span>}
                <span className={`word-indicator ${currentWordCount > 0 ? 'active' : ''}`}>
                  {currentWordCount} words
                </span>
              </div>
            </div>

            <textarea
              ref={textareaRef}
              className={`chat-textarea ${isListening ? 'listening-active' : ''}`}
              value={combinedAnswer}
              onChange={(e) => {
                setAnswer(e.target.value);
                setInterimTranscript('');
                setIsTyping(e.target.value.length > 0);
              }}
              placeholder="Type your answer, or click the mic to speak..."
              disabled={loading || feedback !== null}
            />

            <div className="input-actions">
              {!feedback ? (
                <div className="action-row">
                  <motion.button
                    className={`btn-icon-mic ${isListening ? 'recording' : ''}`}
                    onClick={toggleListening}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    disabled={loading}
                    title={isListening ? "Stop listening" : "Start speaking"}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                      <line x1="12" y1="19" x2="12" y2="23"></line>
                      <line x1="8" y1="23" x2="16" y2="23"></line>
                    </svg>
                  </motion.button>
                  <motion.button
                    className="btn-send"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleSubmitAnswer}
                    disabled={loading || !combinedAnswer.trim()}
                  >
                    <span>{loading ? 'Analyzing...' : 'Send Answer'}</span>
                    <svg className="send-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="22" y1="2" x2="11" y2="13"></line>
                      <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                    </svg>
                  </motion.button>
                </div>
              ) : isLastQuestion ? (
                <motion.button
                  className="btn btn-success btn-full"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleCompleteInterview}
                  disabled={completing}
                >
                  {completing ? 'Completing...' : '✅ Finish Interview'}
                </motion.button>
              ) : (
                <motion.button
                  className="btn btn-primary btn-full"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleNextQuestion}
                >
                  Next Question →
                </motion.button>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default InterviewRoom;