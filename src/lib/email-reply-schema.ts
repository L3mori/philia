import { z } from "zod";

export const emailReplyOutputSchema = z.object({
  subject: z.string(),
  body: z.string(),
});

export type EmailReplyOutput = z.infer<typeof emailReplyOutputSchema>;
