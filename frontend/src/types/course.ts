export interface Course {
  id: string; // UUID or generated string
  name: string;
  fromDate: string; // ISO date (e.g., "2024-09-01")
  toDate: string;   // ISO date
  price: number;   // cost in VND
  address: string;
  imageUrl: string; // URL of thumbnail image
  description: string;
  status: 'active' | 'inactive';
  startDay: string; // ISO datetime
  listPickupLocations: string; // comma‑separated locations
}
