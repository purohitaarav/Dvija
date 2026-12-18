import type { AppointmentDetail, TreatmentDetail, TreatmentMilestone } from "@/lib/patient-api-types";

const bracesStages = [
  {
    id: "planning", title: "Planning", ids: ["milestone-consultation", "milestone-records", "milestone-approval"],
    purpose: "Build a picture of your teeth and bite, then agree on what the plan should address.",
    why: "Consultation and diagnostic records give your orthodontist a starting point for planning and for comparing later visits.",
    questions: ["Why did I need scans and X-rays?", "What happens after this stage?"],
  },
  {
    id: "placement", title: "Braces fitting", ids: ["milestone-placement"],
    purpose: "Fit the braces and review how to care for them.",
    why: "The brackets hold the wires that guide tooth movement. The fitting visit also gives your team time to show you how to care for the appliance.",
    questions: ["How do braces move my teeth?", "What happens after this stage?"],
  },
  {
    id: "alignment", title: "Alignment", ids: ["milestone-alignment", "milestone-leveling"],
    purpose: "Guide crowded teeth into a more even position and review progress as wires change.",
    why: "Alignment focuses on how teeth sit within each row. Reviewing the rows as they change helps your orthodontist plan later bite checks.",
    questions: ["Why were my archwires changed?", "What happens after this stage?"],
  },
  {
    id: "bite", title: "Bite correction", ids: ["milestone-bite"],
    purpose: "Review how the upper and lower teeth meet and follow the documented elastic plan.",
    why: "Alignment focuses on where teeth sit in each row. Bite correction focuses on how the two rows meet. Elastics can add a pull in a direction your orthodontist chooses for that goal.",
    questions: ["Why are we correcting my bite now?", "How do elastics help my treatment?", "How is bite correction different from alignment?", "What happens after this stage?"],
  },
  {
    id: "finishing", title: "Finishing", ids: ["milestone-refinement"],
    purpose: "Review the remaining alignment and bite details.",
    why: "A finishing review gives your orthodontist a chance to compare the remaining details with your plan and decide whether any adjustments are needed.",
    questions: ["Why does finishing matter?", "What happens after this stage?"],
  },
  {
    id: "retention", title: "Removal and retainers", ids: ["milestone-removal", "milestone-retainer"],
    purpose: "Plan for braces removal and fitting retainers when your orthodontist confirms readiness.",
    why: "Retainers help hold teeth in their new positions after active treatment. Your practice confirms when this stage can begin and explains how to care for your retainers.",
    questions: ["Why do retainers matter?", "What happens after this stage?"],
  },
];

export type Stage = {
  id: string;
  title: string;
  purpose: string;
  why: string;
  questions: string[];
  status: "completed" | "current" | "upcoming";
  milestones: TreatmentMilestone[];
  appointments: TreatmentDetail["appointments"];
};

export type StageEducationContext = { kind: "stage"; planId: string; stageId: string };
export type SchedulingEducationContext = { kind: "scheduling"; appointmentId: string };
export type EducationContext = AppointmentDetail | StageEducationContext | SchedulingEducationContext | null;

export function stageAnchor(planId: string, stageId: string) {
  return `${planId}--stage-${stageId}`;
}

export function getTreatmentStages(plan: TreatmentDetail): Stage[] {
  const groups = new Map<string, { definition: (typeof bracesStages)[number]; milestones: TreatmentMilestone[] }>();
  for (const milestone of plan.milestones) {
    const definition = bracesStages.find(item => item.ids.includes(milestone.id)) ?? {
      id: milestone.id, title: milestone.title, ids: [milestone.id],
      purpose: milestone.description, why: "", questions: ["What is documented for this stage?", "What happens after this stage?"],
    };
    const group = groups.get(definition.id);
    if (group) group.milestones.push(milestone);
    else groups.set(definition.id, { definition, milestones: [milestone] });
  }

  return [...groups.values()].map(({ definition, milestones }) => {
    const appointmentIds = new Set(milestones.flatMap(item => [item.appointment_id, ...item.related_appointment_ids]));
    const status = milestones.some(item => item.status === "active" || item.id === plan.active_milestone?.id)
      ? "current"
      : milestones.every(item => item.status === "completed") ? "completed" : "upcoming";
    return {
      id: definition.id, title: definition.title, purpose: definition.purpose, why: definition.why,
      questions: definition.questions, status, milestones,
      appointments: plan.appointments.filter(item => appointmentIds.has(item.id)),
    };
  });
}
