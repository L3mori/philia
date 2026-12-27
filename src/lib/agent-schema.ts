import { z } from "zod";

const taskPrioritySchema = z.enum(["high", "medium", "low"]);

export const agentActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("add_task"),
    title: z.string(),
    priority: taskPrioritySchema.nullable().optional(),
    due: z.string().nullable().optional(),
  }),
  z.object({
    type: z.literal("complete_task"),
    id: z.string().nullable().optional(),
    titleMatch: z.string().nullable().optional(),
  }),
  z.object({
    type: z.literal("delete_task"),
    id: z.string().nullable().optional(),
    titleMatch: z.string().nullable().optional(),
  }),
  z.object({
    type: z.literal("draft_email"),
    to: z.string().nullable().optional(),
    subject: z.string(),
    body: z.string(),
  }),
  z.object({
    type: z.literal("daily_plan"),
    title: z.string(),
    blocks: z.array(
      z.object({
        time: z.string(),
        label: z.string(),
        note: z.string().nullable().optional(),
      }),
    ),
  }),
]);

export const agentOutputSchema = z.object({
  reply: z.string(),
  actions: z.array(agentActionSchema).max(6),
});

export type AgentModelOutput = z.infer<typeof agentOutputSchema>;
