const ACTION_NAMES = ["add_task", "complete_task", "delete_task", "daily_plan", "draft_email"] as const;

const ACTION_LINE = new RegExp(
  String.raw`^\s*(?:[-*]\s*)?(?:${ACTION_NAMES.join("|")})\b\s*(?:[:：=\-]|[\(\{]).*$`,
  "i",
);

const ACTION_INLINE = new RegExp(
  String.raw`(?:^|\n)\s*(?:${ACTION_NAMES.join("|")})\b\s*(?:[:：=\-]|[\(\{])[^\n]*`,
  "gi",
);

const ACTION_CALL = new RegExp(
  String.raw`\b(?:${ACTION_NAMES.join("|")})\s*\([\s\S]*?\)`,
  "gi",
);

function looksLikeInternalJson(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return false;
  return /"(?:type|reply|actions|add_task|complete_task|delete_task|daily_plan|draft_email|subject|body)"/.test(
    trimmed,
  );
}

function stripFencedBlocks(text: string): string {
  return text.replace(/```[\s\S]*?```/g, (block) => (looksLikeInternalJson(block.replace(/```(?:json)?/gi, "")) ? "" : block));
}

function stripJsonBlobs(text: string): string {
  let result = "";
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char !== "{" && char !== "[") {
      result += char;
      continue;
    }
    const close = char === "{" ? "}" : "]";
    let depth = 0;
    let end = index;
    for (; end < text.length; end += 1) {
      if (text[end] === char) depth += 1;
      if (text[end] === close) {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    const block = text.slice(index, Math.min(end + 1, text.length));
    if (looksLikeInternalJson(block)) {
      index = end;
      continue;
    }
    result += char;
  }
  return result;
}

export function cleanHumanText(value: string): string {
  let text = value.replace(/\r\n/g, "\n");
  text = stripFencedBlocks(text);
  text = text.replace(ACTION_CALL, "");
  text = text.replace(ACTION_INLINE, "");
  text = stripJsonBlobs(text);
  text = text
    .split("\n")
    .filter((line) => !ACTION_LINE.test(line) && !looksLikeInternalJson(line) && !/^[\]\}]+,?$/.test(line.trim()))
    .join("\n");
  text = text.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return text;
}

export function cleanHumanTextOrFallback(value: string, fallback: string): string {
  return cleanHumanText(value) || cleanHumanText(fallback) || fallback.trim();
}
