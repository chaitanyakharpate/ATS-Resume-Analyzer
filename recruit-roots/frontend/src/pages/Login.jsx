import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/app/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-dark bg-grid-pattern bg-grid px-4">
      <div className="card-glass w-full max-w-md p-8 animate-slide-up">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <h1 className="font-display text-2xl font-bold text-center">Welcome back</h1>
        <p className="mt-2 text-center text-brand-muted text-sm">Sign in to your career dashboard</p>
        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          {error && (
            <div className="rounded-sm border border-red-500/50 bg-red-500/10 px-4 py-2 text-sm text-red-400">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm text-brand-muted">Email</label>
            <input
              type="email"
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-brand-muted">Password</label>
            <input
              type="password"
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-gold w-full">
            {loading ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-brand-muted">
          No account?{' '}
          <Link to="/register" className="text-brand-gold hover:underline">
            Create one
          </Link>
        </p>
        <Link to="/" className="mt-4 block text-center text-xs text-brand-muted hover:text-white">
          ← Back to home
        </Link>
      </div>
    </div>
  );
}
