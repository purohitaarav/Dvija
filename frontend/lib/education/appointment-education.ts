import type { AppointmentDetail } from "@/lib/patient-api-types";
import { formatDate } from "@/lib/portal-format";
import { documentReference, milestoneReference, treatmentReference, visitReference } from "./records";
import type { RecordReference } from "./records";

const lessons: Record<string, { heading: string; explanation: string; question: string }> = {
  "appt-01": {
    heading: "What crowding and overbite describe",
    explanation: "Crowding describes how much room the teeth have. Overbite describes how much the upper front teeth overlap the lower front teeth vertically. Looking at both gives the orthodontist a starting point for planning.",
    question: "What does anterior crowding mean?",
  },
  "appt-02": {
    heading: "Why the team takes scans and X-rays",
    explanation: "A scan shows the shapes and positions of the visible teeth. A panoramic X-ray shows a wider view, including areas below the gums. A side-view X-ray gives the orthodontist another way to examine the relationship between the teeth and jaws.",
    question: "Why did I need scans and X-rays?",
  },
  "appt-03": {
    heading: "What a treatment plan covers",
    explanation: "A braces plan describes which changes the orthodontist is working toward and the order in which the team expects to address them. The plan can evolve as the team reviews your progress at visits.",
    question: "How much longer is my treatment expected to take?",
  },
  "appt-04": {
    heading: "How the brackets and wires work together",
    explanation: "Brackets attach to individual teeth and hold the wire. The curved wire links the brackets and applies a controlled force that can guide the teeth over time. A fitting begins that process.",
    question: "How do braces move my teeth?",
  },
  "appt-05": {
    heading: "What a first wire adjustment is for",
    explanation: "As teeth start to move, the orthodontist checks how the wire fits the brackets. Adjusting it can change how force is applied. Progress photos give the team another record to compare across visits.",
    question: "Why was my archwire adjusted?",
  },
  "appt-06": {
    heading: "What leveling means",
    explanation: "Leveling works toward a more even arch, the curve formed by a row of teeth. Looking at alignment across the arch helps the team plan later bite checks.",
    question: "What is leveling in my braces plan?",
  },
  "appt-07": {
    heading: "Why there is a sequence of wires",
    explanation: "Orthodontists can use wires with different shapes and stiffness as treatment proceeds. An earlier wire and a later wire may guide different movements. The note records a planned change and leaves the exact wire choice to your orthodontist.",
    question: "Why was my archwire changed?",
  },
  "appt-08": {
    heading: "What an occlusion check looks at",
    explanation: "Occlusion means how your teeth meet when you bite. Front teeth can begin to line up while the team is still evaluating how the upper and lower rows fit together.",
    question: "What does occlusion mean?",
  },
  "appt-09": {
    heading: "Why elastics can be part of bite correction",
    explanation: "Elastics can add a pull in a direction selected by the orthodontist. Bite correction focuses on how the upper and lower teeth meet. The elastic pattern and schedule depend on the individual treatment plan.",
    question: "Why am I wearing elastics?",
  },
  "appt-10": {
    heading: "What an elastics review can clarify",
    explanation: "A review gives you and your orthodontist time to discuss how elastics fit into your routine. The orthodontist can compare how the teeth meet with earlier records before deciding whether any change is needed.",
    question: "What should I expect at my next visit?",
  },
};

export interface EducationSection {
  heading: string;
  kind: "record" | "general";
  text: string;
  items?: string[];
}

export function appointmentEducation(visit: AppointmentDetail) {
  const lesson = lessons[visit.id];
  const visitDate = formatDate(visit.starts_at, { dateStyle: "long", timeZone: visit.practice.time_zone });
  const source = visitReference(visit, visit.practice.time_zone);
  const sections: EducationSection[] = [{
    heading: visit.status === "scheduled" ? "What to expect" : "What changed",
    kind: "record",
    text: visit.summary,
    items: visit.procedures,
  }];
  const references: RecordReference[] = [source];
  if (lesson) sections.push({ heading: lesson.heading, kind: "general", text: lesson.explanation });

  const plan = visit.treatment;
  if (plan && visit.milestones.length > 0) {
    const milestone = visit.milestones[0];
    sections.push({
      heading: "How this fits into your treatment",
      kind: "record",
      text: `This visit is part of the ${milestone.title.toLowerCase()} stage. ${milestone.description}`,
    });
    references.push(treatmentReference(plan), milestoneReference(milestone));
  }
  const instructions = visit.status === "scheduled" ? visit.preparation : visit.aftercare;
  if (instructions.length > 0) {
    sections.push({
      heading: visit.status === "scheduled" ? "What to bring and prepare" : "What to do next",
      kind: "record",
      text: "Your care team shared these instructions for this visit.",
      items: instructions,
    });
  }
  if (visit.next_appointment) {
    const next = visit.next_appointment;
    sections.push({
      heading: "Next scheduled appointment",
      kind: "record",
      text: `${next.title} is scheduled for ${formatDate(next.starts_at, { dateStyle: "long", timeZone: next.time_zone })}.`,
    });
    references.push(visitReference(next, next.time_zone));
  }
  if (visit.status === "scheduled") {
    const preparation = sections.findIndex(section => section.heading === "What to bring and prepare");
    if (preparation > 1) sections.splice(1, 0, sections.splice(preparation, 1)[0]);
  }
  references.push(...visit.documents.filter(document => document.kind === "care_instructions").map(documentReference));
  const suggestions = [
    lesson?.question ?? "What is this visit about?",
    "How does this visit fit into my treatment?",
    visit.status === "scheduled" ? "How should I prepare for this visit?" : "What instructions were shared for this visit?",
  ];

  return { visitDate, sections, references, suggestions };
}
