import { MENTORS } from "@/lib/mentors";
import type { Lang, MentorId } from "@/lib/types";

export function PhilosopherAvatar({
  mentorId,
  size = 48,
}: {
  mentorId: MentorId;
  lang?: Lang;
  size?: number;
}) {
  const mentor = MENTORS[mentorId];
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        background: mentor.color,
        color: mentor.ink,
        fontSize: size > 40 ? 15 : 12,
        borderRadius: size > 40 ? 16 : 12,
      }}
      aria-hidden="true"
    >
      {mentor.monogram}
    </span>
  );
}
