import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { interviewAPI } from '../services/api';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

// A simple counting animation component
const AnimatedCounter = ({ from, to, duration = 1.5 }) => {
  const [count, setCount] = useState(from);

  useEffect(() => {
    let startTime = null;
    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = timestamp - startTime;
      const percentage = Math.min(progress / (duration * 1000), 1);

      // Easing function (easeOutExpo)
      const easeAmount = percentage === 1 ? 1 : 1 - Math.pow(2, -10 * percentage);
      const current = from + (to - from) * easeAmount;

      setCount(Math.floor(current));

      if (percentage < 1) {
        requestAnimationFrame(animate);
      } else {
        setCount(to);
      }
    };

    requestAnimationFrame(animate);
  }, [from, to, duration]);

  return <span>{count}</span>;
}

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentInterviews, setRecentInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [statsRes, historyRes] = await Promise.all([
        interviewAPI.getStats(),
        interviewAPI.getHistory(),
      ]);
      setStats(statsRes.data.stats);
      setRecentInterviews(historyRes.data.interviews?.slice(0, 5) || []);
    } catch (err) {
      console.error('Error loading dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'score-high';
    if (score >= 50) return 'score-medium';
    return 'score-low';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric'
    });
  };

  // Determine actual display values
  const totalInterviews = stats?.total_interviews || (recentInterviews.length > 0 ? recentInterviews.length : 0);
  const avgScore = Math.round(stats?.avg_score || 0);
  const bestScore = Math.round(stats?.max_score || 0);
  const isReady = avgScore >= 70;

  const completedInterviews = recentInterviews.filter(i => i.status === 'completed').reverse();
  const hasCompleted = completedInterviews.length > 0;

  const displayLabels = hasCompleted
    ? completedInterviews.map((_, i) => `Interview ${i + 1}`)
    : ['Mock #1', 'Mock #2', 'Mock #3', 'Mock #4', 'Target'];

  const displayData = hasCompleted
    ? completedInterviews.map(i => i.overall_score || 0)
    : [40, 52, 65, 78, 92]; // Nice sample growth curve

  const chartData = {
    labels: displayLabels,
    datasets: [
      {
        label: 'Score',
        data: displayData,
        borderColor: hasCompleted ? '#6366f1' : '#64748b',
        backgroundColor: hasCompleted ? 'rgba(99, 102, 241, 0.2)' : 'rgba(100, 116, 139, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 6,
        pointBackgroundColor: hasCompleted ? '#6366f1' : '#64748b',
        borderDash: hasCompleted ? [] : [5, 5],
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: { enabled: hasCompleted } // Disable tooltips on mock data
    },
    scales: {
      y: { beginAtZero: true, max: 100, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#64748b' } },
      x: { grid: { display: false }, ticks: { color: '#64748b' } },
    },
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: { type: 'spring', stiffness: 100 }
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          style={{ width: 40, height: 40, border: '4px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%' }}
        />
      </div>
    );
  }

  return (
    <motion.div
      className="dashboard"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <motion.div className="dashboard-header" variants={itemVariants}>
        <h1>Welcome back, {user?.name?.split(' ')[0]}! 👋</h1>
        <p>Here's your interview preparation overview</p>
      </motion.div>

      <motion.div className="stats-grid" variants={containerVariants}>
        <motion.div
          className="stat-card"
          variants={itemVariants}
          whileHover={{ y: -5, scale: 1.02, boxShadow: '0 10px 25px -5px rgba(99, 102, 241, 0.2)', cursor: 'pointer' }}
          onClick={() => navigate('/history')}
          title="Click to view full history"
        >
          <div className="stat-icon purple">📝</div>
          <div className="stat-value"><AnimatedCounter from={0} to={totalInterviews} /></div>
          <div className="stat-label">Total Interviews</div>
        </motion.div>

        <motion.div
          className="stat-card"
          variants={itemVariants}
          whileHover={{ y: -5, scale: 1.02, boxShadow: '0 10px 25px -5px rgba(14, 165, 233, 0.2)', cursor: 'pointer' }}
          onClick={() => navigate('/history')}
          title="Score is calculated from completed interviews"
        >
          <div className="stat-icon blue">📊</div>
          <div className="stat-value"><AnimatedCounter from={0} to={avgScore} /></div>
          <div className="stat-label">Average Score</div>
        </motion.div>

        <motion.div
          className="stat-card"
          variants={itemVariants}
          whileHover={{ y: -5, scale: 1.02, boxShadow: '0 10px 25px -5px rgba(34, 197, 94, 0.2)' }}
        >
          <div className="stat-icon green">🏆</div>
          <div className="stat-value"><AnimatedCounter from={0} to={bestScore} /></div>
          <div className="stat-label">Best Score</div>
        </motion.div>

        <motion.div
          className="stat-card"
          variants={itemVariants}
          whileHover={{ y: -5, scale: 1.02, boxShadow: '0 10px 25px -5px rgba(245, 158, 11, 0.2)', cursor: 'pointer' }}
          onClick={() => navigate('/interview/setup')}
          title="Click to start a new practice session"
        >
          <motion.div
            className="stat-icon orange"
            animate={isReady ? { scale: [1, 1.1, 1] } : { rotate: [0, -10, 10, -10, 10, 0] }}
            transition={isReady ? { repeat: Infinity, duration: 2 } : { delay: 2, duration: 1, repeat: Infinity, repeatDelay: 3 }}
          >
            {isReady ? '✅' : '🎯'}
          </motion.div>
          <div className="stat-value">{isReady ? 'Ready' : '📈'}</div>
          <div className="stat-label">{isReady ? 'Interview Ready' : 'Keep Practicing'}</div>
        </motion.div>
      </motion.div>

      <div className="dashboard-grid">
        <motion.div className="dashboard-card" variants={itemVariants}>
          <h3>⚡ Quick Actions</h3>
          <div className="quick-actions">
            <Link to="/interview/setup" className="action-card">
              <div className="action-icon">🎤</div>
              <div className="action-title">Start Interview</div>
              <div className="action-desc">Begin a mock interview</div>
            </Link>
            <Link to="/agent" className="action-card">
              <div className="action-icon">🤖</div>
              <div className="action-title">AI Coach</div>
              <div className="action-desc">Get personalized help</div>
            </Link>
            <Link to="/history" className="action-card">
              <div className="action-icon">📋</div>
              <div className="action-title">View History</div>
              <div className="action-desc">Past interviews</div>
            </Link>
            <Link to="/live-interview" className="action-card">
              <div className="action-icon">🎙️</div>
              <div className="action-title">Live Voice Interview</div>
              <div className="action-desc">Practice speaking skills</div>
            </Link>
          </div>
        </motion.div>

        <motion.div className="dashboard-card" variants={itemVariants}>
          <h3>📈 Progress</h3>
          <div style={{ position: 'relative', height: '300px' }}>
            <div className="chart-container" style={{ height: '100%', opacity: hasCompleted ? 1 : 0.4, filter: hasCompleted ? 'none' : 'grayscale(1)' }}>
              <Line data={chartData} options={chartOptions} />
            </div>
            {!hasCompleted && (
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                background: 'rgba(15, 23, 42, 0.3)', borderRadius: 'var(--radius)', backdropFilter: 'blur(3px)',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📉</div>
                <h4 style={{ fontWeight: 700, color: 'var(--white)', marginBottom: '8px', fontSize: '1.2rem' }}>Sample Progress</h4>
                <p style={{ fontSize: '0.9rem', color: 'var(--gray)', width: '70%', lineHeight: 1.5 }}>
                  Complete your first mock interview to unlock your personalized real-time progress chart!
                </p>
                <Link to="/interview/setup" className="btn btn-primary" style={{ marginTop: '16px', padding: '8px 24px', fontSize: '0.9rem' }}>Start Now</Link>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      <motion.div className="dashboard-card" variants={itemVariants}>
        <h3>🕐 Recent Interviews</h3>
        {recentInterviews.length > 0 ? (
          <ul className="recent-list">
            {recentInterviews.map((interview) => (
              <li key={interview._id} className="recent-item">
                <div className="item-info">
                  <div className="item-type">{interview.type}</div>
                  <div className="item-role">{interview.role}</div>
                  <div className="item-date">{formatDate(interview.created_at)}</div>
                </div>
                {interview.status === 'completed' ? (
                  <Link to={`/analysis/${interview._id}`} className={`score-badge ${getScoreColor(interview.overall_score)}`}>
                    {interview.overall_score}/100
                  </Link>
                ) : (
                  <span className="score-badge score-medium">In Progress</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">🎤</div>
            <h3>No interviews yet</h3>
            <p>Start your first mock interview to begin tracking progress</p>
            <Link to="/interview/setup" className="btn btn-primary">Start First Interview</Link>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default Dashboard;