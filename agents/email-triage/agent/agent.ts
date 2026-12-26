import { createGateway } from "ai";
import { defineAgent, defineDynamic } from "eve";

const TRIAGE_MODEL_ID = "google/gemini-2.5-flash-lite";

function gatewayApiKey(): string | undefined {
  const apiKey = process.env.AI_GATEWAY_API_KEY?.trim();
  return apiKey ? apiKey : undefined;
}

export default defineAgent({
  // Resolve at runtime so a present AI_GATEWAY_API_KEY is used instead of Vercel OIDC.
  model: defineDynamic(() => {
    const apiKey = gatewayApiKey();
    if (!apiKey) return TRIAGE_MODEL_ID;
    return createGateway({ apiKey })(TRIAGE_MODEL_ID);
  }),
  defaultTools: false,
  reasoning: "medium",
});
