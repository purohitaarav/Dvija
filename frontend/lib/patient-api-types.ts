export type CareType = "general_dentistry" | "orthodontics";
export type AppointmentStatus = "scheduled" | "completed" | "cancelled";
export type TreatmentStatus = "planned" | "active" | "completed";
export type MilestoneStatus = "completed" | "active" | "upcoming";
export type PhotoView = "front" | "left" | "right" | "upper_arch" | "lower_arch";
export type Payer = "patient" | "insurance";
export type DocumentType = "treatment_plan" | "visit_summary" | "insurance_estimate" | "receipt" | "consent" | "care_instructions" | "diagnostic_image" | "payment_agreement";
export type ActivityType = "treatment" | "appointment" | "gallery" | "finances" | "document";

export interface PatientSummary {
  id: string;
  first_name: string;
  last_name: string;
}

export interface Patient extends PatientSummary {
  date_of_birth: string;
  email: string | null;
  practice_id: string;
  primary_provider_id: string;
}

export interface Practice {
  id: string;
  name: string;
  city: string;
  region: string;
  time_zone: string;
}

export interface Provider {
  id: string;
  practice_id: string;
  name: string;
  care_type: CareType;
}

export interface Appointment {
  id: string;
  patient_id: string;
  practice_id: string;
  provider_id: string;
  treatment_plan_id: string | null;
  care_type: CareType;
  title: string;
  starts_at: string;
  duration_minutes: number;
  status: AppointmentStatus;
  summary: string;
  preparation: string[];
  procedures: string[];
  provider_notes: string | null;
  aftercare: string[];
  can_reschedule: boolean;
}

export interface AlignerProgress {
  current_set: number;
  total_sets: number;
}

export interface TreatmentPlan {
  id: string;
  patient_id: string;
  provider_id: string;
  care_type: CareType;
  title: string;
  description: string;
  status: TreatmentStatus;
  started_on: string | null;
  estimated_completion_on: string | null;
  completed_on: string | null;
  aligner_progress: AlignerProgress | null;
  objectives: string[];
  patient_instructions: string[];
}

export interface TreatmentMilestone {
  id: string;
  treatment_plan_id: string;
  appointment_id: string | null;
  title: string;
  description: string;
  status: MilestoneStatus;
  estimated_on: string | null;
  completed_on: string | null;
  started_on: string | null;
  related_appointment_ids: string[];
  patient_instructions: string[];
}

export interface ProgressPhoto {
  id: string;
  view: PhotoView;
  alt_text: string;
  image_url: string | null;
}

export interface PhotoSession {
  id: string;
  patient_id: string;
  treatment_plan_id: string;
  appointment_id: string | null;
  milestone_id: string | null;
  captured_on: string;
  title: string;
  photos: ProgressPhoto[];
}

export interface TreatmentCharge {
  treatment_plan_id: string;
  description: string;
  amount_cents: number;
}

export interface Payment {
  id: string;
  patient_id: string;
  treatment_plan_id: string;
  posted_on: string;
  payer: Payer;
  description: string;
  amount_cents: number;
}

export interface ScheduledPayment {
  due_on: string;
  amount_cents: number;
  treatment_plan_id: string;
}

export interface FinancialSummary {
  patient_id: string;
  currency: string;
  insurance_plan_name: string | null;
  upcoming_payment: ScheduledPayment | null;
  charges: TreatmentCharge[];
  payments: Payment[];
  total_cost_cents: number;
  patient_paid_cents: number;
  insurance_paid_cents: number;
  estimated_insurance_coverage_cents: number;
  estimated_insurance_remaining_cents: number;
  outstanding_balance_cents: number;
  estimated_patient_balance_cents: number;
  estimated_patient_responsibility_cents: number;
  total_paid_cents: number;
}

export interface Document {
  id: string;
  patient_id: string;
  practice_id: string;
  provider_id: string | null;
  appointment_id: string | null;
  treatment_plan_id: string | null;
  payment_id: string | null;
  title: string;
  kind: DocumentType;
  published_on: string;
  media_type: string;
  download_url: string | null;
  preview_text: string | null;
  preview_image_url: string | null;
}

export interface Activity {
  id: string;
  patient_id: string;
  occurred_at: string;
  kind: ActivityType;
  title: string;
  appointment_id: string | null;
  treatment_plan_id: string | null;
  photo_session_id: string | null;
  payment_id: string | null;
  document_id: string | null;
}

export interface PatientProfile {
  patient: Patient;
  age_years: number;
  practice: Practice;
  providers: Provider[];
}

export interface AppointmentHistory {
  upcoming: Appointment[];
  history: Appointment[];
  recommendations: AppointmentRecommendation[];
}

export interface AppointmentSummary {
  id: string;
  title: string;
  summary: string;
  starts_at: string;
  status: AppointmentStatus;
  provider_name: string;
  practice_name: string;
  time_zone: string;
  can_reschedule: boolean;
}

export interface AppointmentDetail extends Appointment {
  provider: Provider;
  practice: Practice;
  treatment: TreatmentSummary | null;
  next_appointment: AppointmentSummary | null;
  milestones: TreatmentMilestone[];
  photo_sessions: PhotoSession[];
  documents: Document[];
}

export interface TreatmentSummary extends TreatmentPlan {
  active_milestone: TreatmentMilestone | null;
  completed_milestone_count: number;
  total_milestone_count: number;
  progress_percent: number;
}

export interface TreatmentDetail extends TreatmentSummary {
  milestones: TreatmentMilestone[];
  appointments: AppointmentSummary[];
  recommendations: AppointmentRecommendation[];
}

export interface PatientDashboard {
  patient: PatientSummary;
  time_zone: string;
  currency: string;
  outstanding_balance_cents: number;
  estimated_patient_balance_cents: number;
  active_treatment: TreatmentSummary | null;
  upcoming_appointment: AppointmentSummary | null;
  recommendations: AppointmentRecommendation[];
  previous_appointment: AppointmentSummary | null;
  recent_activity: Activity[];
}

export interface AppointmentRecommendation {
  appointment_id: string;
  treatment_plan_id: string | null;
  milestone_id: string;
  care_type: CareType;
  title: string;
  summary: string;
  duration_minutes: number;
  provider_name: string;
  time_zone: string;
  practice_phone: string | null;
  window: { recommended_on: string; earliest_on: string; latest_on: string; reason: string };
  booked_at: string;
}

export interface AppointmentSlot {
  date: string;
  starts_at: string;
  ends_at: string;
}

export interface BookingChange {
  previous_starts_at: string;
  starts_at: string;
  changed_at: string;
}

export interface AppointmentAvailability {
  recommendation: AppointmentRecommendation;
  slots: AppointmentSlot[];
  revision: number;
  history: BookingChange[];
}

export interface BookingConfirmation {
  appointment: Appointment;
  change: BookingChange;
}
