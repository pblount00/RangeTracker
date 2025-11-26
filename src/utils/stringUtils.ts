export const makePrefixes = (s: string, max = 6) => s ? Array.from({length: Math.min(s.length, max)}, (_, i) => s.slice(0, i+1)) : [];

export const RANDOM_ID = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto) ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36);

export function uid() { return Math.random().toString(36).slice(2, 9); }