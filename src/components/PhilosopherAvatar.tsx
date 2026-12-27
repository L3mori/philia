import { MENTORS } from "@/lib/mentors";
import type { Lang, MentorId } from "@/lib/types";

const PALETTES: Record<
  MentorId,
  { bg: string; wash: string; ink: string; accent: string }
> = {
  existentialist: { bg: "#f6e4ea", wash: "#ebc9d4", ink: "#6a3146", accent: "#c46b86" },
  absurdist: { bg: "#f8edd9", wash: "#efd7b0", ink: "#6a4b28", accent: "#d0893a" },
  stoic: { bg: "#e4efe6", wash: "#c5dccb", ink: "#2f4a38", accent: "#5d8a68" },
  nihilist: { bg: "#e7e4f2", wash: "#cfc8e4", ink: "#3d3a58", accent: "#6d6794" },
  epicurean: { bg: "#f6ead4", wash: "#ead3a8", ink: "#6a4a22", accent: "#c4893a" },
};

function Motif({ mentorId, ink, accent }: { mentorId: MentorId; ink: string; accent: string }) {
  if (mentorId === "existentialist") {
    return (
      <g fill="none" stroke={ink} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="20" cy="20" r="8.2" fill={accent} fillOpacity="0.16" />
        <path d="M20 13.2v3.2M20 23.6v3.2M13.2 20h3.2M23.6 20h3.2" />
        <path d="M20 20l4.4-3.2" />
      </g>
    );
  }
  if (mentorId === "absurdist") {
    return (
      <g fill="none" stroke={ink} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="20" cy="19.5" r="6.4" fill={accent} fillOpacity="0.2" />
        <path d="M16.6 21.2c1.1 1.6 5.7 1.6 6.8 0" />
        <path d="M17.4 17.4h.1M22.6 17.4h.1" />
        <path d="M20 10.8v1.8M12.4 19.5h1.8M25.8 19.5h1.8" />
      </g>
    );
  }
  if (mentorId === "stoic") {
    return (
      <g fill="none" stroke={ink} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 27.2h14" />
        <path d="M15.2 27.2V16.4h9.6v10.8" fill={accent} fillOpacity="0.16" />
        <path d="M13.6 16.4h12.8L20 11.6 13.6 16.4z" />
      </g>
    );
  }
  if (mentorId === "nihilist") {
    return (
      <g fill="none" stroke={ink} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="20" cy="20" r="8" fill={accent} fillOpacity="0.14" />
        <path d="M14.8 20h10.4" />
      </g>
    );
  }
  return (
    <g fill="none" stroke={ink} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 27.4c-4.8-3.2-7.2-6.4-7.2-9.4A4.4 4.4 0 0 1 20 15a4.4 4.4 0 0 1 7.2 3c0 3-2.4 6.2-7.2 9.4z" fill={accent} fillOpacity="0.18" />
      <path d="M20 15.2c0-2.4 1.4-4.2 3.2-4.8" />
    </g>
  );
}

export function PhilosopherAvatar({
  mentorId,
  size = 48,
}: {
  mentorId: MentorId;
  lang?: Lang;
  size?: number;
}) {
  const palette = PALETTES[mentorId];
  const mentor = MENTORS[mentorId];
  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        background: `linear-gradient(160deg, ${palette.bg}, ${palette.wash})`,
        color: palette.ink,
        borderRadius: Math.max(14, Math.round(size * 0.34)),
      }}
      aria-hidden="true"
      title={mentor.short.fr}
    >
      <svg viewBox="0 0 40 40" width={size} height={size} role="presentation">
        <Motif mentorId={mentorId} ink={palette.ink} accent={palette.accent} />
      </svg>
    </span>
  );
}

export function philosopherPalette(mentorId: MentorId) {
  return PALETTES[mentorId];
}
