import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/auth-context";

export default function Signup() {
  const { registerEmail } = useAuth();
  const nav = useNavigate(); const loc = useLocation() as any;
  const [email,setEmail]=useState("");
  const [firstName, setFirstName]=useState(""); 
  const [lastName, setLastName]=useState(""); 
  const [pwd, setPwd]=useState(""); 
  const [pwd2,setPwd2]=useState("");
  const [err, setErr]=useState<string|null>(null); 
  const [busy,setBusy]=useState(false);

  const goBack = () => nav(loc.state?.from?.pathname ?? "/", { replace:true });

  const onSubmit = async (e:React.FormEvent) => {
    e.preventDefault();
     setErr(null);
    if (pwd!==pwd2) { 
      setErr("Passwords do not match"); 
      return; 
    }
    setBusy(true);
    try 
    { 
      await registerEmail(email, pwd, firstName, lastName); 
      goBack(); 
    }
    catch (e:any) 
    { 
      setErr(e?.message ?? "Sign up failed"); 
    }
    finally 
    { 
      setBusy(false); 
    }
  };

  return (
    <div className="max-w-sm mx-auto py-10 space-y-4">
      <h1 className="text-2xl font-semibold">Create account</h1>
      <form onSubmit={onSubmit} className="space-y-3">
        <input className="border p-2 w-full" placeholder="First Name" value={firstName} onChange={e=>setFirstName(e.target.value)} />
        <input className="border p-2 w-full" placeholder="Last Name" value={lastName} onChange={e=>setLastName(e.target.value)} />
        <input className="border p-2 w-full" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value.toLowerCase())} />
        <input className="border p-2 w-full" placeholder="Password" type="password" value={pwd} onChange={e=>setPwd(e.target.value)} />
        <input className="border p-2 w-full" placeholder="Confirm password" type="password" value={pwd2} onChange={e=>setPwd2(e.target.value)} />
        {err && <div className="text-red-600">{err}</div>}
        <button disabled={busy} className="border px-3 py-2 w-full">
          {busy ? "Creating…" : "Sign up"}
        </button>
      </form>
    </div>
  );
}
