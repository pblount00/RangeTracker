export interface ScorecardExtraction {
  stations: StationEntry[];
  grand_total: number | null;
  validations?: string[];
}

export interface StationEntry {
  station: number;
  shots?: StationShot[];
  total: number | null;
}

export interface StationShot {
  index: number; // 1-based
  result: ShotResult;
}

export type ShotResult = "H" | "M" | "U"; // Hit, Miss, Unreadable