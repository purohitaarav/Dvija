import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { buttonClass } from "@/components/ui/button";
import { BackendStatus } from "./backend-status";
import { redirect } from "next/navigation";

export default function Home() {
   redirect("/patient/dashboard");
}
