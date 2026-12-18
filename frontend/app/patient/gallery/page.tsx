import type { Metadata } from "next";
import { ProgressGallery } from "./progress-gallery";

export const metadata: Metadata = { title: "Progress Gallery" };

export default function ProgressGalleryPage() {
  return <ProgressGallery />;
}
