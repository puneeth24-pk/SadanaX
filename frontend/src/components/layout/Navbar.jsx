import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 h-16 glass px-6 flex items-center justify-between">
      <Link to="/" className="flex items-center gap-2 group">
        <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg group-hover:rotate-12 transition-transform">
          <span>AI</span>
        </div>
        <span className="text-2xl font-bold text-gray-800 tracking-tight">
          Sadhana<span className="text-primary">X</span>
        </span>
      </Link>

      <div className="flex items-center gap-6">
        {user ? (
          <>
            <Link to="/dashboard" className="flex items-center gap-1.5 text-gray-600 hover:text-primary font-medium transition-colors">
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
            <Link to="/profile" className="flex items-center gap-2 bg-pink-50 hover:bg-pink-100 px-3 py-1.5 rounded-full border border-pink-100 transition-colors group">
               <span className="text-sm font-semibold text-gray-700 hidden sm:inline">
                {user.username || user.email?.split('@')[0]}
              </span>
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-gray-500 hover:text-red-500 font-medium transition-colors"
            >
              <span className="hidden sm:inline">Logout</span>
            </button>
          </>
        ) : (
          <div className="flex gap-4 items-center">
            <Link to="/login" className="text-gray-600 hover:text-primary font-semibold transition-colors">
              Login
            </Link>
            <Link to="/register" className="btn-primary py-2 px-5 text-sm">
              Get Started
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
