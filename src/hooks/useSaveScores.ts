import { useCallback, useState } from "react";
import { User } from "firebase/auth";
import { getFunctions, httpsCallable } from "firebase/functions";
import { uploadScorecardImage } from "../services/could-storage.service";
import { RANDOM_ID } from "../utils/stringUtils";
import { EventReg, SavedScores, ScoreImageMap, PerEventTotals } from "../models/scoreTypes";

type UseSaveScoresArgs = {
  tournamentId: string | undefined;
  user: User | null | undefined;
  events: EventReg[];
  scores: SavedScores;
  images: ScoreImageMap;
};

type UseSaveScoresResult = {
  save: () => Promise<void>;
  saving: boolean;
  ok: string | null;
  error: string | null;
};

export function useSaveScores({
  tournamentId,
  user,
  events,
  scores,
  images,
}: UseSaveScoresArgs): UseSaveScoresResult {
  const [saving, setSaving] = useState(false);
  const [ok, setOk] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const save = useCallback(async () => {
    if (!user || !tournamentId) return;

    const overMax = (ev: EventReg) => {
      const s = scores.events[ev.id];
      if (!s) return false;
      return (s.total ?? 0) > ev.targets;
    };

    try {
      setSaving(true);
      setOk(null);
      setError(null);

      // validate caps
      for (const ev of events) {
        if (overMax(ev)) {
          throw new Error(`${ev.name}: total exceeds ${ev.targets}.`);
        }
      }

      // upload images
      const uploadedUrlsEntries = await Promise.all(
        events.map(async (ev) => {
          const file = images[ev.id];
          if (!file) return [ev.id, null] as const;

          const url = await uploadScorecardImage(file, {
            tid: tournamentId,
            eventId: ev.id,
            userUid: user.uid,
          });
          return [ev.id, url] as const;
        })
      );

      const uploadedUrls: Record<string, string> = Object.fromEntries(
        uploadedUrlsEntries.filter(
          ([, url]) => !!url
        ) as Array<[string, string]>
      );

      // build payload
      const now = Date.now();
      const payload: SavedScores = {
        events: events.reduce((acc, ev) => {
          const existing = scores.events[ev.id] ?? {};
          const total = existing.total ?? 0;

          acc[ev.id] = {
            ...existing,
            total,
            imageUrl: uploadedUrls[ev.id] ?? existing.imageUrl ?? undefined,
            updatedAt: now,
          };

          return acc;
        }, {} as SavedScores["events"]),
      };

      const perEventTotals: PerEventTotals = {};
      let overall = 0;
      for (const ev of events) {
        const t = payload.events[ev.id]?.total ?? 0;
        perEventTotals[ev.id] = t;
        overall += t;
      }
      perEventTotals.overall = overall;

      const functions = getFunctions(undefined, "us-central1");
      const callSave = httpsCallable(functions, "saveScores");
      const writeId = RANDOM_ID();

      await callSave({
        tid: tournamentId,
        payload,
        perEventTotals,
        writeId,
      });

      setOk("Saved!");
      setTimeout(() => setOk(null), 1800);
    } catch (e: any) {
      setError(e.message ?? String(e));
    } finally {
      setSaving(false);
    }
  }, [tournamentId, user, events, scores, images]);

  return { save, saving, ok, error };
}
