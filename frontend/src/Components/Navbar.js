import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Code,
  Heart,
  LogOut,
  Trophy
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import SessionExpiredModal from './SessionExpiredModal';
import {
  clearAuth,
  expireSession,
  SESSION_EXPIRED_EVENT
} from '../utils/Api';

const API_BASE = 'http://localhost:5000/api';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const profileRef = useRef(null);

  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  const [profileSummary, setProfileSummary] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [showSessionExpired, setShowSessionExpired] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('jwtToken');
    const storedUsername = localStorage.getItem('username');

    if (token && storedUsername) {
      setIsLoggedIn(true);
      setUsername(storedUsername);
    } else {
      setIsLoggedIn(false);
      setUsername('');
      setProfileSummary(null);
    }
  }, [location]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setShowProfile(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    const handleSessionExpired = () => {
      setIsLoggedIn(false);
      setUsername('');
      setProfileSummary(null);
      setShowProfile(false);
      setShowSessionExpired(true);
    };

    window.addEventListener(
      SESSION_EXPIRED_EVENT,
      handleSessionExpired
    );

    return () => {
      window.removeEventListener(
        SESSION_EXPIRED_EVENT,
        handleSessionExpired
      );
    };
  }, []);

  const handleExpiredToken = () => {
    expireSession();
  };

  const handleProfileClick = async () => {
    const isOpening = !showProfile;
    setShowProfile(isOpening);

    if (!isOpening || profileSummary) return;

    setProfileLoading(true);

    try {
      const token = localStorage.getItem('jwtToken');

      const res = await fetch(`${API_BASE}/user/profile-summary`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (res.status === 401) {
        handleExpiredToken();
        return;
      }

      if (!res.ok) {
        throw new Error(
          `Failed to fetch profile summary: ${res.status}`
        );
      }

      const data = await res.json();
      setProfileSummary(data);
    } catch (err) {
      console.error('Failed to fetch profile summary', err);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleLogout = () => {
    clearAuth();
    setIsLoggedIn(false);
    setUsername('');
    setProfileSummary(null);
    setShowProfile(false);
    setShowSessionExpired(false);
    navigate('/');
  };

  const handleSessionSignIn = () => {
    setShowSessionExpired(false);
    navigate('/login');
  };

  const handleSessionGoHome = () => {
    setShowSessionExpired(false);
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  const navLinkClass = (path) =>
    `inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium transition-colors ${
      isActive(path)
        ? 'border-orange-500 text-gray-900'
        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
    }`;

  return (
    <>
      <nav className="relative z-50 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex h-16 justify-between">
            <div className="flex items-center">
              <Link
                to="/"
                className="flex flex-shrink-0 items-center"
              >
                <Code className="h-8 w-8 text-orange-500" />
                <span className="ml-2 text-xl font-bold text-gray-800">
                  CodeJudge
                </span>
              </Link>

              <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                <Link to="/" className={navLinkClass('/')}>
                  Home
                </Link>

                <Link
                  to="/problems"
                  className={navLinkClass('/problems')}
                >
                  Problems
                </Link>

                {isLoggedIn && (
                  <Link
                    to="/submissions"
                    className={navLinkClass('/submissions')}
                  >
                    Submissions
                  </Link>
                )}
              </div>
            </div>

            <div className="flex items-center">
              {!isLoggedIn ? (
                <Link
                  to="/login"
                  className="rounded-md bg-orange-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2"
                >
                  Sign In
                </Link>
              ) : (
                <div className="relative" ref={profileRef}>
                  <button
                    type="button"
                    onClick={handleProfileClick}
                    className="flex items-center space-x-2 rounded-md px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500">
                      <span className="text-sm font-bold text-white">
                        {username.charAt(0).toUpperCase()}
                      </span>
                    </div>

                    <span className="hidden sm:block">
                      {username}
                    </span>

                    <ChevronDown className="h-4 w-4 text-gray-500" />
                  </button>

                  {showProfile && (
                    <div className="absolute right-0 z-50 mt-2 w-64 rounded-lg border border-gray-200 bg-white py-2 shadow-lg">
                      <div className="border-b border-gray-100 px-4 py-3">
                        <div className="flex items-center space-x-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-500">
                            <span className="font-bold text-white">
                              {username.charAt(0).toUpperCase()}
                            </span>
                          </div>

                          <div>
                            <p className="font-semibold text-gray-800">
                              {username}
                            </p>
                            <p className="text-xs text-gray-500">
                              Coder
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="border-b border-gray-100 px-4 py-3">
                        {profileLoading ? (
                          <div className="flex justify-center py-2">
                            <div className="h-5 w-5 animate-spin rounded-full border-b-2 border-orange-500" />
                          </div>
                        ) : profileSummary ? (
                          <div className="flex justify-around">
                            <div className="text-center">
                              <p className="text-2xl font-bold text-orange-500">
                                {profileSummary.solvedCount}
                              </p>
                              <p className="text-xs text-gray-500">
                                Solved
                              </p>
                            </div>

                            <div className="w-px bg-gray-200" />

                            <div className="text-center">
                              <p className="text-2xl font-bold text-orange-500">
                                {profileSummary.favouriteCount}
                              </p>
                              <p className="text-xs text-gray-500">
                                Favourites
                              </p>
                            </div>
                          </div>
                        ) : (
                          <p className="text-center text-xs text-gray-500">
                            Could not load stats
                          </p>
                        )}
                      </div>

                      <div className="py-1">
                        <button
                          type="button"
                          onClick={() => {
                            navigate('/progress');
                            setShowProfile(false);
                          }}
                          className="flex w-full items-center px-4 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-50"
                        >
                          <Trophy className="mr-3 h-4 w-4 text-orange-500" />
                          Progress
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            navigate('/favourites');
                            setShowProfile(false);
                          }}
                          className="flex w-full items-center px-4 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-50"
                        >
                          <Heart className="mr-3 h-4 w-4 text-orange-500" />
                          Favourites
                        </button>

                        <div className="mt-1 border-t border-gray-100 pt-1">
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="flex w-full items-center px-4 py-2 text-sm text-red-600 transition-colors hover:bg-red-50"
                          >
                            <LogOut className="mr-3 h-4 w-4" />
                            Logout
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 sm:hidden">
          <div className="space-y-1 pb-3 pt-2">
            <Link
              to="/"
              className="block py-2 pl-3 pr-4 text-base font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-700"
            >
              Home
            </Link>

            <Link
              to="/problems"
              className="block border-l-4 border-orange-500 bg-orange-50 py-2 pl-3 pr-4 text-base font-medium text-orange-700"
            >
              Problems
            </Link>

            {isLoggedIn && (
              <Link
                to="/submissions"
                className="block py-2 pl-3 pr-4 text-base font-medium text-gray-500 hover:bg-gray-50 hover:text-gray-700"
              >
                Submissions
              </Link>
            )}

            {!isLoggedIn && (
              <Link
                to="/login"
                className="block py-2 pl-3 pr-4 text-base font-medium text-orange-500 hover:bg-gray-50"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </nav>

      <SessionExpiredModal
        open={showSessionExpired}
        onSignIn={handleSessionSignIn}
        onGoHome={handleSessionGoHome}
      />
    </>
  );
};

export default Navbar;