export const API_BASE = 'http://localhost:5000/api';

export const SESSION_EXPIRED_EVENT = 'session-expired';

export const clearAuth = () => {
  localStorage.removeItem('jwtToken');
  localStorage.removeItem('userId');
  localStorage.removeItem('username');
  localStorage.removeItem('roles');
};

export const expireSession = () => {
  clearAuth();
  window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
};

export const fetchWithAuth = async (url, options = {}) => {
  const token = localStorage.getItem('jwtToken');

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers
  });

  if (response.status === 401) {
    expireSession();
    return null;
  }

  return response;
};

export const fetchPublic = async (url, options = {}) => {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  return fetch(`${API_BASE}${url}`, {
    ...options,
    headers
  });
};