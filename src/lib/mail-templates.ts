import type { CmsLead, MailTemplate } from "@/lib/cms-types";

/** Placeholders a template may use. They are filled in when a message is opened. */
export const templateFields = [
  { token: "{{firstName}}", meaning: "Lead's first name" },
  { token: "{{name}}", meaning: "Lead's full name" },
  { token: "{{company}}", meaning: "Lead's company" },
  { token: "{{projectType}}", meaning: "What they asked for" },
  { token: "{{bookingUrl}}", meaning: "Link to the booking page" },
  { token: "{{senderName}}", meaning: "Your name" },
] as const;

const stamp = "2026-01-01T00:00:00.000Z";

/** The starting set. Once anyone edits a template, the saved set replaces this. */
export function defaultMailTemplates(): MailTemplate[] {
  return [
    {
      id: "tpl_first_reply",
      name: "First reply",
      subject: "Your brief to Liminova Labs",
      body: [
        "Hi {{firstName}},",
        "",
        "Thank you for the brief about {{company}}. I have read it and I have a few questions before we scope it properly.",
        "",
        "Could we talk for 20 minutes this week? You can pick a time here: {{bookingUrl}}",
        "",
        "Best regards,",
        "{{senderName}}",
        "Liminova Labs",
      ].join("\n"),
      updatedAt: stamp,
    },
    {
      id: "tpl_after_call",
      name: "After the call",
      subject: "Next steps after our call",
      body: [
        "Hi {{firstName}},",
        "",
        "Thank you for your time today. As agreed, I will send a short scope note for {{company}} that lists what we will build, what we will not, and the timeline.",
        "",
        "If anything changes on your side in the meantime, reply to this email.",
        "",
        "Best regards,",
        "{{senderName}}",
        "Liminova Labs",
      ].join("\n"),
      updatedAt: stamp,
    },
    {
      id: "tpl_proposal",
      name: "Proposal sent",
      subject: "Proposal for {{company}}",
      body: [
        "Hi {{firstName}},",
        "",
        "The proposal for {{company}} is attached to my previous message. It covers the scope, the timeline and the price.",
        "",
        "I am happy to walk you through it on a call: {{bookingUrl}}",
        "",
        "Best regards,",
        "{{senderName}}",
        "Liminova Labs",
      ].join("\n"),
      updatedAt: stamp,
    },
    {
      id: "tpl_not_a_fit",
      name: "Not a fit right now",
      subject: "About your brief to Liminova Labs",
      body: [
        "Hi {{firstName}},",
        "",
        "Thank you for considering us for {{company}}. After reading the brief, I do not think we are the right team for this one, and I would rather say so now than waste your time.",
        "",
        "If the scope changes, or you have another project later, please write to us again.",
        "",
        "Best regards,",
        "{{senderName}}",
        "Liminova Labs",
      ].join("\n"),
      updatedAt: stamp,
    },
    {
      id: "tpl_cold_first",
      name: "Cold outreach: first mail",
      subject: "A question about {{company}}",
      body: [
        "Hi {{firstName}},",
        "",
        "I run a small software studio, Liminova Labs. I looked at {{company}} and had one idea I would like to share: [write the specific idea here].",
        "",
        "If that is useful, I can send a one-page outline. If not, tell me and I will not write again.",
        "",
        "Best regards,",
        "{{senderName}}",
        "Liminova Labs",
      ].join("\n"),
      updatedAt: stamp,
    },
    {
      id: "tpl_cold_second",
      name: "Cold outreach: second mail",
      subject: "Following up on {{company}}",
      body: [
        "Hi {{firstName}},",
        "",
        "I wrote last week about {{company}} and wanted to check once more. If now is not the right time, no reply is needed and I will leave it there.",
        "",
        "If you would like to talk it through, you can pick a time here: {{bookingUrl}}",
        "",
        "Best regards,",
        "{{senderName}}",
        "Liminova Labs",
      ].join("\n"),
      updatedAt: stamp,
    },
  ];
}

export function fillTemplate(
  text: string,
  lead: Pick<CmsLead, "name" | "company" | "projectType">,
  extras: { senderName: string; bookingUrl: string },
) {
  const values: Record<string, string> = {
    firstName: lead.name.trim().split(/\s+/)[0] || "there",
    name: lead.name.trim(),
    company: lead.company.trim() || "your project",
    projectType: lead.projectType,
    bookingUrl: extras.bookingUrl,
    senderName: extras.senderName,
  };
  return text.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, key: string) => values[key] ?? match);
}
