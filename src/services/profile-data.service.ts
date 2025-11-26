
import { doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import type { User } from "firebase/auth";
import { db } from "../firebaseConfig";
import { makePrefixes } from "../utils/stringUtils";

export async function ensureProfile(user: User) {
  const ref = doc(db, "users", user.uid);
  const snap = await getDoc(ref);

  // Try to derive first/last from displayName for OAuth users
  const displayName = user.displayName ?? "";
  const parts = displayName.trim().split(/\s+/).filter(Boolean);
  const firstGuess = parts[0] ?? "";
  const lastGuess = parts.length > 1 ? parts.slice(1).join(" ") : "";

  if (!snap.exists()) {
    const firstLower = firstGuess.toLowerCase();
    const lastLower = lastGuess.toLowerCase();

    await setDoc(ref, {
      displayName: displayName || null,
      firstName: firstGuess || null,
      lastName: lastGuess || null,
      firstLower: firstLower || null,
      lastLower: lastLower || null,
      firstPrefixes: makePrefixes(firstLower),
      lastPrefixes: makePrefixes(lastLower),
      createdAt: Date.now(),
      profileComplete: Boolean(firstGuess && lastGuess),
      iscn: null,
      firearms: []
    });
    return;
  }

  // If the doc exists but is missing normalized fields, backfill once (non-destructive)
  const data = snap.data() as any;
  const first = data.firstName ?? firstGuess ?? "";
  const last = data.lastName ?? lastGuess ?? "";
  const needsBackfill = data.firstLower == null || data.lastLower == null || data.firstPrefixes == null || data.lastPrefixes == null;

  if (needsBackfill) {
    const firstLower = (first || "").toLowerCase();
    const lastLower = (last || "").toLowerCase();
    await updateDoc(ref, {
      firstName: data.firstName ?? (first || null),
      lastName: data.lastName ?? (last || null),
      firstLower: firstLower || null,
      lastLower: lastLower || null,
      firstPrefixes: makePrefixes(firstLower),
      lastPrefixes: makePrefixes(lastLower)
    });
  }
}