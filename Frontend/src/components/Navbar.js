import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';

const Navbar = ({ theme, toggleTheme }) => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const navItems = [
    { path: '/', icon: '📊', label: 'Dashboard' },
    { path: '/interview/setup', icon: '🎤', label: 'New Interview' },
    { path: '/agent', icon: '🤖', label: 'AI Coach' },
    { path: '/history', icon: '📋', label: 'History' },
  ];

  return (
    <nav className="navbar">
      <motion.div
        className="navbar-logo"
        whileHover={{ scale: 1.05 }}
        style={{ cursor: 'pointer' }}
      >
        <motion.div
          className="logo-icon"
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ repeat: Infinity, duration: 5, ease: "easeInOut" }}
        >🎯</motion.div>
        <h2>InterviewPro AI</h2>
      </motion.div>

      <ul className="nav-links">
        {navItems.map((item) => (
          <motion.li
            key={item.path}
            whileHover={{ scale: 1.03, x: 5 }}
            whileTap={{ scale: 0.95 }}
          >
            <Link
              to={item.path}
              className={location.pathname === item.path ? 'active' : ''}
              style={{ display: 'flex', alignItems: 'center' }}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
              {location.pathname === item.path && (
                <motion.div
                  layoutId="active-indicator"
                  style={{ marginLeft: 'auto', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--primary)' }}
                />
              )}
            </Link>
          </motion.li>
        ))}
        {/* Theme Toggle in Nav Links */}
        <motion.li
          style={{ marginTop: 'auto', paddingTop: '20px' }}
          whileHover={{ scale: 1.03, x: 5 }}
          whileTap={{ scale: 0.95 }}
        >
          <button
            onClick={toggleTheme}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              width: '100%',
              padding: '12px 16px',
              background: 'transparent',
              border: 'none',
              color: 'var(--gray-light)',
              cursor: 'pointer',
              fontSize: '0.95rem',
              fontWeight: 500,
              borderRadius: 'var(--radius)',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.background = 'rgba(99, 102, 241, 0.1)';
              e.currentTarget.style.color = 'var(--primary-light)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = 'var(--gray-light)';
            }}
          >
            <motion.span
              className="nav-icon"
              initial={{ rotate: 0 }}
              animate={{ rotate: theme === 'dark' ? 0 : 180 }}
            >
              {theme === 'dark' ? '☀️' : '🌙'}
            </motion.span>
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
        </motion.li>
      </ul>


      <div className="nav-user">
        <motion.div
          className="nav-user-avatar"
          whileHover={{ scale: 1.1, rotate: 5 }}
        >
          {user?.name?.charAt(0)?.toUpperCase() || 'U'}
        </motion.div>
        <div className="nav-user-info">
          <div className="name">{user?.name || 'User'}</div>
          <div className="email">{user?.email || ''}</div>
        </div>
        <motion.button
          className="logout-btn"
          onClick={logout}
          title="Logout"
          whileHover={{ scale: 1.2, rotate: -15, color: 'var(--danger)' }}
          whileTap={{ scale: 0.9 }}
        >
          🚪
        </motion.button>
      </div>
    </nav>
  );
};

export default Navbar;