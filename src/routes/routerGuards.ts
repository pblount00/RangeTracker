import { redirect } from "react-router-dom";
import { onAuthStateChanged, getAuth } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebaseConfig";

function waitForAuth() {
  const auth = getAuth();
  return new Promise<import("firebase/auth").User | null>((resolve) => {
    const unsub = onAuthStateChanged(auth, (u) => {
      unsub();
      resolve(u);
    });
  });
}

const BYPASS_PATHS = new Set(["/onboarding", "/login", "/signup", "/forbidden"]);

export async function rootGuardLoader({ request }: { request: Request }) {
  const url = new URL(request.url);
  const path = url.pathname;

  // Allow certain pages without checks to avoid loops
  if (BYPASS_PATHS.has(path)) return null;

  const user = await waitForAuth();
  if (!user) return null; // not logged in → public routes are fine; RequireAuth still protects private ones

  // Check profile completeness
  const snap = await getDoc(doc(db, "users", user.uid));
  const profileComplete = snap.exists() && Boolean(snap.data()?.profileComplete);

  if (!profileComplete) {
    const next = path + url.search;
    throw redirect(`/onboarding?next=${encodeURIComponent(next)}`);
  }
  return null;
}
