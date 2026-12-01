import React, { createContext, useState, useContext, useEffect } from 'react';
import { API_BASE_URL } from '../../config/api';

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

  useEffect(() => {
    const verifySession = async () => {
      const savedUser = sessionStorage.getItem('user');
      const savedToken = sessionStorage.getItem('token');

      console.log('AuthContext - Checking saved auth:', { savedUser: !!savedUser, savedToken: !!savedToken });

      if (savedUser && savedToken) {
        try {
          // Verify token with backend
          const API_BASE =
            (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
            process.env?.REACT_APP_API_BASE_URL ||
            '';

          const response = await fetch(`${API_BASE_URL}/api/users/me`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${savedToken}`,
              'Content-Type': 'application/json'
            }
          });

          if (response.ok) {
            const result = await response.json();
            if (result.success) {
              console.log('AuthContext - Session verified:', result.data);
              setUser(result.data);
              // Update stored user data with latest from server
              sessionStorage.setItem('user', JSON.stringify(result.data));
            } else {
              throw new Error('Session verification failed');
            }
          } else {
            throw new Error('Token expired or invalid');
          }
        } catch (error) {
          console.error('AuthContext - Session invalid:', error);
          // Clear invalid session
          sessionStorage.removeItem('user');
          sessionStorage.removeItem('token');
          setUser(null);
        }
      }
      setLoading(false);
    };

    verifySession();
  }, []);

  const login = async (email, password) => {
    try {
      const API_BASE =
        (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) ||
        process.env?.REACT_APP_API_BASE_URL ||
        '';

      // Try real backend authentication first
      let backendFailureMessage = null;
      try {
        // Use full URL to bypass proxy issues
        const response = await fetch(`${API_BASE_URL}/api/users/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });

        const result = await response.json();
        console.log('[AuthContext] Backend login response:', result);

        if (response.ok && result.success) {
          const { token, user: userData } = result.data || {};
          if (!token || !userData) {
            throw new Error('Invalid login payload');
          }

          sessionStorage.setItem('user', JSON.stringify(userData));
          sessionStorage.setItem('token', token);
          setUser(userData);
          return { success: true, user: userData };
        }
        backendFailureMessage = result?.message || null;
      } catch (networkError) {
        console.warn('[AuthContext] Backend login failed, falling back to demo auth:', networkError.message);
      }

      // Fallback 1: locally stored employees created by admin (legacy/demo feature)
      const createdUsersRaw = sessionStorage.getItem('wsu_created_users');
      if (createdUsersRaw) {
        try {
          const createdUsers = JSON.parse(createdUsersRaw);
          const matched = Array.isArray(createdUsers)
            ? createdUsers.find(u => u.email === email && u.password === password)
            : null;
          if (matched) {
            const userFromStore = {
              id: '000000000000000000000000',
              _id: '000000000000000000000000',
              email: matched.email,
              username: matched.email.split('@')[0],
              role: matched.role,
              profile: matched.profile || { fullName: matched.fullName || matched.email.split('@')[0], company: matched.company || 'Wolaita Sodo University' }
            };
            sessionStorage.setItem('user', JSON.stringify(userFromStore));
            sessionStorage.setItem('token', `mock-${userFromStore.role}-token`);
            setUser(userFromStore);
            return { success: true, user: userFromStore };
          }
        } catch (e) {
          console.warn('Failed to parse wsu_created_users:', e);
        }
      }

      // Fallback 2: built-in demo users (for offline demos)
      const demoUsers = [
        { email: 'admin@wsu.edu.et', password: 'password', role: 'admin', profile: { fullName: 'System Administrator', company: 'Wolaita Sodo University' } },
        { email: 'purchase@wsu.edu.et', password: 'password', role: 'purchasing_officer', profile: { fullName: 'Purchase Officer', company: 'Wolaita Sodo University' } },
        { email: 'finance@wsu.edu.et', password: 'password', role: 'finance_officer', profile: { fullName: 'Finance Officer', company: 'Wolaita Sodo University' } },
        { email: 'committee@wsu.edu.et', password: 'password', role: 'tender_committee', profile: { fullName: 'Tender Committee Member', company: 'Wolaita Sodo University' } },
        { email: 'technical@wsu.edu.et', password: 'password', role: 'technical_evaluator', profile: { fullName: 'Technical Evaluator', company: 'Wolaita Sodo University' } },
        { email: 'bidder@company.com', password: 'password', role: 'bidder', profile: { fullName: 'Vendor Representative', company: 'ABC Supplies Ltd' } }
      ];

      const demoMatch = demoUsers.find(u => u.email === email && u.password === password);
      if (demoMatch) {
        const userFromDemo = {
          id: '000000000000000000000000',
          _id: '000000000000000000000000',
          email: demoMatch.email,
          username: demoMatch.email.split('@')[0],
          role: demoMatch.role,
          profile: demoMatch.profile
        };
        sessionStorage.setItem('user', JSON.stringify(userFromDemo));
        sessionStorage.setItem('token', `mock-${userFromDemo.role}-token`);
        setUser(userFromDemo);
        return { success: true, user: userFromDemo };
      }

      return { success: false, error: backendFailureMessage || 'Invalid email or password' };
    } catch (error) {
      console.error('AuthContext - Login error:', error);
      return { success: false, error: 'Login failed' };
    }
  };

  const logout = () => {
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('token');
    setUser(null);
  };

  const value = {
    user,
    login,
    logout,
    loading,
    // Add a method to refresh user from sessionStorage
    refreshUser: () => {
      const savedUser = sessionStorage.getItem('user');
      const savedToken = sessionStorage.getItem('token');
      if (savedUser && savedToken) {
        try {
          const userData = JSON.parse(savedUser);
          setUser(userData);
          return userData;
        } catch (error) {
          console.error('Error refreshing user:', error);
          sessionStorage.removeItem('user');
          sessionStorage.removeItem('token');
          setUser(null);
          return null;
        }
      }
      return null;
    },
    updateUser: (userData) => {
      setUser(userData);
      sessionStorage.setItem('user', JSON.stringify(userData));
    }
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

