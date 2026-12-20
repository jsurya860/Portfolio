import { useState } from 'react';
import { Lock, Mail, Loader, X, Sun, Moon } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useTheme } from '../contexts/ThemeContext';

interface AdminLoginProps {
  onLoginSuccess: () => void;
  onBack: () => void;
}

export default function AdminLogin({ onLoginSuccess, onBack }: AdminLoginProps) {
  const { isDark, toggle } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isReset, setIsReset] = useState(false);
  const [resetMessage, setResetMessage] = useState('');

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResetMessage('');
    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });

      if (error) {
        setError(error.message);
      } else {
        setResetMessage('Check your email for the password reset link');
      }
    } catch {
      setError('An unexpected error occurred');
    }

    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) {
        setError(signInError.message);
      } else {
        onLoginSuccess();
      }
    } catch {
      setError('An unexpected error occurred');
    }

    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] dark:bg-[var(--bg-primary)] flex items-center justify-center px-6 relative">
      {/* Back button */}
      <button
        onClick={onBack}
        className="fixed top-6 right-6 p-2 bg-[rgb(var(--bg-rgb)_/_0.5)] dark:bg-[rgb(var(--bg-rgb)_/_0.5)] hover:bg-[var(--bg-tertiary)] dark:hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)] dark:text-[var(--text-secondary)] hover:text-[var(--text-primary)] dark:hover:text-[var(--text-primary)] rounded-full transition-all duration-300 hover:rotate-90 z-50 backdrop-blur-sm border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)]"
        aria-label="Back to Home"
      >
        <X className="w-6 h-6" />
      </button>

      {/* Theme toggle */}
      <button
        onClick={toggle}
        className="fixed top-6 left-6 p-2 bg-[rgb(var(--bg-rgb)_/_0.5)] dark:bg-[rgb(var(--bg-rgb)_/_0.5)] hover:bg-[var(--bg-tertiary)] dark:hover:bg-[var(--bg-secondary)] text-[var(--text-secondary)] dark:text-[var(--text-secondary)] hover:text-[var(--accent-hover)] dark:hover:text-brand rounded-full transition-all z-50 backdrop-blur-sm border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)]"
        title={isDark ? 'Switch to Day Mode' : 'Switch to Night Mode'}
      >
        {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      <div className="w-full max-w-md">
        <div className="bg-[var(--bg-tertiary)] dark:bg-[var(--bg-secondary)] border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)] rounded-lg p-8">
          <div className="flex justify-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-brand to-brand2 rounded-lg flex items-center justify-center">
              <Lock className="w-8 h-8 text-white" />
            </div>
          </div>

          <h1 className="text-3xl font-bold text-center mb-2 text-[var(--text-primary)] dark:text-[var(--text-primary)]">
            {isReset ? 'Reset Password' : 'Admin Access'}
          </h1>
          <p className="text-center text-[var(--text-secondary)] dark:text-[var(--text-secondary)] mb-8">
            {isReset
              ? 'Enter your email to receive a reset link'
              : 'Sign in to manage content'
            }
          </p>

          {(error || resetMessage) && (
            <div className={`mb-6 p-4 rounded-lg text-sm ${error
              ? 'bg-red-900/30 border border-red-500 text-red-200'
              : 'bg-[var(--accent-soft)] border border-brand text-[var(--text-primary)]'
              }`}>
              {error || resetMessage}
            </div>
          )}

          <form onSubmit={isReset ? handleResetPassword : handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text-secondary)] dark:text-[var(--text-primary)] mb-2">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 w-5 h-5 text-[var(--text-secondary)] dark:text-[var(--text-tertiary)]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full pl-10 pr-4 py-2 bg-[var(--bg-primary)] dark:bg-[var(--bg-primary)] border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)] rounded-lg text-[var(--text-primary)] dark:text-[var(--text-primary)] focus:outline-none focus:border-brand"
                  placeholder="your@email.com"
                />
              </div>
            </div>

            {!isReset && (
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] dark:text-[var(--text-primary)] mb-2">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 w-5 h-5 text-[var(--text-secondary)] dark:text-[var(--text-tertiary)]" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2 bg-[var(--bg-primary)] dark:bg-[var(--bg-primary)] border border-[var(--border-color)] dark:border-[rgba(255,255,255,0.1)] rounded-lg text-[var(--text-primary)] dark:text-[var(--text-primary)] focus:outline-none focus:border-brand"
                    placeholder="*******"
                  />
                </div>
                <div className="flex justify-end mt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsReset(true);
                      setError('');
                      setResetMessage('');
                    }}
                    className="text-xs text-brand hover:text-[var(--text-primary)] transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 bg-gradient-to-r from-brand to-brand2 hover:from-brand hover:to-brand2 rounded-lg font-semibold text-white transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  {isReset ? 'Sending Link...' : 'Signing in...'}
                </>
              ) : (
                isReset ? 'Send Reset Link' : 'Sign In'
              )}
            </button>
          </form>

          {isReset && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => {
                  setIsReset(false);
                  setError('');
                  setResetMessage('');
                }}
                className="text-[var(--text-tertiary)] dark:text-[var(--text-secondary)] hover:text-[var(--text-primary)] dark:hover:text-[var(--text-primary)] text-sm"
              >
                Back to Login
              </button>
            </div>
          )}
        </div>

        <div className="mt-8 text-center text-[var(--text-secondary)] dark:text-[var(--text-tertiary)] text-sm">
          <p>This area is for authorized users only.</p>
          <p>Account creation is not available from this panel.</p>
        </div>
      </div>
    </div>
  );
}
