export type ServiceKey = "Gym" | "Yoga" | "GroupX" | "PT 1-1" | "Spa" | "Sauna";

export type BranchStatus = "active" | "paused";

export interface Branch {
  code: string;
  name: string;
  address: string;
  phone: string;
  openTime: string;
  closeTime: string;
  services: ServiceKey[];
  status: BranchStatus;
  staffCount: number;
  upcomingPtBookings: number;
}

export type BranchInput = Omit<Branch, "status" | "staffCount" | "upcomingPtBookings">;

export const SERVICE_KEYS: ServiceKey[] = [
  "Gym",
  "Yoga",
  "GroupX",
  "PT 1-1",
  "Spa",
  "Sauna",
];
