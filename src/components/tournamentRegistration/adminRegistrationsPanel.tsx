import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Stack,
  TextField,
  Button,
  Paper,
  List,
  ListItemText,
  Divider,
  Typography,
  Alert,
  ListItemButton,
  InputAdornment,
  Chip,
  CircularProgress,
  ListItemIcon,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import Check from "@mui/icons-material/Check";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
} from "firebase/firestore";
import { useAuthState } from "react-firebase-hooks/auth";
import { getAuth } from "firebase/auth";
import { db } from "../../firebaseConfig";
import type { EventRow } from "../../models/registration";

type UserMatch = { uid: string; email: string; name?: string };

export default function AdminRegistrationsPanel({
  tournamentId,
}: {
  tournamentId: string;
}) {
  const auth = getAuth();
  const [user] = useAuthState(auth);

  // email search
  const [qEmail, setQEmail] = useState("");
  const [matches, setMatches] = useState<UserMatch[]>([]);
  const [pick, setPick] = useState<UserMatch | null>(null);

  // events loaded from tournament doc
  const [events, setEvents] = useState<EventRow[] | null>(null);
  const [evtErr, setEvtErr] = useState<string | null>(null);

  // selections + submit
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // -------- Load events from tournaments/{tournamentId} --------
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        setEvtErr(null);
        setEvents(null);

        const snap = await getDoc(doc(db, "tournaments", tournamentId));
        if (!snap.exists()) {
          if (cancelled) return;
          setEvtErr("Tournament not found.");
          setEvents([]);
          return;
        }

        const data = snap.data() as { events?: Array<any> };
        const evts: EventRow[] = (data.events || []).map((e: any) => ({
          eventId: String(e.id ?? e.name),
          name: String(e.name ?? "Event"),
          price: Number(e.price ?? 0),
          targets: Number(e.targets ?? 100),
        }));

        if (!cancelled) {
          setEvents(evts);
        }
      } catch (e: any) {
        if (!cancelled) {
          setEvtErr(e.message || "Failed to load events.");
          setEvents([]);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [tournamentId]);

  // -------- Email search (users collection) --------
  useEffect(() => {
    if (!qEmail) {
      setMatches([]);
      return;
    }

    const t = setTimeout(async () => {
      const qLower = qEmail.toLowerCase();

      // try exact match first
      const exactSnap = await getDocs(
        query(
          collection(db, "users"),
          where("email", "==", qLower),
          limit(5)
        )
      );

      let docs = exactSnap.docs;

      // fallback to starts-with
      if (docs.length === 0) {
        const startSnap = await getDocs(
          query(
            collection(db, "users"),
            where("email", ">=", qLower),
            where("email", "<=", qLower + "\uf8ff"),
            limit(5)
          )
        );
        docs = startSnap.docs;
      }

      const mapped: UserMatch[] = docs.map((d) => {
        const data = d.data() as any;
        return {
          uid: d.id,
          email: data.email,
          name: data.displayName,
        };
      });

      setMatches(mapped);
    }, 300);

    return () => clearTimeout(t);
  }, [qEmail]);

  const chosen = useMemo(
    () => (events || []).filter((e) => selectedEventIds.includes(e.eventId)),
    [events, selectedEventIds]
  );

  const total = useMemo(
    () => chosen.reduce((s, e) => s + (Number(e.price) || 0), 0),
    [chosen]
  );

  const toggleEvent = (id: string) =>
    setSelectedEventIds((ids) =>
      ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
    );

  const submit = async () => {
    setErr(null);
    if (!pick?.email) {
      setErr("Choose or enter an email");
      return;
    }
    if (chosen.length === 0) {
      setErr("Pick at least one event");
      return;
    }

    try {
      setSubmitting(true);

      await addDoc(
        collection(db, "tournaments", tournamentId, "registrations"),
        {
          userId: pick.uid || null,
          email: pick.email,
          emailLower: pick.email.toLowerCase(),
          name: pick.name || "",
          events: chosen.map((e) => ({
            eventId: e.eventId,
            name: e.name,
            targets: e.targets,
            price: e.price,
          })),
          total,
          status: "pending",
          createdAt: Date.now(),
          createdBy: user?.uid || "admin",
        }
      );

      // reset
      setQEmail("");
      setMatches([]);
      setPick(null);
      setSelectedEventIds([]);
    } catch (e: any) {
      setErr(e.message || "Failed to add registration");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Paper variant="outlined" sx={{ p: 2, minWidth: 320 }}>
      <Typography variant="h6" sx={{ mb: 1 }}>
        Add Registration (Admin)
      </Typography>
      {err && (
        <Alert severity="error" sx={{ mb: 1 }}>
          {err}
        </Alert>
      )}
      {evtErr && (
        <Alert severity="warning" sx={{ mb: 1 }}>
          {evtErr}
        </Alert>
      )}

      <Stack spacing={2}>
        {/* Search user by email */}
        <TextField
          label="Search by email"
          value={qEmail}
          onChange={(e) => {
            const val = e.target.value;
            setQEmail(val);
            setPick((p) =>
              p ? { ...p, email: val } : val ? { uid: "", email: val } : null
            );
          }}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
          helperText="Exact match preferred; falls back to starts-with."
        />

        {matches.length > 0 && (
          <Paper
            variant="outlined"
            sx={{ maxHeight: 200, overflow: "auto" }}
          >
            <List dense>
              {matches.map((m) => (
                <ListItemButton
                  key={m.uid}
                  selected={pick?.uid === m.uid}
                  onClick={() =>
                    setPick({ uid: m.uid, email: m.email, name: m.name })
                  }
                >
                  <ListItemIcon>
                    {pick?.uid === m.uid && <Check />}
                  </ListItemIcon>
                  <ListItemText primary={m.email} secondary={m.name} />
                </ListItemButton>
              ))}
            </List>
          </Paper>
        )}

        <Divider />

        {/* Events loaded from tournament */}
        <Typography variant="subtitle2">Events</Typography>

        {events === null ? (
          <Box sx={{ py: 2, textAlign: "center" }}>
            <CircularProgress size={20} />
            <Typography variant="body2" sx={{ mt: 1 }}>
              Loading events…
            </Typography>
          </Box>
        ) : events.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No events found on this tournament.
          </Typography>
        ) : (
          <>
            <Stack direction="row" flexWrap="wrap" gap={1}>
              {events.map((e) => {
                const on = selectedEventIds.includes(e.eventId);
                return (
                  <Button
                    key={e.eventId}
                    size="small"
                    variant={on ? "contained" : "outlined"}
                    onClick={() => toggleEvent(e.eventId)}
                  >
                    {e.name} (${Number(e.price).toFixed(2)})
                  </Button>
                );
              })}
            </Stack>
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Chip label={`Selected: ${chosen.length}`} />
              <Chip label={`Total: $${total.toFixed(2)}`} />
            </Stack>
          </>
        )}

        <Box>
          <Button
            variant="contained"
            onClick={submit}
            disabled={submitting || !events || events.length === 0}
          >
            {submitting ? "Adding…" : "Add Registration"}
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
}
