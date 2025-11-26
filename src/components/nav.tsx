import { NavLink } from "react-router-dom";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "../firebaseConfig";

export default function Nav() {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
  };

  const link = "text-blue-600 hover:underline";

  return (
    <nav className="border-b">
      <div className="container mx-auto p-4 flex gap-4 items-center justify-between">
        <div className="flex gap-4">
          <NavLink to="/" className={link}>Home</NavLink>
          <NavLink to="/tournaments" className={link}>Tournaments</NavLink>
        </div>

        <div className="flex gap-4 items-center">
          {!user ? (
            <>
              <NavLink to="/signup" className={link}>Sign Up</NavLink>
              <NavLink to="/login" className={link}>Login</NavLink>
            </>
          ) : (
            <>
              <span className="font-semibold">
                {user.displayName || user.email}
              </span>
              <button onClick={handleLogout} className="text-red-600 hover:underline">Logout</button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
