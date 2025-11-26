export type TournamentEvent = {
  id: string;
  name: string;
  targets: number;
  price: number;
  squadsUrl?: string;
};

export type Tournament = {
  title: string;
  sanctioningBody?: 'NSCA' | 'ATA' | 'Other' | '';
  status?: 'Upcoming' | 'Open' | 'Closed' | 'Completed';
  dateStart: string;
  dateEnd: string;
  totalTargets?: number;
  registrationEnds?: string;
  refundDeadline?: string;
  questionsEmail?: string;
  clubName?: string;
  city?: string;
  state?: string;
  zip?: string; 
  address1?: string;
  phone?: string;
  website?: string;
  events: TournamentEvent[];
  headerImageUrl?: string;
  lat?: number;
  lng?: number;
  categories?: Category[]
};

export type Gender = "Open" | "Male" | "Female";
export type Category = {
  id: string;
  label: string;
};