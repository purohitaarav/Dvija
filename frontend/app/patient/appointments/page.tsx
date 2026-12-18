import type { Metadata } from "next";
import { AppointmentList } from "./appointment-list";

export const metadata: Metadata = { title: "Appointments" };

export default function AppointmentListPage() {
  return <AppointmentList />;
}
