export type EventReg = {
  id: string;
  name: string;
  targets: number;
};

export type EventScore = {
  total?: number;
  updatedAt: number;
  imageUrl?: string;
};

export type SavedScores = {
  events: Record<string, EventScore>;
};

export type RegDoc = {
  userId: string;
  events?: { eventId: string; name: string; targets?: number }[];
};

export type ScoreImageMap = Record<string, File | null>;

export type PerEventTotals = Record<string, number>;
