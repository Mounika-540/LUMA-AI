import { useEffect, useState, type FormEvent } from 'react';
import { Check, LogIn, LogOut, Menu } from 'lucide-react';
import type { ModeId, PageId, User, UserStats } from '../types.ts';
import { MODE_LIST, MODES } from '../lib/modes.ts';
import { updateProfile } from '../lib/api.ts';

interface ProfilePageProps {
  user: User | null;
  stats: UserStats;
  onUserUpdated: (user: User) => void;
  onLogout: () => Promise<void>;
  onNavigate: (page: PageId) => void;
  onOpenMobileMenu: () => void;
}

const AVATAR_THEMES: Array<{ id: string; label: string; gradient: string }> = [
  { id: 'violet-cyan', label: 'Violet Cyan', gradient: 'from-violet-600 via-blue-500 to-cyan-400' },
  { id: 'indigo-blue', label: 'Indigo Blue', gradient: 'from-indigo-600 via-blue-600 to-sky-400' },
  { id: 'cyan-teal', label: 'Cyan Teal', gradient: 'from-cyan-500 via-teal-500 to-emerald-400' },
  { id: 'aurora', label: 'Aurora', gradient: 'from-fuchsia-500 via-violet-500 to-cyan-400' },
];

export function ProfilePage({
  user,
  stats,
  onUserUpdated,
  onLogout,
  onNavigate,
  onOpenMobileMenu,
}: ProfilePageProps) {
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [focusArea, setFocusArea] = useState(user?.focusArea || '');
  const [avatarTheme, setAvatarTheme] = useState(user?.avatarTheme || 'violet-cyan');
  const [preferredMode, setPreferredMode] = useState<ModeId>(user?.preferredMode || 'general');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setBio(user.bio);
      setFocusArea(user.focusArea);
      setAvatarTheme(user.avatarTheme);
      setPreferredMode(user.preferredMode);
    }
  }, [user]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      const res = await updateProfile({ name, bio, focusArea, avatarTheme, preferredMode });
      onUserUpdated(res.user);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2400);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const activeGradient =
    AVATAR_THEMES.find((t) => t.id === avatarTheme)?.gradient || AVATAR_THEMES[0].gradient;
  const favModeInfo = MODES[stats.favoriteMode] || MODES.general;

  return (
    <div className="min-h-screen bg-[#F6F8FC] text-slate-900 dark:bg-[#05070F] dark:text-slate-100">
      <header className="flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 dark:border-white/[0.07] dark:bg-[#070B16] sm:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/[0.06] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Profile
          </h1>
        </div>

        {user && (
          <button
            type="button"
            onClick={() => void onLogout()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/[0.06] whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        )}
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-8 space-y-6">
        {/* Live Conversation Stats */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#090D1A]">
            <div className="text-xs text-slate-500 dark:text-slate-400">Saved Conversations</div>
            <div className="mt-2 font-display text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {stats.totalConversations}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#090D1A]">
            <div className="text-xs text-slate-500 dark:text-slate-400">Messages Exchanged</div>
            <div className="mt-2 font-display text-3xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {stats.totalMessages}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/[0.08] dark:bg-[#090D1A]">
            <div className="text-xs text-slate-500 dark:text-slate-400">Most Used Mode</div>
            <div className={`mt-2 font-display text-2xl font-semibold ${favModeInfo.badgeTextClass}`}>
              {favModeInfo.shortName}
            </div>
          </div>
        </section>

        {!user ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-white/[0.08] dark:bg-[#090D1A]">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 via-blue-500 to-cyan-400 font-display text-xl font-semibold text-white">
              GE
            </div>
            <h2 className="mt-4 font-display text-xl font-semibold text-slate-900 dark:text-white">
              Browsing as Guest Explorer
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Your recent chats are saved locally in this session. Sign in or create an account to keep your profile and move your conversations into your personal account.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 px-6 py-2.5 text-sm font-semibold text-white hover:brightness-110"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign In or Create Account</span>
            </button>
          </section>
        ) : (
          <form
            onSubmit={handleSave}
            className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 dark:border-white/[0.08] dark:bg-[#090D1A] space-y-5"
          >
            <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 pb-5 dark:border-white/[0.06]">
              <div
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-display text-xl font-semibold text-white ${activeGradient}`}
              >
                {(name || user.name).slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                  {user.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Display Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-white/10 dark:bg-[#0D1326] dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="profile-focus" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Primary Focus Area
                </label>
                <input
                  id="profile-focus"
                  type="text"
                  maxLength={80}
                  value={focusArea}
                  onChange={(e) => setFocusArea(e.target.value)}
                  placeholder="Computer Science, Product Design..."
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-white/10 dark:bg-[#0D1326] dark:text-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-bio" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Short Bio
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={280}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share a little about what you are learning or building..."
                className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-white/10 dark:bg-[#0D1326] dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="text-xs font-medium text-slate-700 dark:text-slate-300">Avatar Gradient</div>
                <div className="mt-2 flex items-center gap-2.5">
                  {AVATAR_THEMES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAvatarTheme(item.id)}
                      aria-label={`Select ${item.label} avatar gradient`}
                      className={`h-8 w-8 rounded-full bg-gradient-to-br transition-transform ${item.gradient} ${
                        avatarTheme === item.id
                          ? 'ring-2 ring-offset-2 ring-violet-500 dark:ring-cyan-400 dark:ring-offset-[#090D1A] scale-110'
                          : 'opacity-75 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="profile-mode" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Preferred Mode
                </label>
                <select
                  id="profile-mode"
                  value={preferredMode}
                  onChange={(e) => setPreferredMode(e.target.value as ModeId)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-violet-500 dark:border-white/10 dark:bg-[#0D1326] dark:text-white"
                >
                  {MODE_LIST.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {error && (
              <div role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-cyan-600 dark:text-cyan-400">
                  <Check className="h-3.5 w-3.5" />
                  <span>Saved</span>
                </span>
              )}
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
