// Shapes of the rows and views in supabase/schema.sql.

export type FloorProgress = {
  schedule_id: number;
  collection_date: string;
  start_time: string;
  schedule_status: "SCHEDULED" | "COMPLETED" | "CANCELLED";
  floor_id: number;
  block_name: string;
  floor_number: number;
  floor_label: string;
  log_id: number | null;
  checkin_time: string | null;
  collection_status: "COMPLETED" | "NEEDS_FOLLOW_UP" | null;
  progress_status: "COMPLETED" | "CANCELLED" | "PENDING";
};

export type DashboardSummary = {
  scheduled_today: number;
  completed_today: number;
  open_reports: number;
  active_users: number;
};

export type MissedReport = {
  report_id: number;
  resident_id: number;
  resident_name: string;
  floor_id: number | null;
  floor_label: string | null;
  schedule_id: number | null;
  report_category: "Uncollected Garbage" | "Overflowing Bin" | "Illegal Dumping" | "Damaged Bin" | "Other";
  description: string | null;
  report_status: "PENDING" | "IN_PROGRESS" | "RESOLVED" | "REJECTED";
  reported_at: string;
  resolved_at: string | null;
  resolution_notes: string | null;
  is_demo: boolean;
};

export type Collector = {
  user_id: number;
  full_name: string;
};

export type CollectionSchedule = {
  schedule_id: number;
  floor_id: number;
  collection_date: string;
  start_time: string;
  end_time: string | null;
  schedule_status: "SCHEDULED" | "COMPLETED" | "CANCELLED";
  notes: string | null;
  floor: { floor_number: number; floor_label: string };
};

export type ActiveFloor = {
  floor_id: number;
  floor_number: number;
  floor_label: string;
};

export type Person = {
  user_id: number;
  full_name: string;
  phone_number: string | null;
  role_id: 1 | 2;
  floor_id: number | null;
};

export type SmsSettings = {
  reminderLeadMinutes: number;
  remindersEnabled: boolean;
  collectedSmsEnabled: boolean;
};
