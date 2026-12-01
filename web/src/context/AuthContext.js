import React, { createContext, useState, useContext, useEffect } from 'react';
import { API_BASE_URL } from '../config/api';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Mock users database based on Use Case Diagram actors
  const mockUsers = [
    {
      id: 1,
      email: 'admin@wsu.edu.et',
      password: 'password',
      role: 'admin',
      profile: {
        fullName: 'System Administrator',
        company: 'Wolaita Sodo University',
        department: 'IT Department'
      }
    },
    {
      id: 2,
      email: 'purchase@wsu.edu.et',
      password: 'password',
      role: 'purchasing_officer',
      profile: {
        fullName: 'Purchase Officer',
        company: 'Wolaita Sodo University',
        department: 'Procurement Office'
      }
    },
    {
      id: 3,
      email: 'finance@wsu.edu.et',
      password: 'password',
      role: 'finance_officer',
      profile: {
        fullName: 'Finance Officer',
        company: 'Wolaita Sodo University',
        department: 'Finance Department'
      }
    },
    {
      id: 4,
      email: 'committee@wsu.edu.et',
      password: 'password',
      role: 'tender_committee',
      profile: {
        fullName: 'Tender Committee Member',
        company: 'Wolaita Sodo University',
        department: 'Procurement Committee'
      }
    },
    {
      id: 5,
      email: 'bidder@company.com',
      password: 'password',
      role: 'bidder',
      profile: {
        fullName: 'Vendor Representative',
        company: 'ABC Supplies Ltd',
        department: 'Sales'
      }
    },
    {
      id: 6,
      email: 'technical@wsu.edu.et',
      password: 'password',
      role: 'technical_evaluator',
      profile: {
        fullName: 'Technical Evaluator',
        company: 'Wolaita Sodo University',
        department: 'Technical Department'
      }
    }
  ];

  useEffect(() => {
    // Check if user is logged in (from sessionStorage)
    const savedUser = sessionStorage.getItem('wsu_tendering_user');
    console.log('Loading user from sessionStorage:', savedUser);
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      console.log('Parsed user from sessionStorage:', parsedUser);
      setUser(parsedUser);
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        credentials: 'include' // Required to receive the HttpOnly cookie
      });

      const result = await response.json();
      console.log('[AUTH] Login response:', result);

      if (response.ok && result.success) {
        const { token, user: userData } = result.data || {};
        if (!token || !userData) {
          throw new Error('Invalid login response');
        }

        setUser(userData);
        sessionStorage.setItem('wsu_tendering_user', JSON.stringify(userData));
        sessionStorage.setItem('token', token);
        setLoading(false);
        return { success: true };
      }

      setLoading(false);
      return { success: false, error: result.message || 'Invalid email or password' };
    } catch (error) {
      console.error('[AUTH] Login error:', error);
      setLoading(false);
      return { success: false, error: error.message || 'Login failed' };
    }
  };
  const logout = () => {
    console.log('Logging out user');
    setUser(null);
    sessionStorage.removeItem('wsu_tendering_user');
    sessionStorage.removeItem('token');
    sessionStorage.clear();
    // Also call backend logout to clear cookie
    fetch(`${API_BASE_URL}/api/users/logout`, { method: 'POST', credentials: 'include' }).catch(() => { });
  };

  const refreshAccessToken = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/users/refresh-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include'
      });
      const result = await response.json();
      if (result.success) {
        sessionStorage.setItem('token', result.data.token);
        return result.data.token;
      } else {
        logout();
      }
    } catch (error) {
      console.error('[AUTH] Refresh error:', error);
      logout();
    }
  };

  // Periodically refresh token every 50 minutes (since it expires in 60)
  useEffect(() => {
    if (user) {
      const interval = setInterval(() => {
        refreshAccessToken();
      }, 50 * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const value = {
    user,
    login,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

