import { EntitySchema } from "typeorm";
import type { MailLog } from "@eset/shared/types/mail";

export * from "@eset/shared/types/mail";

export const MailLogEntity = new EntitySchema<MailLog>({
  name: "MailLog",
  tableName: "email_mail_log",
  columns: {
    id: { type: "uuid", primary: true, generated: "uuid" },
    recipients: { type: "smallint", default: 1 },
    sentAt: { type: "timestamptz", name: "sent_at", default: () => "now()" },
  },
  indices: [{ name: "idx_email_mail_log_sent", columns: ["sentAt"] }],
});
