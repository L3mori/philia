import { defineTool } from "eve/tools";
import { z } from "zod";
import { splitMailbox } from "../lib/mailbox";

export default defineTool({
  description:
    "Parse pasted emails, forwarded threads, or raw .eml/.txt content into separate messages with from, subject, date, and body.",
  inputSchema: z.object({
    raw: z.string().min(1).describe("The full pasted or uploaded mailbox text."),
  }),
  outputSchema: z.object({
    count: z.number().int(),
    messages: z.array(
      z.object({
        from: z.string(),
        subject: z.string(),
        date: z.string(),
        body: z.string(),
      }),
    ),
  }),
  execute({ raw }) {
    const messages = splitMailbox(raw).map((message) => ({
      ...message,
      body: message.body.slice(0, 4000),
    }));
    return { count: messages.length, messages };
  },
});
