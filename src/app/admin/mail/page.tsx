import MailTemplates from "@/components/admin/MailTemplates";
import { getMailTemplates } from "@/lib/cms";
import { requireArea } from "@/lib/guard";
import { mailConfigured } from "@/lib/mail";

export default async function AdminMailPage() {
  await requireArea("leads");
  return (
    <MailTemplates
      initialTemplates={await getMailTemplates()}
      mailReady={mailConfigured()}
      mailbox={process.env.EMAIL_USER ?? ""}
    />
  );
}
