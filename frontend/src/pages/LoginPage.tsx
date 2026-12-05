import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!loading && user) return <Navigate to="/" replace />;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true); setError('');
    try { await login(username, password, remember); navigate('/'); }
    catch (error: any) { setError(error.response?.data?.error || 'Unable to sign in.'); }
    finally { setBusy(false); }
  }
  return (
    <main className="min-h-screen grid lg:grid-cols-[1.2fr_420px] bg-[radial-gradient(circle_at_20%_20%,#7f1725_0,transparent_35%),#08090b]">
      <section className="hidden lg:flex flex-col justify-end p-14 pb-24">
        <div className="text-[#d51f36] text-3xl font-black">CINENOVA</div>
        <h1 className="text-6xl max-w-xl font-black leading-none mt-8">Cinema, without limits.</h1>
        <p className="text-white/60 mt-5 max-w-lg">Premium stories. Cinematic previews. One private destination.</p>
      </section>
      <section className="bg-black/55 backdrop-blur-xl flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm">
          <h2 className="text-3xl font-bold mb-8">Sign in</h2>
          {error && <div role="alert" className="mb-4 rounded-md border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}
          <label className="block text-sm text-white/70">Username
            <input value={username} onChange={(event) => setUsername(event.target.value)} required autoComplete="username"
              placeholder="Enter your username" className="mt-2 mb-5 h-12 w-full rounded-md border border-white/15 bg-white/5 px-4 outline-none focus:border-[#d51f36]" />
          </label>
          <label className="block text-sm text-white/70">Password
            <div className="mt-2 mb-5 flex h-12 rounded-md border border-white/15 bg-white/5 focus-within:border-[#d51f36]">
              <input value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" type={visible ? 'text' : 'password'}
                className="min-w-0 flex-1 bg-transparent px-4 outline-none" />
              <button type="button" onClick={() => setVisible(!visible)} className="px-4 text-xs text-white/60">{visible ? 'Hide' : 'Show'}</button>
            </div>
          </label>
          <label className="flex items-center gap-2 text-sm text-white/70 mb-6">
            <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /> Remember this device
          </label>
          <button disabled={busy} className="h-12 w-full rounded-md bg-[#c91d33] font-bold hover:bg-[#e3263d] disabled:opacity-60">{busy ? 'Signing in...' : 'Sign in'}</button>
        </form>
      </section>
    </main>
  );
}
