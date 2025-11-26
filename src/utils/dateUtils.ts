import { Timestamp } from "firebase/firestore";

export function formatDateRange(startDate?: string, endDate?: string) {
  if (!startDate && !endDate) return '';
  
  return `${formatDate(startDate)} - ${formatDate(endDate)}`
}

export function formatDate(a?: string | null) {
  if (!a) return '';

  // Expect "YYYY-MM-DD"
  const [year, month, day] = a.split('-');
  if (!year || !month || !day) return a; // fallback

  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  return `${Number(day)} ${monthNames[Number(month) - 1]} ${year}`;
}

export function asDate(x?: number | Timestamp) {
  if (!x) return "";
  const d = x instanceof Timestamp ? x.toDate() : new Date(x);
  return d.toLocaleString();
}


