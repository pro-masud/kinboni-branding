import React, { useEffect, useState } from 'react';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import type { UserDTO } from '../types/ecommerce.ts';

interface AdminAuthStatus {
  envPasscodeConfigured: boolean;
  adminClaimed: boolean;
  needsFirstRunSetup: boolean;
}

export const AdminAuthGate: React.FC = () => {
  const { setUserSession, signInWithGoogle, navigate, notify } = useStore();
  const [status, setStatus] = useState<AdminAuthStatus | null>(null);
  const [adminName, setAdminName] = useState('KINBONI Administrator');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiRequest<AdminAuthStatus>('/api/admin/auth/status')
      .then(setStatus)
      .catch(() => setError('Unable to reach admin authentication service.'));
  }, []);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Admin password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiRequest<{ user: UserDTO; accessToken: string; refreshToken: string }>(
        '/api/admin/auth/setup',
        {
          method: 'POST',
          body: JSON.stringify({ adminName: adminName.trim(), password }),
        }
      );
      setUserSession(res.user, res.accessToken, res.refreshToken);
      notify('Admin access initialized and signed in.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete setup.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiRequest<{ user: UserDTO; accessToken: string; refreshToken: string }>(
        '/api/admin/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ password }),
        }
      );
      setUserSession(res.user, res.accessToken, res.refreshToken);
      notify('Signed in to KINBONI Admin.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-[#E5DDD0] rounded-2xl p-8 space-y-6 shadow-sm">
        <div className="text-center space-y-2">
          <img
            src="/assets/aistudio/logo_2b84a276.jpg"
            alt="KINBONI Admin"
            className="w-14 h-14 rounded-xl mx-auto object-cover"
          />
          <h1 className="font-serif-display text-2xl font-semibold text-[#2A2118]">
            {status?.needsFirstRunSetup ? 'Initialize KINBONI Admin' : 'KINBONI Admin Portal'}
          </h1>
          <p className="text-xs text-[#635647]">
            {status?.needsFirstRunSetup
              ? 'First-run setup: create a secure administrator password stored hashed in PostgreSQL.'
              : 'Sign in with your administrator password or store owner Google account.'}
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3 bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-xs rounded-lg">
            {error}
          </div>
        )}

        {status?.needsFirstRunSetup ? (
          <form onSubmit={handleSetup} className="space-y-4">
            <div>
              <label htmlFor="admin-setup-name" className="block text-xs font-medium text-[#635647] mb-1">
                Administrator Name
              </label>
              <input
                id="admin-setup-name"
                type="text"
                required
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5DDD0] rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="admin-setup-pass" className="block text-xs font-medium text-[#635647] mb-1">
                Create Admin Password (min 8 characters)
              </label>
              <input
                id="admin-setup-pass"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5DDD0] rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="admin-setup-confirm" className="block text-xs font-medium text-[#635647] mb-1">
                Confirm Admin Password
              </label>
              <input
                id="admin-setup-confirm"
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5DDD0] rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[#1A3623] hover:bg-[#13281A] text-[#FAF7F2] text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{loading ? 'Saving...' : 'Claim Admin Access'}</span>
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-login-pass" className="block text-xs font-medium text-[#635647] mb-1">
                Administrator Password
              </label>
              <input
                id="admin-login-pass"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F2] border border-[#E5DDD0] rounded-lg"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[#1A3623] hover:bg-[#13281A] text-[#FAF7F2] text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              <span>{loading ? 'Verifying...' : 'Sign In to Admin'}</span>
            </button>
          </form>
        )}

        <div className="relative flex items-center justify-center">
          <div className="border-t border-[#E5DDD0] w-full" />
          <span className="bg-white px-3 text-xs text-[#635647] shrink-0">or owner login</span>
          <div className="border-t border-[#E5DDD0] w-full" />
        </div>

        <button
          type="button"
          onClick={() => signInWithGoogle()}
          className="w-full py-2.5 border border-[#E5DDD0] bg-[#FAF7F2] hover:bg-[#F2ECE1] text-sm font-medium text-[#2A2118] rounded-lg"
        >
          Sign in with Google (Store Owner)
        </button>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="w-full text-xs text-[#635647] hover:text-[#2A2118] inline-flex items-center justify-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to KINBONI Storefront</span>
        </button>
      </div>
    </div>
  );
};
