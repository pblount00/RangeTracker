export type Registration = {
  id: string;
  userId?: string;
  email: string;
  emailLower: string;
  name?: string;
  events: Array<EventRow>;
  total: number;
  status: 'pending' | 'paid' | 'comped' | 'cancelled';
  createdAt: number;
  createdBy: string;

  squadId?: string;
  squadPos?: number; 
};

export type EventRow = { eventId: string; name: string; price: number; targets: number };