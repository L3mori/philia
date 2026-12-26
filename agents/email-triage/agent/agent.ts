import { defineAgent } from "eve";

export default defineAgent({
  model: "google/gemini-helium",
  defaultTools: false,
  reasoning: "medium",
});
