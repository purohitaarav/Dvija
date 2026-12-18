import type { Metadata } from "next";
import { DocumentCenter } from "./document-center";

export const metadata: Metadata = { title: "Documents" };

export default function DocumentCenterPage() {
  return <DocumentCenter />;
}
