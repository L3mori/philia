import { z } from "zod";

export const dayPlanOutputSchema = z.object({
  blocks: z.array(
    z.object({
      start: z.string(),
      end: z.string(),
      title: z.string(),
      taskId: z.string().nullable().optional(),
      kind: z.enum(["task", "event"]).nullable().optional(),
    }),
  ),
  unscheduled: z.array(z.string()).nullable().optional(),
});

export type DayPlanOutput = z.infer<typeof dayPlanOutputSchema>;
