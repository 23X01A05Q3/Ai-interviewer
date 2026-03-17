import React, { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import { interviewAPI } from '../services/api';
import { motion } from 'framer-motion';

const AnalysisReport = () => {
  const { interviewId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [analysis, setAnalysis] = useState(location.state?.analysis || null);
  const [loading, setLoading] = useState(!location.state?.analysis);

  useEffect(() => {
    if (!analysis) {
      loadAnalysis();
    }
  }, [interviewId]);

  const loadAnalysis = async () => {
    try {
      const response = await interviewAPI.getInterview(interviewId);
      setAnalysis(response.data.interview?.analysis);
    } catch (err) {
      console.error('Error loading analysis:', err);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (score) => {
    if (score >= 80) return 'var(--success)';
    if (score >= 50) return 'var(--warning)';
    return 'var(--danger)';
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.15 }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 100 } }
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

  if (!analysis) {
    return (
      <motion.div className="analysis-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <h3>Analysis Not Found</h3>
          <Link to="/" className="btn btn-primary">Go to Dashboard</Link>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="analysis-page"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <motion.div className="analysis-header" variants={itemVariants}>
        <h1>📊 Interview Analysis Report</h1>
        <p style={{ color: 'var(--gray-light)', fontSize: '1.1rem', marginTop: '8px' }}>Detailed breakdown of your performance</p>
      </motion.div>

      <motion.div className="overall-score-section" variants={itemVariants}>
        <motion.div
          className="score-circle"
          style={{ '--score': analysis.overall_score }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 100, delay: 0.2 }}
        >
          <div className="score-circle-inner">
            <motion.div
              className="score-number"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
            >{analysis.overall_score}</motion.div>
            <div className="score-label">out of 100</div>
          </div>
        </motion.div>
        <motion.div
          className={`readiness-badge ${analysis.ready_for_interview ? 'ready' : 'not-ready'}`}
          whileHover={{ scale: 1.05, y: -2 }}
        >
          {analysis.ready_for_interview ? '✅ Interview Ready!' : '📈 Keep Practicing'}
        </motion.div>
      </motion.div>

      {analysis.category_scores && (
        <motion.div className="category-scores" variants={containerVariants}>
          {Object.entries(analysis.category_scores).map(([category, score]) => (
            <motion.div
              key={category}
              className="category-card"
              variants={itemVariants}
              whileHover={{ y: -5, boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)' }}
              style={{ background: 'rgba(30, 41, 59, 0.6)', padding: '20px', borderRadius: 'var(--radius)', border: '1px solid rgba(255,255,255,0.05)' }}
            >
              <div className="category-header">
                <span className="category-name">{category.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</span>
                <span className="category-score" style={{ color: getCategoryColor(score), fontWeight: 'bold' }}>{score}%</span>
              </div>
              <div className="category-bar" style={{ background: 'var(--dark-3)', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
                <motion.div
                  className="category-bar-fill"
                  style={{ height: '100%', backgroundColor: getCategoryColor(score) }}
                  initial={{ width: 0 }}
                  animate={{ width: `${score}%` }}
                  transition={{ duration: 1, delay: 0.5, ease: "easeOut" }}
                ></motion.div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {analysis.strengths && (
        <motion.div className="analysis-section" variants={itemVariants}>
          <h2>💪 Strengths</h2>
          <ul className="strength-list" style={{ listStyleType: 'none', padding: 0 }}>
            {analysis.strengths.map((s, i) => (
              <motion.li
                key={i}
                whileHover={{ x: 5 }}
                style={{ padding: '12px 16px', background: 'rgba(34, 197, 94, 0.1)', borderLeft: '3px solid var(--success)', marginBottom: '8px', borderRadius: '4px' }}
              >{s}</motion.li>
            ))}
          </ul>
        </motion.div>
      )}

      {analysis.weaknesses && (
        <motion.div className="analysis-section" variants={itemVariants}>
          <h2>📝 Areas for Improvement</h2>
          <ul className="weakness-list" style={{ listStyleType: 'none', padding: 0 }}>
            {analysis.weaknesses.map((w, i) => (
              <motion.li
                key={i}
                whileHover={{ x: 5 }}
                style={{ padding: '12px 16px', background: 'rgba(239, 68, 68, 0.1)', borderLeft: '3px solid var(--danger)', marginBottom: '8px', borderRadius: '4px' }}
              >{w}</motion.li>
            ))}
          </ul>
        </motion.div>
      )}

      {analysis.suggestions && (
        <motion.div className="analysis-section" variants={itemVariants}>
          <h2>💡 Suggestions</h2>
          {analysis.suggestions.map((s, i) => (
            <motion.div
              key={i}
              className="suggestion-card"
              whileHover={{ scale: 1.01 }}
              style={{ padding: '16px', background: 'var(--dark-2)', borderRadius: 'var(--radius)', border: '1px solid var(--dark-3)', marginBottom: '12px' }}
            >
              <div className="suggestion-area" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <strong className="area-name">{s.area}</strong>
                <span className={`priority-badge priority-${s.priority}`} style={{ fontSize: '0.8rem', padding: '2px 8px', borderRadius: '12px', background: 'rgba(255,255,255,0.1)' }}>{s.priority}</span>
              </div>
              <div className="suggestion-text" style={{ color: 'var(--gray-light)' }}>{s.suggestion}</div>
            </motion.div>
          ))}
        </motion.div>
      )}

      {analysis.improvement_plan && (
        <motion.div className="analysis-section" variants={itemVariants}>
          <h2>🗺️ Improvement Plan</h2>
          <div className="improvement-plan" style={{ background: 'rgba(99, 102, 241, 0.05)', padding: '24px', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(99, 102, 241, 0.2)' }}>
            <p style={{ lineHeight: 1.6 }}>{analysis.improvement_plan}</p>
          </div>
        </motion.div>
      )}

      <motion.div
        variants={itemVariants}
        style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: '40px', paddingBottom: '40px' }}
      >
        <motion.button className="btn btn-secondary" onClick={() => navigate('/')} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>← Dashboard</motion.button>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Link to="/interview/setup" className="btn btn-primary" style={{ display: 'inline-block' }}>🔄 Practice Again</Link>
        </motion.div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Link to="/agent" className="btn btn-success" style={{ display: 'inline-block' }}>🤖 Get AI Coaching</Link>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};

export default AnalysisReport;