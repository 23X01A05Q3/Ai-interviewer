import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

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
  if (loading) return <div className="loading-screen">Loading...</div>;
  return user ? children : <Navigate to="/login" />;
};

function AppContent() {
  const { user } = useAuth();

  return (
    <Router>
      {user && <Navbar />}
      <div className={user ? 'main-content' : ''}>
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to="/" /> : <Register />} />
          <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/interview/setup" element={<PrivateRoute><InterviewSetup /></PrivateRoute>} />
          <Route path="/interview/room" element={<PrivateRoute><InterviewRoom /></PrivateRoute>} />
          <Route path="/analysis/:interviewId" element={<PrivateRoute><AnalysisReport /></PrivateRoute>} />
          <Route path="/agent" element={<PrivateRoute><AIAgent /></PrivateRoute>} />
          <Route path="/history" element={<PrivateRoute><History /></PrivateRoute>} />
          <Route path="/live-interview" element={<PrivateRoute><LiveInterview /></PrivateRoute>} />
        </Routes>
      </div>
      <ToastContainer position="top-right" autoClose={3000} />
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