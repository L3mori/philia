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
        fontSize: size > 40 ? 14 : 12,
        borderRadius: 10,
      }}
      aria-hidden="true"
    >
      {mentor.monogram}
    </span>
  );
}
