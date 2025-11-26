import { useMemo, useState } from "react";
import {
  doc,
  serverTimestamp,
  addDoc,
  collection,
  updateDoc,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage, db } from "../firebaseConfig";
import { Tournament, TournamentEvent, Category } from "../models/tournament";
import { uid } from "../utils/stringUtils";


export type UseTournamentEditorArgs = {
  initial?: Partial<Tournament>;
  docId?: string;
  onSaved?: (id: string) => void;
};

export type UseTournamentEditorResult = {
  form: Tournament;
  setField: <K extends keyof Tournament>(key: K, value: Tournament[K]) => void;
  autoTotal: number;
  saving: boolean;
  error: string | null;
  headerPreview: string;
  setHeaderFile: (file: File | null) => void;
  clearHeaderImage: () => void;

  // events
  setEvent: (id: string, patch: Partial<TournamentEvent>) => void;
  addEvent: () => void;
  removeEvent: (id: string) => void;

  // categories
  setCategory: (id: string, patch: Partial<Category>) => void;
  addCategory: () => void;
  removeCategory: (id: string) => void;

  handleSave: () => Promise<void>;
};

function createInitialForm(initial?: Partial<Tournament>): Tournament {
  return {
    title: initial?.title ?? "",
    sanctioningBody: initial?.sanctioningBody ?? "NSCA",
    status: initial?.status ?? "Upcoming",
    dateStart: initial?.dateStart ?? "",
    dateEnd: initial?.dateEnd ?? "",
    totalTargets: initial?.totalTargets,
    registrationEnds: initial?.registrationEnds ?? "",
    refundDeadline: initial?.refundDeadline ?? "",
    questionsEmail: initial?.questionsEmail ?? "",
    clubName: initial?.clubName ?? "",
    city: initial?.city ?? "",
    state: initial?.state ?? "",
    zip: initial?.zip ?? "",
    address1: initial?.address1 ?? "",
    phone: initial?.phone ?? "",
    website: initial?.website ?? "",
    events: initial?.events ?? [],
    headerImageUrl: initial?.headerImageUrl,
    categories: initial?.categories ?? [],
  };
}

export function useTournamentEditor(
  args: UseTournamentEditorArgs
): UseTournamentEditorResult {
  const { initial, docId, onSaved } = args;

  const [form, setForm] = useState<Tournament>(() =>
    createInitialForm(initial)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [headerFile, setHeaderFileState] = useState<File | null>(null);

  const headerPreview = useMemo(() => {
    if (headerFile) return URL.createObjectURL(headerFile);
    return form.headerImageUrl || "";
  }, [headerFile, form.headerImageUrl]);

  const autoTotal = useMemo(
    () => form.events.reduce((s, e) => s + (Number(e.targets) || 0), 0),
    [form.events]
  );

  const setField = <K extends keyof Tournament>(
    key: K,
    value: Tournament[K]
  ) => setForm((f) => ({ ...f, [key]: value }));

  const setHeaderFile = (file: File | null) => setHeaderFileState(file);

  const clearHeaderImage = () => {
    setHeaderFileState(null);
    setField("headerImageUrl", "");
  };

  const setEvent = (id: string, patch: Partial<TournamentEvent>) =>
    setForm((f) => ({
      ...f,
      events: f.events.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));

  const addEvent = () =>
    setForm((f) => ({
      ...f,
      events: [
        ...f.events,
        { id: uid(), name: "New Event", targets: 50, price: 0 },
      ],
    }));

  const removeEvent = (id: string) =>
    setForm((f) => ({
      ...f,
      events: f.events.filter((e) => e.id !== id),
    }));

  const setCategory = (id: string, patch: Partial<Category>) =>
    setForm((f) => ({
      ...f,
      categories: (f.categories ?? []).map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    }));

  const addCategory = () =>
    setForm((f) => ({
      ...f,
      categories: [...(f.categories ?? []), { id: uid(), label: "" }],
    }));

  const removeCategory = (id: string) =>
    setForm((f) => ({
      ...f,
      categories: (f.categories ?? []).filter((c) => c.id !== id),
    }));

  function validate(): string[] {
    const errs: string[] = [];

    if (!form.title.trim()) errs.push("Title is required");
    if (!form.dateStart) errs.push("Start date is required");
    if (!form.dateEnd) errs.push("End date is required");

    if (form.dateStart && form.dateEnd) {
      const start = new Date(form.dateStart);
      const end = new Date(form.dateEnd);
      if (end < start) errs.push("End date must be after start date");
    }

    if (!form.clubName?.trim()) errs.push("Club name is required");
    if (form.events.length === 0) errs.push("Add at least one event");

    form.events.forEach((e, i) => {
      const idx = i + 1;
      if (!e.name.trim()) errs.push(`Event #${idx} name is required`);
      if (e.targets <= 0) errs.push(`Event #${idx} targets must be > 0`);
      if (e.price < 0) errs.push(`Event #${idx} price cannot be negative`);
    });

    const cats = form.categories ?? [];
    const labels = new Set<string>();
    cats.forEach((c, i) => {
      const label = c.label?.trim() ?? "";
      const idx = i + 1;
      if (!label) errs.push(`Category #${idx} label is required`);
      const key = label.toLowerCase();
      if (labels.has(key)) errs.push(`Category "${c.label}" is duplicated`);
      labels.add(key);
    });

    return errs;
  }

  async function uploadHeader(tournamentId: string): Promise<string> {
    if (!headerFile) return form.headerImageUrl || "";
    const path = `tournaments/${tournamentId}/header-${headerFile.name}`;
    const storageRef = ref(storage, path);
    await uploadBytes(storageRef, headerFile);
    return getDownloadURL(storageRef);
  }

  async function handleSave() {
    const errs = validate();
    if (errs.length) {
      setError(errs.join("\n"));
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const now = Date.now();
      const base: Tournament = {
        ...form,
        totalTargets: form.totalTargets ?? autoTotal,
      };

      if (docId) {
        const headerImageUrl = await uploadHeader(docId);

        await updateDoc(doc(db, "tournaments", docId), {
          ...base,
          headerImageUrl,
          updatedAt: serverTimestamp(),
        });

        onSaved?.(docId);
      } else {
        const created = await addDoc(collection(db, "tournaments"), {
          ...base,
          headerImageUrl: "",
          createdAt: now,
          updatedAt: now,
        });

        const headerImageUrl = await uploadHeader(created.id);

        await updateDoc(doc(db, "tournaments", created.id), {
          headerImageUrl,
          updatedAt: serverTimestamp(),
        });

        onSaved?.(created.id);
      }
    } catch (e: any) {
      console.error(e);
      setError(e.message ?? "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  return {
    form,
    setField,
    autoTotal,
    saving,
    error,
    headerPreview,
    setHeaderFile,
    clearHeaderImage,
    setEvent,
    addEvent,
    removeEvent,
    setCategory,
    addCategory,
    removeCategory,
    handleSave,
  };
}
