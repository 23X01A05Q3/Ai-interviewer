import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastContainer } from 'react-toastify';
import { AnimatePresence, motion } from 'framer-motion';
import 'react-toastify/dist/ReactToastify.css';
import './App.css';

import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import InterviewSetup from './components/InterviewSetup';
import InterviewRoom from './components/InterviewRoom';
import AnalysisReport from './components/AnalysisReport';
import AIAgent from './components/AIAgent';
import History from './components/History';
import Login from './components/Login';
import Register from './components/Register';
import LiveInterview from './components/LiveInterview';

const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">
    <motion.div
      animate={{ rotate: 360 }}
      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
      style={{ width: 40, height: 40, border: '4px solid #6366f1', borderTopColor: 'transparent', borderRadius: '50%' }}
    />
  </div>;
  return user ? children : <Navigate to="/login" />;
};

const pageVariants = {
  initial: { opacity: 0, y: 15 },
  in: { opacity: 1, y: 0 },
  out: { opacity: 0, y: -15 }
};

const pageTransition = {
  type: 'tween',
  ease: 'anticipate',
  duration: 0.4
};

const PageWrapper = ({ children }) => (
  <motion.div
    initial="initial"
    animate="in"
    exit="out"
    variants={pageVariants}
    transition={pageTransition}
  >
    {children}
  </motion.div>
);

const AnimatedRoutes = () => {
  const location = useLocation();
  const { user } = useAuth();

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/login" element={user ? <Navigate to="/" /> : <PageWrapper><Login /></PageWrapper>} />
        <Route path="/register" element={user ? <Navigate to="/" /> : <PageWrapper><Register /></PageWrapper>} />
        <Route path="/" element={<PrivateRoute><PageWrapper><Dashboard /></PageWrapper></PrivateRoute>} />
        <Route path="/interview/setup" element={<PrivateRoute><PageWrapper><InterviewSetup /></PageWrapper></PrivateRoute>} />
        <Route path="/interview/room" element={<PrivateRoute><PageWrapper><InterviewRoom /></PageWrapper></PrivateRoute>} />
        <Route path="/analysis/:interviewId" element={<PrivateRoute><PageWrapper><AnalysisReport /></PageWrapper></PrivateRoute>} />
        <Route path="/agent" element={<PrivateRoute><PageWrapper><AIAgent /></PageWrapper></PrivateRoute>} />
        <Route path="/history" element={<PrivateRoute><PageWrapper><History /></PageWrapper></PrivateRoute>} />
        <Route path="/live-interview" element={<PrivateRoute><PageWrapper><LiveInterview /></PageWrapper></PrivateRoute>} />
      </Routes>
    </AnimatePresence>
  );
};

function AppContent() {
  const { user } = useAuth();

  // Theme state
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });

  // Apply theme to html root when theme changes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <Router>
      {user && <Navbar theme={theme} toggleTheme={toggleTheme} />}
      <div className={user ? 'main-content' : ''}>
        <AnimatedRoutes />
      </div>
      <ToastContainer position="top-right" autoClose={3000} theme={theme} />
    </Router>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;