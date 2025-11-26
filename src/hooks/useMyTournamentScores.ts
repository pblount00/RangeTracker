import { useEffect, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import { User } from "firebase/auth";
import { db } from "../firebaseConfig";
import { EventReg, EventScore, RegDoc, SavedScores } from "../models/scoreTypes";

type UseMyTournamentScoresResult = {
  events: EventReg[];
  scores: SavedScores;
  setScores: React.Dispatch<React.SetStateAction<SavedScores>>;
  loading: boolean;
  error: string | null;
};

export function useMyTournamentScores(
  tournamentId: string | undefined,
  user: User | null | undefined
): UseMyTournamentScoresResult {
  const [events, setEvents] = useState<EventReg[]>([]);
  const [scores, setScores] = useState<SavedScores>({ events: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!tournamentId) return;

    // auth still resolving: let loading remain true
    if (!user) {
      setEvents([]);
      setScores({ events: {} });
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        setLoading(true);
        setError(null);

        // registrations for this user
        const regsCol = collection(
          db,
          "tournaments",
          tournamentId,
          "registrations"
        );
        const regsQ = query(regsCol, where("userId", "==", user.uid));
        const regsSnap = await getDocs(regsQ);

        const collected: EventReg[] = [];
        regsSnap.forEach((d) => {
          const data = d.data() as RegDoc;
          (data.events ?? []).forEach((e: any) =>
            collected.push({
              id: e.eventId,
              name: e.name,
              targets: e.targets ?? 100,
            })
          );
        });

        setEvents(collected);

        // existing scores
        const scoreRef = doc(
          db,
          "tournaments",
          tournamentId,
          "scores",
          user.uid
        );
        const scoreSnap = await getDoc(scoreRef);

        if (scoreSnap.exists()) {
          setScores(scoreSnap.data() as SavedScores);
        } else {
          const now = Date.now();
          const primed: SavedScores = {
            events: collected.reduce<Record<string, EventScore>>(
              (acc, e) => ({
                ...acc,
                [e.id]: { total: 0, updatedAt: now },
              }),
              {}
            ),
          };
          setScores(primed);
        }
      } catch (e: any) {
        setError(e.message ?? String(e));
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, [tournamentId, user]);

  return { events, scores, setScores, loading, error };
}
