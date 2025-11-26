import {
  collection,
  query,
  orderBy,
  onSnapshot,
  type Unsubscribe,
} from "firebase/firestore";
import type { Registration } from "../models/registration";
import { db } from "../firebaseConfig";

export function listenRegistrations(tournamentId: string, onChange: (rows: Registration[]) => void ): Unsubscribe {
  const qy = query(
    collection(db, "tournaments", tournamentId, "registrations"),
    orderBy("createdAt", "desc")
  );

  return onSnapshot(qy, (snap) => {
    const rows = snap.docs.map(
      (d) => ({ id: d.id, ...(d.data() as Omit<Registration, "id">) })
    );
    onChange(rows);
  });
}

export function filterRegistrations(
  rows: Registration[] | undefined,
  qText: string,
  status: string // e.g., "ALL" | "PAID" | "PENDING" ...
): Registration[] {
  const q = qText.trim().toLowerCase();
  return (rows ?? [])
    .filter((r) => status === "ALL" || r.status === status)
    .filter(
      (r) =>
        !q ||
        r.email.toLowerCase().includes(q) ||
        (r.name ?? "").toLowerCase().includes(q)
    );
}


