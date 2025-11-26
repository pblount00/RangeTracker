import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/auth-context";
import { useState } from "react";

export default function Login() {
  const { loginEmail, loginGoogle } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as any;
  const [email, setEmail] = useState("");
  const [pwd, setPwd] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const goBack = () => {
    const dest = loc.state?.from?.pathname ?? "/";
    nav(dest, { replace: true });
  };

  const onEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null); setBusy(true);
    try {
      await loginEmail(email, pwd);
      goBack();
    } catch (e: any) {
      setErr(e?.message ?? "Sign-in failed");
    } finally {
      setBusy(false);
    }
  };

  const onGoogleLogin = async () => {
    setErr(null); setBusy(true);
    try {
      await loginGoogle();
      goBack();
    } catch (e: any) {
      setErr(e?.message ?? "Google sign-in failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto py-10 space-y-4">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <form onSubmit={onEmailLogin} className="space-y-3">
        <input className="border p-2 w-full" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value.toLowerCase())} />
        <input className="border p-2 w-full" placeholder="Password" type="password" value={pwd} onChange={e=>setPwd(e.target.value)} />
        {err && <div className="text-red-600">{err}</div>}
        <button disabled={busy} className="border px-3 py-2 w-full">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <button onClick={onGoogleLogin} disabled={busy} className="border px-3 py-2 w-full">
        Continue with Google
      </button>
    </div>
  );
}
