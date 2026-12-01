import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { LockKeyhole, ArrowRight } from "lucide-react";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();

    setError("");
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
    }

    setLoading(false);
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-5 text-gallery">
      <div className="ambient-orb left-[-120px] top-[10%] bg-heritage" />
      <div className="ambient-orb bottom-[-120px] right-[5%] bg-sky" />

      <div className="glass-panel relative z-10 w-full max-w-md rounded-2xl p-7 sm:p-9">
        <div className="mb-9">
          <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-heritage/10 text-heritage">
            <LockKeyhole size={23} />
          </div>

          <p className="type-caption mb-3 font-bold uppercase tracking-[0.18em] text-sky">
            EF Hult Prize · KhEC
          </p>

          <h1 className="type-page">Welcome back.</h1>

          <p className="type-body mt-3 text-muted">
            Sign in to access the Organizing Committee workspace.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-muted">
              Email address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              autoComplete="username"
              required
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gallery outline-none transition placeholder:text-muted/50 focus:border-heritage/60"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-muted">
              Password
            </label>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-gallery outline-none transition placeholder:text-muted/50 focus:border-heritage/60"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-red-400/20 bg-red-400/10 px-3 py-2 text-sm text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="glass-button w-full justify-center disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign in"}
            {!loading && <ArrowRight size={17} />}
          </button>
        </form>

        <p className="mt-8 border-t border-white/10 pt-5 text-center text-xs text-muted">
          OC Attendance Manager · 2026/27
        </p>
      </div>
    </main>
  );
}

export default Login;
