import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { useState, useEffect } from "react";
import { auth, db } from "../../firebaseConfig";
import { makePrefixes } from "../../utils/stringUtils";

type Firearm = { id: string; make: string; model: string; caliber?: string };

export default function Onboarding() {
  const [loading, setLoading] = useState(true);
  const [uid, setUid] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [iscn, setIscn] = useState("");
  const [gender, setGender] = useState<"male"|"female"|"">("");
  const [firearms, setFirearms] = useState<Firearm[]>([{ id: crypto.randomUUID(), make: "", model: "", caliber: "" }]);

  const canSave = firstName.trim().length > 0 && lastName.trim().length > 0 && gender !== "";

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) { 
        setUid(null);
        setLoading(false);
        return; 
      }
      
      setUid(user.uid);
      setEmail(user.email ?? "");
      const ref = doc(db, "users", user.uid);
      const snap = await getDoc(ref);

      let first = "";
      let last = "";

      if (snap.exists()) {
        const data = snap.data() as any;
        first = data.firstName ?? "";
        last = data.lastName ?? "";
        // Preload gender if present
        if (data.gender) setGender(data.gender);
      }

      if (!first || !last) {
        const display = (user.displayName ?? "").trim();
        if (display) {
          const parts = display.split(/\s+/);
          first = parts[0] ?? "";
          last = parts.length > 1 ? parts.slice(1).join(" ") : "";
        } else if (user.email) {
          const local = user.email.split("@")[0].replace(/[._-]+/g, " ");
          const tokens = local.split(/\s+/).filter(Boolean);
          first = tokens[0] ? tokens[0][0].toUpperCase() + tokens[0].slice(1) : "";
          last = tokens[1] ? tokens.slice(1).join(" ") : "";
        }
      }

      setFirstName(first);
      setLastName(last);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  if (loading) return <div>Loading…</div>;
  if (!uid) return <div>Please sign in to continue.</div>;

  const updateField = (id: string, key: keyof Firearm, value: string) => {
    setFirearms(prev => prev.map(f => f.id === id ? { ...f, [key]: value } : f));
  };
  const addFirearm = () => setFirearms(prev => [...prev, { id: crypto.randomUUID(), make: "", model: "", caliber: "" }]);
  const removeFirearm = (id: string) => setFirearms(prev => prev.filter(f => f.id !== id));

  async function submit() {
    if (!canSave) return;
    const profileRef = doc(db, "users", uid!);

    const displayName = [firstName, lastName].filter(Boolean).join(" ");
    const firstLower = (firstName || "").toLowerCase();
    const lastLower = (lastName || "").toLowerCase();

    await setDoc(profileRef,
      {
        email: email.toLocaleLowerCase(),
        displayName: displayName || null,
        firstName: firstName || null,
        lastName: lastName || null,
        firstLower: firstLower || null,
        lastLower: lastLower || null,
        firstPrefixes: makePrefixes(firstLower),
        lastPrefixes: makePrefixes(lastLower),
        iscn: iscn || null,
        gender,
        firearms: firearms.filter(f => f.make || f.model || f.caliber),
        profileComplete: Boolean(firstName && lastName && gender)
      },
      { merge: true }
    );

    window.location.href = "/";
  }

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-semibold">Complete your profile</h1>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block mb-2">First name</label>
          <input required className="border p-2 w-full" value={firstName} onChange={e => setFirstName(e.target.value)} />
        </div>
        <div>
          <label className="block mb-2">Last name</label>
          <input required className="border p-2 w-full" value={lastName} onChange={e => setLastName(e.target.value)} />
        </div>
      </div>

      <fieldset className="mt-2">
        <legend className="block mb-2 font-medium">Gender Category</legend>
        <div className="flex flex-wrap gap-4">
          <label className="inline-flex items-center gap-2">
            <input
              type="radio"
              name="gender"
              value="male"
              checked={gender === "male"}
              onChange={() => setGender("male")}
              required
            />
            <span>Male</span>
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="radio"
              name="gender"
              value="female"
              checked={gender === "female"}
              onChange={() => setGender("female")}
            />
            <span>Female</span>
          </label>
        </div>
      </fieldset>

      <div>
        <label className="block mb-2">ISCN / Registry ID</label>
        <input className="border p-2 w-full" value={iscn} onChange={e => setIscn(e.target.value)} placeholder="e.g., 123456789" />
      </div>

      <h2 className="text-xl font-semibold">Firearms (optional)</h2>
      {firearms.map(f => (
        <div key={f.id} className="border rounded p-3 mb-3">
          <div className="grid grid-cols-3 gap-3">
            <input className="border p-2" placeholder="Make" value={f.make} onChange={e => updateField(f.id, "make", e.target.value)} />
            <input className="border p-2" placeholder="Model" value={f.model} onChange={e => updateField(f.id, "model", e.target.value)} />
            <input className="border p-2" placeholder="Caliber (optional)" value={f.caliber ?? ""} onChange={e => updateField(f.id, "caliber", e.target.value)} />
          </div>
          <button className="mt-2 text-sm underline" onClick={() => removeFirearm(f.id)}>Remove</button>
        </div>
      ))}
      <button className="underline" onClick={addFirearm}>+ Add firearm</button>

      <div>
        <button
          className="mt-4 bg-black text-white px-4 py-2 rounded disabled:bg-gray-400 disabled:cursor-not-allowed"
          disabled={!canSave}
          onClick={submit}
        >
          Save & Continue
        </button>
      </div>
    </div>
  );
}
