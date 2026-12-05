export type ScheduleMode = 'online' | 'offline' | 'hybrid';
export type MaterialType = 'file' | 'link' | 'note';
export type AssignmentPriority = 'low' | 'medium' | 'high';
export type AssignmentStatus = 'todo' | 'in_progress' | 'submitted';
export type ReminderReferenceType = 'assignment' | 'schedule';

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  default_class_reminder_min: number;
  default_task_reminders_hours: number[];
  created_at: string;
}

export interface Semester {
  id: string;
  user_id: string;
  name: string;
  is_active: boolean;
  start_date: string | null;
  end_date: string | null;
  created_at?: string;
}

export interface Course {
  id: string;
  user_id: string;
  semester_id: string;
  name: string;
  code: string | null;
  short_code: string;
  lecturer: string | null;
  lecturer_contact: string | null;
  credits: number;
  color_hex: string;
  total_meetings: number;
  attended_meetings: number;
  is_archived: boolean;
  created_at?: string;
}

export interface Schedule {
  id: string;
  user_id: string;
  course_id: string;
  day_of_week: number; // 1 (Senin) - 7 (Minggu)
  start_time: string;  // "14:00:00"
  end_time: string;
  mode: ScheduleMode;
  room: string | null;
  meeting_url: string | null;
  meeting_id: string | null;
  meeting_passcode: string | null;
  reminder_minutes: number;
  created_at?: string;
  course?: Course;
}

export interface Material {
  id: string;
  user_id: string;
  course_id: string;
  week_number: number;
  title: string;
  type: MaterialType;
  file_url: string | null;
  file_name: string | null;
  external_url: string | null;
  content_md: string | null;
  is_completed: boolean;
  created_at: string;
}

export interface Assignment {
  id: string;
  user_id: string;
  course_id: string;
  title: string;
  description: string | null;
  due_at: string;
  priority: AssignmentPriority;
  status: AssignmentStatus;
  question_file_url: string | null;
  submission_file_url: string | null;
  submission_file_name: string | null;
  submission_link: string | null;
  submitted_at: string | null;
  created_at?: string;
  course?: Course;
}

export interface QuickNote {
  id: string;
  user_id: string;
  course_id: string | null;
  title: string;
  content: string;
  is_pinned: boolean;
  color_hex: string;
  updated_at: string;
}

export interface CampusLink {
  id: string;
  user_id: string;
  label: string;
  short_code: string;
  url: string;
  bg_hex: string;
  text_hex: string;
  created_at?: string;
}

export interface PushSubscriptionRecord {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  device_name: string | null;
  created_at: string;
}

export interface ReminderLog {
  id: string;
  user_id: string;
  reference_type: ReminderReferenceType;
  reference_id: string;
  reminder_key: string;
  sent_at: string;
}
