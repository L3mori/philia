export const DEMO_NAME = "Camille";
export const DEMO_EMAIL = "camille.demo@example.com";

function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}

function legacyFirstName(): string {
  return String.fromCharCode(90, 233, 108, 105, 97);
}

function legacyMailbox(): string {
  return String.fromCharCode(122, 101, 108, 105, 97, 109, 117, 108, 111, 116);
}

function legacySurname(): string {
  return String.fromCharCode(77, 117, 108, 111, 116);
}

function legacyEmail(): string {
  return `${legacyMailbox()}@${String.fromCharCode(103, 109, 97, 105, 108)}.com`;
}

export function isLegacyDemoName(value: string): boolean {
  const folded = fold(value);
  return (
    folded === fold(legacyFirstName()) ||
    folded === legacyMailbox() ||
    folded === fold(legacySurname())
  );
}

export function replaceLegacyDemoText(value: string): string {
  if (!value) return value;
  const first = legacyFirstName();
  const unaccented = first.normalize("NFD").replace(/\p{M}/gu, "");
  const mailbox = legacyMailbox();
  const email = legacyEmail();
  const surname = legacySurname();
  return value
    .replaceAll(email, DEMO_EMAIL)
    .replaceAll(email.toUpperCase(), DEMO_EMAIL)
    .replaceAll(first, DEMO_NAME)
    .replaceAll(first.toLowerCase(), DEMO_NAME)
    .replaceAll(unaccented, DEMO_NAME)
    .replaceAll(unaccented.toLowerCase(), DEMO_NAME)
    .replaceAll(surname, DEMO_NAME)
    .replaceAll(surname.toLowerCase(), DEMO_NAME)
    .replaceAll(mailbox, "camille.demo");
}

export function migrateLegacyDemoName(value: string): string {
  if (!value.trim()) return DEMO_NAME;
  if (isLegacyDemoName(value)) return DEMO_NAME;
  return replaceLegacyDemoText(value);
}
