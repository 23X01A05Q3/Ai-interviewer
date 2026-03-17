import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { interviewAPI } from '../services/api';
import './History.css'; // Import the new CSS

const History = () => {
  const [interviews, setInterviews] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const response = await interviewAPI.getHistory();
      setInterviews(response.data.interviews || []);
    } catch (err) {
      console.error('Error loading history:', err);
    } finally {
      setLoading(false);
    }
  };

  const getTypeIcon = (type) => {
    const icons = { technical: '💻', behavioral: '🗣️', hr: '👔' };
    return icons[type] || '📝';
  };

  const getScoreColor = (score) => {
    if (score >= 80) return '#22c55e'; // Success
    if (score >= 50) return '#f59e0b'; // Warning
    return '#ef4444'; // Danger
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const filteredInterviews = interviews.filter((i) => {
    if (filter === 'all') return true;
    if (filter === 'completed') return i.status === 'completed';
    return i.type === filter;
  });

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (index) => ({
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.4,
        delay: index * 0.1,
        type: 'spring',
        stiffness: 100
      }
    }),
    exit: { opacity: 0, scale: 0.95, transition: { duration: 0.2 } }
  };

  const handleContinue = (e, interview) => {
    e.preventDefault();
    // Normally we might navigate to resume, here we can redirect to /interview/setup
    // or /live-interview if it supports resuming
    navigate('/interview/setup');
  };

  if (loading) return (
    <div className="loading-screen">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
        style={{ width: 40, height: 40, border: '4px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%' }}
      />
    </div>
  );

  return (
    <motion.div
      className="history-page"
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
    >
      <h1 className="history-header-title">
        <motion.span
          initial={{ rotate: -10 }}
          animate={{ rotate: 10 }}
          transition={{ yoyo: Infinity, duration: 1.5, ease: "easeInOut" }}
        >
          📋
        </motion.span>
        Interview History
      </h1>

      <div className="history-filters">
        {['All', 'Completed', 'Technical', 'Behavioral', 'Hr'].map((f) => {
          const filterValue = f.toLowerCase();
          return (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              key={filterValue}
              className={`filter-btn ${filter === filterValue ? 'active' : ''}`}
              onClick={() => setFilter(filterValue)}
            >
              {f}
            </motion.button>
          )
        })}
      </div>

      {filteredInterviews.length > 0 ? (
        <motion.div layout className="history-list">
          <AnimatePresence mode="popLayout">
            {filteredInterviews.map((interview, index) => (
              <motion.div
                key={interview._id || index}
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                custom={index}
                layout
              >
                <Link
                  to={interview.status === 'completed' ? `/analysis/${interview._id}` : '#'}
                  className="history-card"
                  onClick={(e) => {
                    if (interview.status !== 'completed') e.preventDefault();
                  }}
                >
                  <div className="hc-left">
                    <motion.div
                      className="hc-icon"
                      whileHover={{ rotate: 15, scale: 1.1 }}
                      transition={{ type: "spring", stiffness: 300 }}
                    >
                      {getTypeIcon(interview.type)}
                    </motion.div>
                    <div className="hc-info">
                      <div className="hc-type">{interview.type} Interview</div>
                      <div className="hc-role">{interview.role || 'Software Engineer'}</div>
                      <div className="hc-date">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                          <line x1="16" y1="2" x2="16" y2="6"></line>
                          <line x1="8" y1="2" x2="8" y2="6"></line>
                          <line x1="3" y1="10" x2="21" y2="10"></line>
                        </svg>
                        {formatDate(interview.created_at)}
                      </div>
                    </div>
                  </div>
                  <div className="hc-right">
                    {interview.status === 'completed' ? (
                      <div className="hc-score-container">
                        <div className="hc-score" style={{ color: getScoreColor(interview.overall_score) }}>
                          {interview.overall_score !== undefined ? interview.overall_score : '-'}<span style={{ fontSize: '1rem', color: '#64748b' }}>/100</span>
                        </div>
                        <div className="hc-score-label">Overall Score</div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                        <motion.span
                          className="status-badge in-progress"
                          animate={{ opacity: [1, 0.6, 1] }}
                          transition={{ repeat: Infinity, duration: 2 }}
                        >
                          <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'currentColor' }} />
                          In Progress
                        </motion.span>
                        <motion.button
                          className="continue-btn"
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={(e) => handleContinue(e, interview)}
                        >
                          Continue
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="5" y1="12" x2="19" y2="12"></line>
                            <polyline points="12 5 19 12 12 19"></polyline>
                          </svg>
                        </motion.button>
                      </div>
                    )}
                  </div>
                </Link>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <motion.div
          className="empty-state"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <div className="empty-icon">📝</div>
          <h3>No interviews found</h3>
          <p>Start your first mock interview to see it here</p>
          <Link to="/interview/setup" className="btn btn-primary" style={{ display: 'inline-flex' }}>Start an Interview</Link>
        </motion.div>
      )}
    </motion.div>
  );
};

export default History;