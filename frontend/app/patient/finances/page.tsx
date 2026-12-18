import type { Metadata } from "next";
import { FinancialOverview } from "./financial-overview";

export const metadata: Metadata = { title: "Finances" };

export default function FinancialOverviewPage() {
  return <FinancialOverview />;
}
