import type { Metadata } from "next";
import { PatientSettings } from "./patient-settings";

export const metadata: Metadata = { title: "Settings" };

export default function PatientSettingsPage() {
  return <PatientSettings />;
}
