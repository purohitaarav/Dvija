import { getApi } from "@/lib/api";
import { getTreatmentStages, stageAnchor, type EducationContext } from "./treatment-roadmap";
import { careLabels, formatDate, formatMoney, visitDateTime } from "@/lib/portal-format";
import { appointmentEducation } from "./appointment-education";
import { noteSegments } from "./glossary";
import { documentReference, milestoneReference, treatmentReference, visitReference } from "./records";
import type { RecordReference } from "./records";

export const schedulingQuestions = [
  "Why is my next adjustment scheduled around this date?",
  "Why can't I reschedule outside this window?",
  "What will happen during my next appointment?",
];

export const overviewQuestions = [
  "How is my treatment progressing?",
  "What happened during my last appointment?",
  "Why am I wearing elastics?",
  "What should I expect at my next visit?",
  "What are the remaining stages of my treatment?",
  "How much longer is my treatment expected to take?",
];

export async function loadEducationRecords(signal: AbortSignal) {
  const [profile, appointments, plans, gallery, documents, finances] = await Promise.all([
    getApi("/api/patient/profile", signal),
    getApi("/api/patient/appointments", signal),
    getApi("/api/patient/treatments", signal),
    getApi("/api/patient/gallery", signal),
    getApi("/api/patient/documents", signal),
    getApi("/api/patient/finances", signal),
  ]);
  return { profile, appointments, plans, gallery, documents, finances };
}

type EducationRecords = Awaited<ReturnType<typeof loadEducationRecords>>;

export type EducationTopic =
  | "visit" | "last" | "next" | "progress" | "stages" | "timeline" | "instructions"
  | "stage" | "archwire" | "braces" | "elastics" | "elastic_schedule" | "records" | "leveling" | "photos" | "documents" | "finances";

export interface EducationReply {
  record?: string;
  general?: string;
  note?: string;
  references?: RecordReference[];
  followUps?: string[];
  topic?: EducationTopic;
}

function inferTopic(question: string, previous?: EducationTopic): EducationTopic | undefined {
  if (/(how (?:long|often|many hours)|schedule|all day|overnight|at night|stop wearing|eat(?:ing)?|meals?|take .* out)/.test(question)
    && (/elastic|rubber band/.test(question) || previous === "elastics" || previous === "elastic_schedule")) return "elastic_schedule";
  if (/last (?:appointment|visit)|most recent/.test(question)) return "last";
  if (/next (?:appointment|visit|adjustment)|what happens next|scheduled/.test(question)) return "next";
  if (/prepar|aftercare|instruction|what should i (?:do|bring|focus)|care for/.test(question)) return "instructions";
  if (/how much longer|when .*\b(?:finish|end|remov|come off)|completion date|how long.*(?:treatment|braces)|estimated .*finish/.test(question)) return "timeline";
  if (/remaining|stage|retainer/.test(question)) return "stages";
  if (/progress photos|gallery|images|pictures|comparison/.test(question)) return "photos";
  if (/document|handout|find.*guide/.test(question)) return "documents";
  if (/payment|balance|cost|insurance|financial/.test(question)) return "finances";
  if (/x-ray|x ray|scan|impression/.test(question)) return "records";
  if (/leveling|levelling/.test(question)) return "leveling";
  if (/archwire|arch wire|wire.*chang|wire.*adjust/.test(question)) return "archwire";
  if (/elastic|rubber band/.test(question)) return "elastics";
  if (/how.*braces.*(?:work|move)|bracket/.test(question)) return "braces";
  if (/this (?:visit|appointment|adjustment)|what happened|how does this relate/.test(question)) return "visit";
  if (/progress|milestone|how.*treatment going/.test(question)) return "progress";
  if (/^(?:and )?(?:why|how|what about that|what does that mean|tell me more|can you explain that)[?.! ]*$/.test(question)) return previous;
}

export function mockEducationReply(
  input: string, records: EducationRecords, context: EducationContext, previous?: EducationTopic,
): EducationReply {
  const stageContext = context && "kind" in context && context.kind === "stage" ? context : null;
  const schedulingContext = context && "kind" in context && context.kind === "scheduling" ? context : null;
  const visit = context && !("kind" in context) ? context : null;
  const question = input.trim().toLowerCase();
  const zone = records.profile.practice.time_zone;
  const next = records.appointments.upcoming[0];
  const last = records.appointments.history.find(item => item.status === "completed");
  const contextPlan = stageContext?.planId ?? visit?.treatment_plan_id;
  const plan = records.plans.find(item => item.id === contextPlan)
    ?? records.plans.find(item => item.status === "active");
  const careTeam = visit?.practice.name ?? records.profile.practice.name;
  const selectedRef = visit ? visitReference(visit, zone) : null;
  const planRefs = plan ? [treatmentReference(plan)] : [];

  if (/\b(pain|hurts?|bleeding|swelling|swollen|infection|diagnos\w*|medicat\w*|dose|ibuprofen|acetaminophen|emergency|poking|broken|loose brackets?|brackets? (?:breaks?|fell off|came off|is loose)|(?:wire|braces|bracket) (?:snapped|broke)|(?:break|broke) (?:my|a) (?:wire|bracket)|change my elastics|double up)\b/.test(question)) {
    return { note: `This simulated assistant can explain your records. Contact ${careTeam} for symptoms, medication questions, or changes to your appliances or instructions.` };
  }

  if (/\b(?:is|has|was) my bite (?:fixed|corrected)\b/.test(question)) {
    return { note: `Your practice needs to assess how your bite is changing. Ask ${careTeam} whether your bite correction goals have been met.` };
  }
  if (schedulingContext) {
    const recommendation = records.appointments.recommendations.find(item => item.appointment_id === schedulingContext.appointmentId);
    if (recommendation) {
      const { window } = recommendation;
      const references = [{ href: `/patient/appointments/${recommendation.appointment_id}`, label: recommendation.title }];
      const followUps = schedulingQuestions.filter(item => item.toLowerCase() !== question);
      if (/what (?:will )?happen|what (?:to|should i) expect|purpose/.test(question)) {
        return { record: recommendation.summary, references, followUps };
      }
      if (/\bwindow\b|outside|range|too (?:early|late)/.test(question)) {
        return {
          record: `Your visit can be booked from ${formatDate(window.earliest_on)} through ${formatDate(window.latest_on)}, inclusive.`,
          general: "The dates are set around the care team’s original recommendation. Moving the booking leaves those limits in place. Ask the practice if you need another date.",
          references, followUps,
        };
      }
      if (/why|interval|recommend|around this date/.test(question)) {
        return {
          record: `${window.reason} The recommended date is ${formatDate(window.recommended_on)}.`,
          references, followUps,
        };
      }
    }
  }
  const topic = inferTopic(question, previous);
  if (stageContext && plan?.id === stageContext.planId && topic !== "elastic_schedule") {
    const stages = getTreatmentStages(plan);
    const index = stages.findIndex(item => item.id === stageContext.stageId);
    const stage = stages[index];
    if (stage) {
      const stageReference = (item: typeof stage) => ({
        label: item.title, href: `/patient/journey#${stageAnchor(plan.id, item.id)}`,
      });
      const stageQuestion = stage.questions.some(item => item.toLowerCase().replace(/\?$/, "") === question.replace(/\?$/, ""));
      const linkedVisits = new Set(stage.appointments.map(item => item.id));
      const notes = records.appointments.history.find(item => linkedVisits.has(item.id) && item.provider_notes);
      const upcoming = records.appointments.upcoming.find(item => linkedVisits.has(item.id));
      if (/after (?:this|the selected) stage|next stage/.test(question)) {
        const following = stages[index + 1];
        return {
          topic: "stage",
          record: following ? `The stage after ${stage.title} is ${following.title}. ${following.purpose}` : `${stage.title} is the final stage shown on this roadmap.`,
          note: "Your orthodontist confirms visit timing and any changes to the plan.",
          references: following ? [stageReference(stage), stageReference(following)] : [stageReference(stage)],
        };
      }
      if (/next (?:visit|appointment)|prepar|bring/.test(question)) {
        return {
          topic: "stage",
          record: upcoming ? `${upcoming.title} is scheduled for ${visitDateTime(upcoming.starts_at, zone)}. ${upcoming.preparation.join(" ")}` : undefined,
          note: upcoming ? undefined : "The records do not show an upcoming appointment linked to this stage.",
          references: upcoming ? [stageReference(stage), visitReference(upcoming, zone)] : [stageReference(stage)],
        };
      }
      if (stageQuestion || /\b(?:this stage|bite correction|leveling|finishing)\b/.test(question) || topic === "stage") {
        const record = notes ? `${notes.title} — provider note: ${notes.provider_notes}`
          : stage.milestones.map(item => item.description).join(" ");
        return {
          topic: "stage", record, general: stage.why || undefined,
          references: [stageReference(stage), ...stage.milestones.map(milestoneReference), ...(notes ? [visitReference(notes, zone)] : []), ...planRefs],
          followUps: stage.questions.filter(item => item.toLowerCase() !== question).slice(0, 2),
        };
      }
    }
  }
  const questionTerm = noteSegments(question).find(segment => segment.definition);
  if (questionTerm && /(?:what (?:does|is|are)|meaning|mean\b|define)/.test(question)
    && !/why|how long/.test(question) && topic !== "records") {
    const chartVisit = visit ?? records.appointments.history.find(item =>
      item.provider_notes?.toLowerCase().includes(questionTerm.text.toLowerCase()),
    );
    return {
      general: questionTerm.definition,
      references: chartVisit?.provider_notes?.toLowerCase().includes(questionTerm.text.toLowerCase())
        ? [visitReference(chartVisit, zone)] : [],
      followUps: [visit ? "How does this visit fit into my treatment?" : "How is my treatment progressing?"],
      topic: topic ?? "visit",
    };
  }

  switch (topic) {
    case "visit": {
      if (!visit) return mockEducationReply("What happened during my last appointment?", records, null);
      const lesson = appointmentEducation(visit);
      const milestone = visit.milestones[0];
      return {
        topic,
        record: [visit.summary, milestone ? `This visit is linked to the ${milestone.title.toLowerCase()} milestone. ${milestone.description}` : undefined].filter(Boolean).join(" "),
        general: lesson.sections.find(section => section.kind === "general")?.text,
        references: [...(selectedRef ? [selectedRef] : []), ...(milestone ? [milestoneReference(milestone)] : []), ...planRefs],
        followUps: lesson.suggestions.filter(item => item !== "How does this visit fit into my treatment?"),
      };
    }
    case "last":
      if (last) return {
        topic, record: last.summary,
        references: [visitReference(last, zone)],
        followUps: ["Why am I wearing elastics?", "What should I expect at my next visit?"],
      };
      break;
    case "next":
      if (next) return {
        topic, record: `${next.title} is scheduled for ${visitDateTime(next.starts_at, zone)}. ${next.summary}`,
        references: [visitReference(next, zone)],
        followUps: ["How should I prepare for the next visit?", "What are the remaining stages of my treatment?"],
      };
      return { topic, note: "There is no upcoming appointment in the records I can see. Check the Appointments page or contact your practice for scheduling details." };
    case "instructions": {
      const upcoming = /next|prepar|bring/.test(question) && (!visit || /the next|next visit|next appointment/.test(question));
      const record = upcoming ? next : visit ?? last;
      const instructions = record?.status === "scheduled" ? record.preparation : record?.aftercare;
      const docs = records.documents.filter(doc => doc.appointment_id === record?.id && doc.kind === "care_instructions");
      if (record && instructions?.length) return {
        topic, record: instructions.join(" "),
        references: [visitReference(record, zone), ...docs.map(documentReference)],
        followUps: ["What should I expect at my next visit?"],
      };
      return { topic, note: `I don’t see instructions for that visit. Confirm them with ${careTeam}.` };
    }
    case "progress":
      if (plan) return {
        topic,
        record: `Your ${plan.title.toLowerCase()} plan shows ${plan.completed_milestone_count} of ${plan.total_milestone_count} milestones complete.${plan.active_milestone ? ` The current stage is ${plan.active_milestone.title.toLowerCase()}.` : ""}`,
        note: "The count tracks completed checkpoints in your plan. Your orthodontist assesses how your teeth and bite are changing.",
        references: [...planRefs, ...(plan.active_milestone ? [milestoneReference(plan.active_milestone)] : [])],
        followUps: ["What are the remaining stages of my treatment?", "How much longer is my treatment expected to take?"],
      };
      break;
    case "stages": {
      const remaining = plan?.milestones.filter(item => item.status === "upcoming") ?? [];
      if (remaining.length) return {
        topic, record: `The plan lists ${remaining.map(item => item.title.toLowerCase()).join(", ")} as upcoming.`,
        general: "A retainer helps hold teeth in position after active orthodontic treatment.",
        note: "Your care team confirms timing after reviewing each stage.",
        references: [...planRefs, ...remaining.map(milestoneReference)],
        followUps: ["How much longer is my treatment expected to take?"],
      };
      break;
    }
    case "timeline":
      if (plan?.estimated_completion_on) return {
        topic, record: `The plan estimates completion in ${formatDate(plan.estimated_completion_on, { month: "long", year: "numeric" })}.`,
        note: "This is the current planning estimate. Ask your orthodontist when the timing will be reviewed.",
        references: planRefs,
        followUps: ["What are the remaining stages of my treatment?"],
      };
      break;
    case "elastics":
    case "elastic_schedule": {
      const introduction = visit?.provider_notes?.match(/elastics introduced|introduced[^.]*elastics/i) ? visit
        : records.appointments.history.find(item => /elastics introduced|introduced[^.]*elastics/i.test(item.provider_notes ?? ""));
      const docs = introduction ? records.documents.filter(doc =>
        doc.appointment_id === introduction.id && doc.kind === "care_instructions",
      ) : [];
      const recordedAt = introduction ? formatDate(introduction.starts_at, { month: "long", day: "numeric", timeZone: zone }) : null;
      return {
        topic,
        record: recordedAt ? `The ${recordedAt} notes record that elastics were introduced for your bite correction stage.` : undefined,
        general: topic === "elastics" ? "Elastics can add a pull in a direction chosen by the orthodontist to help change how teeth meet." : undefined,
        note: topic === "elastics" && /exact|particular|why.*cho(?:ose|se)|pattern/.test(question)
          ? `The reason for your specific elastic pattern is not documented in these records. Ask ${careTeam} about that choice.`
          : topic === "elastic_schedule" ? `The shared record does not specify hours, meal-time instructions, or a placement pattern. Follow the instructions given at your visit or confirm them with ${careTeam}.` : undefined,
        references: [...(introduction ? [visitReference(introduction, zone)] : []), ...docs.map(documentReference)],
        followUps: topic === "elastics" ? ["How long should I wear my elastics?", "What should I expect at my next visit?"] : ["What should I expect at my next visit?"],
      };
    }
    case "archwire": {
      const source = visit ?? records.appointments.history.find(item => /archwires? (?:changed|adjusted)/i.test(item.provider_notes ?? ""));
      const adjusted = source?.procedures.some(item => /archwire (?:change|adjustment)/i.test(item));
      return {
        topic, record: source && adjusted ? `${source.title} lists an archwire change or adjustment.` : undefined,
        general: "The archwire runs through the brackets. A wire change or adjustment can change the force and direction used to guide tooth movement.",
        note: adjusted ? "The record does not specify the exact reason for the wire choice. Your orthodontist can explain the decision for that visit." : undefined,
        references: source && adjusted ? [visitReference(source, zone)] : [],
        followUps: ["How do braces move my teeth?", visit ? "How does this visit fit into my treatment?" : "How is my treatment progressing?"],
      };
    }
    case "braces":
    case "records":
    case "leveling": {
      const explanation = {
        braces: "Brackets hold the wire against individual teeth. The wire applies controlled force that can guide the teeth gradually.",
        records: "Scans show the shapes of the teeth. A panoramic X-ray provides a wider view of the teeth and surrounding structures, while a side-view X-ray helps the team look at the relationship between the teeth and jaws.",
        leveling: "Leveling works toward a more even curve across each row of teeth. Your team can then check how the upper and lower rows fit together.",
      }[topic];
      return {
        topic,
        record: visit ? `${visit.title} is an ${careLabels[visit.care_type].toLowerCase()} visit in your chart.` : undefined,
        general: explanation,
        references: selectedRef ? [selectedRef] : planRefs,
        followUps: [visit ? "How does this visit fit into my treatment?" : "How is my treatment progressing?"],
      };
    }
    case "photos": {
      const sessions = visit ? records.gallery.filter(item => item.appointment_id === visit.id) : records.gallery.slice(0, 2);
      if (sessions.length) return {
        topic,
        record: `${sessions.map(session => session.title).join(" and ")} ${sessions.length === 1 ? "is an illustrated session" : "are illustrated sessions"} in your gallery.`,
        references: sessions.map(session => ({ href: `/patient/gallery#${session.id}`, label: session.title })),
        note: "The demo uses fictional illustrations. The assistant does not interpret images.",
      };
      break;
    }
    case "documents": {
      const documents = visit ? visit.documents : records.documents.slice(0, 3);
      if (documents.length) return {
        topic, record: visit ? "These documents are linked to this appointment." : "Here are the most recent documents shared in the portal.",
        references: documents.map(documentReference),
        followUps: ["What instructions were shared for this visit?"],
      };
      break;
    }
    case "finances": {
      const summary = records.finances;
      return {
        topic,
        record: /insurance|coverage|insurer/.test(question)
          ? `Your estimated insurance contribution is ${formatMoney(summary.estimated_insurance_coverage_cents, summary.currency)}. Posted insurance payments total ${formatMoney(summary.insurance_paid_cents, summary.currency)}.`
          : `Your estimated patient balance is ${formatMoney(summary.estimated_patient_balance_cents, summary.currency)}. The balance after posted payments is ${formatMoney(summary.outstanding_balance_cents, summary.currency)}.`,
        note: "The patient estimate accounts for the remaining estimated insurance contribution. The ledger reflects posted payments.",
        references: [{ href: "/patient/finances", label: "Finances and payment history" }],
      };
    }
  }
  return {
    note: "I don’t have a supported answer for that question in this demo. Try one of the suggested topics, or ask your dental practice about your care.",
    followUps: visit ? appointmentEducation(visit).suggestions.slice(0, 2) : overviewQuestions.slice(0, 2),
  };
}
