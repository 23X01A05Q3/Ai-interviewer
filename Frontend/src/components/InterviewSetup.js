import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { interviewAPI } from '../services/api';
import { toast } from 'react-toastify';
import { motion } from 'framer-motion';

const InterviewSetup = () => {
  const navigate = useNavigate();
  const [type, setType] = useState('technical');
  const [role, setRole] = useState('Software Engineer');
  const [difficulty, setDifficulty] = useState('medium');
  const [numQuestions, setNumQuestions] = useState(5);
  const [loading, setLoading] = useState(false);

  const interviewTypes = [
    { value: 'technical', emoji: '💻', name: 'Technical', desc: 'Coding & System Design' },
    { value: 'behavioral', emoji: '🗣️', name: 'Behavioral', desc: 'STAR Method Questions' },
    { value: 'hr', emoji: '👔', name: 'HR Round', desc: 'Culture & Fit' },
  ];

  const roles = [
    { value: 'Software Engineer', emoji: '👨‍💻' },
    { value: 'Data Scientist', emoji: '📊' },
    { value: 'Frontend Developer', emoji: '🎨' },
    { value: 'Backend Developer', emoji: '⚙️' },
    { value: 'Full Stack Developer', emoji: '🔧' },
    { value: 'DevOps Engineer', emoji: '🚀' },
    { value: 'Product Manager', emoji: '📋' },
    { value: 'Data Analyst', emoji: '📈' },
  ];

  const difficulties = [
    { value: 'easy', emoji: '🟢', name: 'Easy', desc: 'Fresher level' },
    { value: 'medium', emoji: '🟡', name: 'Medium', desc: '1-3 years exp' },
    { value: 'hard', emoji: '🔴', name: 'Hard', desc: 'Senior level' },
  ];

  const handleStart = async () => {
    setLoading(true);
    try {
      const response = await interviewAPI.start({ type, role, difficulty, num_questions: numQuestions });
      navigate('/interview/room', {
        state: {
          interviewId: response.data.interview_id,
          questions: response.data.questions,
          type: response.data.type,
          role: response.data.role,
          difficulty: response.data.difficulty,
        },
      });
    } catch (err) {
      toast.error('Failed to start interview. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.6, staggerChildren: 0.1 } }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <motion.div
      className="setup-page"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <div className="setup-header text-center">
        <motion.h1 variants={itemVariants}>🎯 Setup Your Interview</motion.h1>
        <motion.p variants={itemVariants}>Configure your mock interview session</motion.p>
      </div>

      <motion.div className="setup-card" variants={itemVariants}>

        <div className="option-group">
          <label>Interview Type</label>
          <div className="option-cards">
            {interviewTypes.map((t) => (
              <motion.div
                key={t.value}
                className={`option-card ${type === t.value ? 'selected' : ''}`}
                onClick={() => setType(t.value)}
                whileHover={{ scale: 1.05, y: -5 }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              >
                <div className="option-emoji">{t.emoji}</div>
                <div className="option-name">{t.name}</div>
                <div className="option-desc">{t.desc}</div>
                {type === t.value && (
                  <motion.div
                    layoutId="type-outline"
                    className="selected-outline"
                    initial={false}
                    animate={{ borderColor: '#6366f1' }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  />
                )}
              </motion.div>
            ))}
          </div>
        </div>

        <div className="option-group">
          <label>Target Role</label>
          <div className="form-group margin-0">
            <select className="styled-select" value={role} onChange={(e) => setRole(e.target.value)}>
              {roles.map((r) => (
                <option key={r.value} value={r.value}>{r.emoji} {r.value}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="option-group">
          <label>Difficulty Level</label>
          <div className="option-cards">
            {difficulties.map((d) => (
              <motion.div
                key={d.value}
                className={`option-card ${difficulty === d.value ? 'selected' : ''}`}
                onClick={() => setDifficulty(d.value)}
                whileHover={{ scale: 1.05, y: -5 }}
                whileTap={{ scale: 0.95 }}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              >
                <div className="option-emoji">{d.emoji}</div>
                <div className="option-name">{d.name}</div>
                <div className="option-desc">{d.desc}</div>
                {difficulty === d.value && (
                  <motion.div
                    layoutId="diff-outline"
                    className="selected-outline"
                    initial={false}
                    animate={{ borderColor: '#6366f1' }}
                    transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  />
                )}
              </motion.div>
            ))}
          </div>
        </div>

        <div className="option-group">
          <label>Number of Questions: <span className="highlight-number">{numQuestions}</span></label>
          <div className="slider-container">
            <input
              type="range"
              className="styled-slider"
              min="3"
              max="10"
              value={numQuestions}
              onChange={(e) => setNumQuestions(parseInt(e.target.value))}
            />
            <div className="slider-labels">
              <span>3</span>
              <span>10</span>
            </div>
          </div>
        </div>

        <motion.div className="setup-actions" variants={itemVariants}>
          <button className="btn btn-secondary back-btn" onClick={() => navigate('/')}>← Back</button>
          <motion.button
            className="btn btn-primary btn-lg start-btn"
            onClick={handleStart}
            disabled={loading}
            whileHover={{ scale: loading ? 1 : 1.02 }}
            whileTap={{ scale: loading ? 1 : 0.98 }}
            style={{ flex: 1 }}
          >
            {loading ? 'Preparing Interview...' : '🚀 Start Interview'}
          </motion.button>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default InterviewSetup;