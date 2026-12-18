import type { Metadata } from "next";
import { AppointmentDetails } from "./appointment-details";

export const metadata: Metadata = { title: "Appointment details" };

export default async function AppointmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppointmentDetails id={id} />;
}
