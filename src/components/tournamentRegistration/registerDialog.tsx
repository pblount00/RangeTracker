import { useEffect, useState } from "react";
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, FormGroup, FormControlLabel, Checkbox,
  Stack, Typography, Alert
} from '@mui/material';
import { addDoc, collection, doc, getDoc, serverTimestamp } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { db } from '../../firebaseConfig';
import { useAuthState } from 'react-firebase-hooks/auth'; 
import { EventRow } from "../../models/registration";

type Props = {
  open: boolean;
  onClose: () => void;
  tournamentId: string;
  events: EventRow[];
  onRegistered?: () => void;
};

export default function RegisterDialog({ open, onClose, tournamentId, events, onRegistered }: Props) {
  const auth = getAuth();
  const [user] = useAuthState(auth);
  const [email, setEmail] = useState(user?.email || '');
  const [name, setName] = useState(user?.displayName || '');
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const selected = events.filter(e => picked[e.eventId]);
  const total = selected.reduce((s, e) => s + (Number(e.price) || 0), 0);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!open || !user?.uid) return;
      const snap = await getDoc(doc(db, "users", user.uid));
      if (active && snap.exists()) {
        const u = snap.data() as { displayName?: string; email?: string };
        if (u.displayName) setName(u.displayName);
        if (u.email && !email) setEmail(u.email); // optional
      }
    })();
    return () => { active = false; };
  }, [open, user?.uid]);

  function toggle(id: string) {
    setPicked((p) => ({ ...p, [id]: !p[id] }));
  }

  async function submit() {
    setErr(null);
    if (!email) { setErr('Email is required'); return; }
    if (selected.length === 0) { setErr('Pick at least one event'); return; }

    setSaving(true);
    try {
      await addDoc(collection(db, 'tournaments', tournamentId, 'registrations'), {
        userId: user?.uid || null,
        email,
        emailLower: email.toLowerCase(),
        name,
        events: selected.map(e => ({ eventId: e.eventId, name: e.name, price: e.price, targets: e.targets })),
        total,
        status: 'pending',
        createdAt: Date.now(),
        createdBy: user?.uid || 'anon',
        createdAtServer: serverTimestamp(),
      });
      onRegistered?.()
      onClose();
    } catch (e: any) {
      setErr(e.message || 'Failed to register');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Register for Tournament</DialogTitle>
      <DialogContent dividers>
        {err && <Alert severity="error" sx={{ mb: 2 }}>{err}</Alert>}
        <Stack spacing={2}>
          <TextField label="Email" value={email} onChange={(e)=>setEmail(e.target.value)} required />
          <TextField label="Name" value={name} onChange={(e)=>setName(e.target.value)} />

          <Typography variant="subtitle2">Select Events</Typography>
          <FormGroup>
            {events.map(e => (
              <FormControlLabel
                key={e.eventId}
                control={<Checkbox checked={!!picked[e.eventId]} onChange={()=>toggle(e.eventId)} />}
                label={`${e.name}  —  $${Number(e.price).toFixed(2)}`}
              />
            ))}
          </FormGroup>

          <Typography>Total: <b>${total.toFixed(2)}</b></Typography>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={submit} disabled={saving}>Register</Button>
      </DialogActions>
    </Dialog>
  );
}
