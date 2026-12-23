import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { User } from '../types';

// Configure Axios defaults and interceptors globally
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
if (configuredApiUrl) {
  axios.defaults.baseURL = configuredApiUrl.replace(/\/+$/, '');
} else if (typeof window !== 'undefined' && window.location.origin && window.location.origin !== 'null') {
  axios.defaults.baseURL = window.location.origin;
}

axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('sc_token');
  if (token) {
    if (!config.headers) {
      config.headers = {} as any;
    }
    if (typeof config.headers.set === 'function') {
      config.headers.set('Authorization', `Bearer ${token}`);
    } else if (!config.headers.Authorization) {
      (config.headers as any).Authorization = `Bearer ${token}`;
    }
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (emailOrUsername: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (username: string, name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => Promise<{ success: boolean; error?: string }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('sc_token'));
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    const savedToken = localStorage.getItem('sc_token');
    if (!savedToken) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const res = await axios.get('/api/auth/me', {
        headers: { Authorization: `Bearer ${savedToken}` }
      });
      setUser(res.data.user);
    } catch (err) {
      console.error('Failed to fetch authenticated user, clearing state.', err);
      localStorage.removeItem('sc_token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (emailOrUsername: string, password: string) => {
    try {
      const res = await axios.post('/api/auth/login', { emailOrUsername, password });
      const { token: receivedToken, user: receivedUser } = res.data;
      
      localStorage.setItem('sc_token', receivedToken);
      setToken(receivedToken);
      setUser(receivedUser);
      return { success: true };
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Failed to login. Please try again.';
      return { success: false, error: errMsg };
    }
  };

  const register = async (username: string, name: string, email: string, password: string) => {
    try {
      const res = await axios.post('/api/auth/register', { username, name, email, password });
      const { token: receivedToken, user: receivedUser } = res.data;

      localStorage.setItem('sc_token', receivedToken);
      setToken(receivedToken);
      setUser(receivedUser);
      return { success: true };
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Failed to register. Please try again.';
      return { success: false, error: errMsg };
    }
  };

  const logout = () => {
    localStorage.removeItem('sc_token');
    setToken(null);
    setUser(null);
  };

  const updateProfile = async (profileData: Partial<User>) => {
    try {
      const res = await axios.patch('/api/auth/profile', profileData);
      setUser(res.data.user);
      return { success: true };
    } catch (err: any) {
      const errMsg = err.response?.data?.error || 'Failed to update profile.';
      return { success: false, error: errMsg };
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, updateProfile, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
