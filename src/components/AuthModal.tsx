import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { 
  Lock, 
  Mail, 
  User, 
  Sparkles, 
  LogIn, 
  ArrowRight, 
  Check, 
  AlertCircle, 
  XCircle, 
  Eye, 
  EyeOff, 
  RefreshCw,
  ArrowLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type AuthMode = 
  | 'login' 
  | 'register' 
  | 'forgot' 
  | 'reset' 
  | 'success_forgot' 
  | 'success_reset' 
  | 'expired' 
  | 'invalid' 
  | 'loading_verify';

export const AuthModal: React.FC = () => {
  const { login, register } = useAuth();
  
  // Navigation & verification states
  const [mode, setMode] = useState<AuthMode>(() => {
    const match = window.location.pathname.match(/^\/reset-password\/(.+)$/);
    return match ? 'loading_verify' : 'login';
  });
  
  const [token, setToken] = useState<string | null>(() => {
    const match = window.location.pathname.match(/^\/reset-password\/(.+)$/);
    return match ? match[1] : null;
  });

  // Input states
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // UI state feedback
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [debugLink, setDebugLink] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Trigger floating success toast
  const triggerToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Verify reset token on mount if present in URL
  useEffect(() => {
    if (token && mode === 'loading_verify') {
      axios.get(`/api/auth/reset-password/${token}`)
        .then(() => {
          setMode('reset');
        })
        .catch((err) => {
          console.error('Token verification failed:', err);
          const isExpired = err.response?.data?.expired;
          if (isExpired) {
            setMode('expired');
          } else {
            setMode('invalid');
          }
        });
    }
  }, [token, mode]);

  // Clean URL path and route back to login
  const handleBackToLogin = () => {
    window.history.pushState({}, '', '/');
    setToken(null);
    setError('');
    setUsername('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setDebugLink(null);
    setMode('login');
  };

  // Password strength meter logic
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: '', color: 'bg-slate-200' };
    if (pass.length < 6) return { score: 1, label: 'Too short (min 6)', color: 'bg-rose-500' };
    
    let score = 2;
    const hasMixed = /[a-z]/.test(pass) && /[A-Z]/.test(pass);
    const hasNum = /[0-9]/.test(pass);
    const hasSpecial = /[^a-zA-Z0-9]/.test(pass);
    
    if (hasMixed && hasNum && hasSpecial && pass.length >= 8) {
      score = 4;
    } else if ((hasMixed || hasNum) && pass.length >= 7) {
      score = 3;
    }
    
    if (score === 2) return { score: 2, label: 'Weak', color: 'bg-amber-400' };
    if (score === 3) return { score: 3, label: 'Moderate', color: 'bg-emerald-400' };
    return { score: 4, label: 'Strong', color: 'bg-emerald-600' };
  };

  const strength = getPasswordStrength(password);

  // Form submit handlers
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (mode === 'login') {
        const result = await login(email || username, password);
        if (!result.success) {
          setError(result.error || 'Failed to sign in. Please verify your credentials.');
        } else {
          triggerToast('Welcome back to Social Circle!');
        }
      } else if (mode === 'register') {
        const result = await register(username, name, email, password);
        if (!result.success) {
          setError(result.error || 'Failed to register account.');
        } else {
          triggerToast('Account created successfully! Welcome!');
        }
      } else if (mode === 'forgot') {
        // Forgot Password Request
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
          setError('Please enter a valid email address.');
          setLoading(false);
          return;
        }

        const res = await axios.post('/api/auth/forgot-password', { email });
        if (res.data.debugLink) {
          setDebugLink(res.data.debugLink);
        }
        triggerToast('Reset password link generated!');
        setMode('success_forgot');
      } else if (mode === 'reset') {
        // Reset Password Submit
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          setLoading(false);
          return;
        }

        if (password.length < 6) {
          setError('Password must be at least 6 characters long.');
          setLoading(false);
          return;
        }

        await axios.post(`/api/auth/reset-password/${token}`, {
          password,
          confirmPassword
        });

        triggerToast('Password reset successfully!');
        setMode('success_reset');
      }
    } catch (err: any) {
      console.error('Auth request error:', err);
      setError(err.response?.data?.error || 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 overflow-y-auto">
      
      {/* Dynamic Success Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -40, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-slate-900/95 backdrop-blur-md text-white border border-slate-800 shadow-2xl"
          >
            {toast.type === 'success' ? (
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Check className="h-4 w-4" />
              </div>
            ) : (
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
                <XCircle className="h-4 w-4" />
              </div>
            )}
            <span className="text-xs font-semibold tracking-wide whitespace-nowrap">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-100 flex flex-col my-8"
      >
        {/* Brand Header */}
        <div className="bg-gradient-to-br from-emerald-500 via-emerald-600 to-emerald-700 p-8 text-white text-center relative overflow-hidden shrink-0">
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-white/20 via-transparent to-transparent opacity-70 pointer-events-none" />
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 shadow-lg">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight font-display">Social Circle</h2>
          <p className="mt-1 text-emerald-100 text-sm font-medium">Connect authentically with people you care about</p>
        </div>

        {/* Dynamic State Layout Container */}
        <div className="p-8 flex-1">
          
          {/* 1. LOADING VERIFICATION STATE */}
          {mode === 'loading_verify' && (
            <div className="py-12 flex flex-col items-center justify-center text-center">
              <RefreshCw className="h-10 w-10 text-emerald-500 animate-spin mb-4" />
              <h3 className="text-base font-bold text-slate-800">Verifying secure token</h3>
              <p className="mt-1.5 text-xs text-slate-400 max-w-xs">We're checking your secure reset password link against our servers...</p>
            </div>
          )}

          {/* 2. EXPIRED TOKEN SCREEN */}
          {mode === 'expired' && (
            <div className="text-center py-6">
              <div className="mx-auto h-16 w-16 rounded-full bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-500 mb-4 animate-bounce">
                <AlertCircle className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Password Reset Link Expired</h3>
              <p className="mt-2 text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                For security reasons, password reset links automatically expire after 15 minutes. Please request a new link to update your password.
              </p>
              
              <div className="mt-8 space-y-3">
                <button
                  onClick={() => { setError(''); setMode('forgot'); }}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-md shadow-emerald-600/10 transition cursor-pointer"
                >
                  Request New Reset Link
                </button>
                <button
                  onClick={handleBackToLogin}
                  className="w-full py-3 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 font-semibold text-xs transition cursor-pointer"
                >
                  Back to Log In
                </button>
              </div>
            </div>
          )}

          {/* 3. INVALID TOKEN SCREEN */}
          {mode === 'invalid' && (
            <div className="text-center py-6">
              <div className="mx-auto h-16 w-16 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 mb-4 animate-shake">
                <XCircle className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Invalid Reset Link</h3>
              <p className="mt-2 text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                This password reset link is invalid, malformed, or has already been used to change a password.
              </p>
              
              <div className="mt-8 space-y-3">
                <button
                  onClick={() => { setError(''); setMode('forgot'); }}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-md shadow-emerald-600/10 transition cursor-pointer"
                >
                  Request New Reset Link
                </button>
                <button
                  onClick={handleBackToLogin}
                  className="w-full py-3 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-50 font-semibold text-xs transition cursor-pointer"
                >
                  Back to Log In
                </button>
              </div>
            </div>
          )}

          {/* 4. SUCCESS SENT FORGOT SCREEN */}
          {mode === 'success_forgot' && (
            <div className="text-center py-6">
              <div className="mx-auto h-16 w-16 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-500 mb-4 shadow-inner">
                <Check className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Reset Link Sent!</h3>
              <p className="mt-2 text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                We've sent a secure password reset link to your email <strong className="text-slate-700">{email}</strong>. Please click the button inside the email to choose a new password.
              </p>

              {/* Development debug reset helper card if SMTP is not active */}
              {debugLink && (
                <div className="mt-6 p-4 rounded-2xl bg-amber-50 border border-amber-100 text-left">
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block mb-1">Developer Sandbox Helper</span>
                  <p className="text-[11px] text-amber-700 leading-normal mb-3">
                    SMTP is not configured in this sandbox workspace. You can test the password reset workflow instantly using this link:
                  </p>
                  <a 
                    href={debugLink} 
                    className="flex items-center justify-center gap-1.5 w-full py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-xl text-[11px] font-bold transition shadow-sm"
                  >
                    <span>Instant Password Reset Link</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              <button
                onClick={handleBackToLogin}
                className="w-full mt-8 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs transition cursor-pointer"
              >
                Back to Log In
              </button>
            </div>
          )}

          {/* 5. SUCCESS RESET PASSWORD SCREEN */}
          {mode === 'success_reset' && (
            <div className="text-center py-6">
              <div className="mx-auto h-16 w-16 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-500 mb-4 shadow-inner animate-pulse">
                <Check className="h-8 w-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Password Updated!</h3>
              <p className="mt-2 text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                Your password has been reset successfully. You can now log in using your new credentials to access your Social Circle.
              </p>

              <button
                onClick={handleBackToLogin}
                className="w-full mt-8 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-md shadow-emerald-600/10 transition cursor-pointer"
              >
                Log In Now
              </button>
            </div>
          )}

          {/* 6. MAIN AUTHENTICATION FORMS (LOGIN / REGISTER / FORGOT / RESET) */}
          {['login', 'register', 'forgot', 'reset'].includes(mode) && (
            <>
              {/* Tab Selector (only for login & register) */}
              {(mode === 'login' || mode === 'register') && (
                <div className="flex mb-6 rounded-xl bg-slate-100 p-1">
                  <button
                    onClick={() => { setMode('login'); setError(''); }}
                    className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                      mode === 'login' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Log In
                  </button>
                  <button
                    onClick={() => { setMode('register'); setError(''); }}
                    className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                      mode === 'register' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              )}

              {/* Forgot Title Header */}
              {mode === 'forgot' && (
                <div className="mb-6">
                  <button 
                    onClick={() => { setError(''); setMode('login'); }}
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-700 transition mb-3 cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to Log In</span>
                  </button>
                  <h3 className="text-lg font-bold text-slate-800">Forgot Password?</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-normal">
                    Enter your registered email address and we'll send you a secure email link to reset your account password.
                  </p>
                </div>
              )}

              {/* Reset Title Header */}
              {mode === 'reset' && (
                <div className="mb-6">
                  <h3 className="text-lg font-bold text-slate-800">Set New Password</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-normal">
                    Please secure your account by selecting a strong, complex new password below.
                  </p>
                </div>
              )}

              {/* Error Box */}
              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4 rounded-xl bg-rose-50 border border-rose-100 p-3 text-xs text-rose-600 font-semibold"
                >
                  {error}
                </motion.div>
              )}

              {/* Active form fields */}
              <form onSubmit={handleSubmit} className="space-y-4">
                
                {/* 1. Register Mode: Full Name */}
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                      <input
                        type="text"
                        required
                        placeholder="Jane Doe"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition text-sm bg-slate-50/50"
                      />
                    </div>
                  </div>
                )}

                {/* 2. Register Mode: Username */}
                {mode === 'register' && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Username</label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">@</span>
                      <input
                        type="text"
                        required
                        placeholder="janedoe"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition text-sm bg-slate-50/50"
                      />
                    </div>
                  </div>
                )}

                {/* 3. Email Input (Used for register, forgot, and login optionally) */}
                {mode !== 'reset' && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      {mode === 'login' ? 'Username or Email' : 'Email Address'}
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                      <input
                        type={mode === 'register' || mode === 'forgot' ? "email" : "text"}
                        required
                        placeholder={mode === 'login' ? "jane@example.com or janedoe" : "jane@example.com"}
                        value={mode === 'login' ? (username || email) : email}
                        onChange={(e) => {
                          if (mode === 'login') {
                            setUsername(e.target.value);
                            setEmail(e.target.value);
                          } else {
                            setEmail(e.target.value);
                          }
                        }}
                        className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition text-sm bg-slate-50/50"
                      />
                    </div>
                  </div>
                )}

                {/* 4. Password Input (Used for login, register, reset) */}
                {mode !== 'forgot' && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                      {mode === 'reset' ? 'New Password' : 'Password'}
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                      <input
                        type={showPassword ? "text" : "password"}
                        required
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full pl-11 pr-11 py-2.5 rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition text-sm bg-slate-50/50"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                      </button>
                    </div>

                    {/* Dynamic Password strength indicator for register and reset */}
                    {(mode === 'register' || mode === 'reset') && password.length > 0 && (
                      <div className="mt-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          <span>Password Strength</span>
                          <span className="font-semibold text-slate-600">{strength.label}</span>
                        </div>
                        <div className="flex gap-1 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div className={`h-full ${strength.color} transition-all duration-300`} style={{ width: `${(strength.score / 4) * 100}%` }} />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 5. Confirm Password (Used only for reset) */}
                {mode === 'reset' && (
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Confirm Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-slate-400" />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        placeholder="••••••••"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full pl-11 pr-11 py-2.5 rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 transition text-sm bg-slate-50/50"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        {showConfirmPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                      </button>
                    </div>
                  </div>
                )}

                {/* Forgot password text action in log-in view */}
                {mode === 'login' && (
                  <div className="text-right">
                    <button
                      type="button"
                      onClick={() => { setError(''); setMode('forgot'); }}
                      className="text-xs font-bold text-emerald-600 hover:text-emerald-700 hover:underline cursor-pointer transition"
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {/* Main Action Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-6 flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] transition-all text-white font-semibold shadow-md shadow-emerald-600/10 disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                >
                  {loading ? (
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : (
                    <>
                      <span>
                        {mode === 'login' && 'Log In to Account'}
                        {mode === 'register' && 'Create My Account'}
                        {mode === 'forgot' && 'Send Password Reset Link'}
                        {mode === 'reset' && 'Save New Password'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Guest accounts shortcut list (Only on standard Login tab) */}
              {mode === 'login' && (
                <div className="mt-8 border-t border-slate-100 pt-6 text-center">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-3">Quick Sandbox Guest Login</span>
                  <div className="flex flex-wrap gap-2 justify-center">
                    <button
                      onClick={() => {
                        setUsername('alex_reed');
                        setPassword('password123');
                        setError('');
                      }}
                      className="px-3 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-full border border-emerald-100 cursor-pointer transition"
                    >
                      Guest: @alex_reed
                    </button>
                    <button
                      onClick={() => {
                        setUsername('clara_stone');
                        setPassword('password123');
                        setError('');
                      }}
                      className="px-3 py-1.5 text-xs font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-full border border-emerald-100 cursor-pointer transition"
                    >
                      Guest: @clara_stone
                    </button>
                  </div>
                  <p className="mt-3 text-[10px] text-slate-400 leading-normal">
                    Note: If guest profiles don't exist yet, simply toggle to **Create Account** to quickly provision them instantly!
                  </p>
                </div>
              )}
            </>
          )}

        </div>
      </motion.div>
    </div>
  );
};
