export type WorkType = "full-time" | "part-time" | "live-in" | "hourly" | "contract" | string;
export type VacancyStatus = "open" | "closed" | string;

export interface Vacancy {
  id: number;
  title: string;
  description: string;
  requirements: string[];
  location: string;
  salary: number;
  posted_by: number;
  posted_by_name: string;
  created_at: string;
  status: VacancyStatus;
  work_type: WorkType;
}

export interface VacancyPayload {
  title: string;
  description: string;
  location: string;
  salary: number;
  requirements: string[];
  work_type: string;
  status?: string;
}
