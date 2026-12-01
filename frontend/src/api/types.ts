export type Status = "active" | "inactive" | "critical";
export const STATUSES: Status[] = ["active", "inactive", "critical"];
export const BLOOD_TYPES = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

export interface Patient {
  id: number;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  age: number;
  email: string | null;
  phone: string | null;
  address: string | null;
  blood_type: string | null;
  allergies: string[];
  conditions: string[];
  status: Status;
  last_visit: string | null;
  created_at: string;
}

export type PatientInput = Omit<Patient, "id" | "age" | "created_at">;

export interface PatientPage {
  items: Patient[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface Note {
  id: number;
  patient_id: number;
  timestamp: string;
  text: string;
}

export interface Summary {
  patient_id: number;
  name: string;
  age: number;
  blood_type: string | null;
  conditions: string[];
  allergies: string[];
  narrative: string;
  generated_by: string;
}

export type SortField = "name" | "age" | "last_visit" | "status";
export interface ListParams {
  page: number;
  pageSize: number;
  search: string;
  status: Status | "";
  sortBy: SortField;
  order: "asc" | "desc";
}
