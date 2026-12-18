import type { Metadata } from "next";
import { TreatmentJourney } from "./treatment-journey";

export const metadata: Metadata = { title: "My Journey" };

export default function TreatmentJourneyPage() {
  return <TreatmentJourney />;
}
