import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import type { PageId, ThemeMode, User } from '../types.ts';
import { loginUser, registerUser } from '../lib/api.ts';
import { LumiAvatar3D } from '../components/LumiAvatar3D.tsx';
import { LumiLogo } from '../components/LumiLogo.tsx';

interface AuthPageProps {
  theme: ThemeMode;
  onAuthenticated: (token: string, user: User) => void;
  onNavigate: (page: PageId) => void;
}

export function AuthPage({ theme, onAuthenticated, onNavigate }: AuthPageProps) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (tab === 'register') {
        const res = await registerUser({ name, email, password });
        onAuthenticated(res.token, res.user);
      } else {
        const res = await loginUser({ email, password });
        onAuthenticated(res.token, res.user);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-slate-900 dark:bg-[#05070F] dark:text-slate-100">
      <header className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-white whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Welcome</span>
        </button>
        <LumiLogo size="sm" />
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-6 py-8 lg:grid-cols-12 lg:py-12">
        {/* Left: 3D Companion */}
        <div className="hidden lg:flex lg:col-span-6 flex-col items-center">
          <LumiAvatar3D
            state={loading ? 'thinking' : 'idle'}
            mode={tab === 'register' ? 'creative' : 'general'}
            theme={theme}
            size="auth"
          />
          <div className="mt-4 max-w-md text-center">
            <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
              Your conversations, always waiting for you
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Create an account to save your chats, customize your profile, and move seamlessly between modes.
            </p>
          </div>
        </div>

        {/* Right: Auth Card */}
        <div className="lg:col-span-6 mx-auto w-full max-w-md">
          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm dark:border-white/[0.09] dark:bg-[#090D1A]">
            <div className="mb-6">
              <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
                {tab === 'login' ? 'Welcome back' : 'Create your LUMI account'}
              </h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                {tab === 'login'
                  ? 'Sign in to access your saved conversations and profile.'
                  : 'Get started in seconds — any guest chats will transfer automatically.'}
              </p>
            </div>

            {/* Segmented Tab Switch */}
            <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/[0.05]">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setError(null);
                }}
                className={`rounded-lg py-2 text-sm font-medium transition-colors ${
                  tab === 'login'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#131A2F] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setError(null);
                }}
                className={`rounded-lg py-2 text-sm font-medium transition-colors ${
                  tab === 'register'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#131A2F] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Register
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {tab === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-violet-500 dark:border-white/10 dark:bg-[#0D1326] dark:text-white dark:focus:border-cyan-400"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-violet-500 dark:border-white/10 dark:bg-[#0D1326] dark:text-white dark:focus:border-cyan-400"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 pr-10 text-sm text-slate-900 outline-none transition-colors focus:border-violet-500 dark:border-white/10 dark:bg-[#0D1326] dark:text-white dark:focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-600 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:brightness-110 disabled:opacity-60"
              >
                <span>{loading ? 'Please wait...' : tab === 'login' ? 'Sign In' : 'Create Account'}</span>
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-200 pt-5 text-center dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="text-xs font-medium text-slate-600 transition-colors hover:text-violet-600 dark:text-slate-400 dark:hover:text-cyan-400"
              >
                Continue as Guest Explorer without signing in
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
