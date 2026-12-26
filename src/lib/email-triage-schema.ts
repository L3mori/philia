import { z } from "zod";

export const emailTriageOutputSchema = z.object({
  emails: z.array(
    z.object({
      from: z.string(),
      subject: z.string(),
      category: z.enum(["urgent", "studies", "personal", "noise"]),
      summary: z.string(),
      deadline: z.string(),
      nextStep: z.string(),
      suggestedReply: z.string(),
      suggestedEvent: z
        .object({
          title: z.string(),
          date: z.string(),
          time: z.string(),
          notes: z.string(),
          kind: z.enum(["event", "exam", "deadline"]),
        })
        .nullable(),
      maxim: z.string(),
    }),
  ),
});

export type EmailTriageOutput = z.infer<typeof emailTriageOutputSchema>;
