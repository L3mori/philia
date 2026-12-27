import { MENTORS } from "@/lib/mentors";
import type { Lang, MentorId } from "@/lib/types";

const PALETTES: Record<
  MentorId,
  { bg: string; wash: string; ink: string; accent: string }
> = {
  schopenhauer: { bg: "#e7e4f2", wash: "#cfc8e4", ink: "#3d3a58", accent: "#6d6794" },
  marcus: { bg: "#e4efe6", wash: "#c5dccb", ink: "#2f4a38", accent: "#5d8a68" },
  seneca: { bg: "#f6ead4", wash: "#ead3a8", ink: "#6a4a22", accent: "#c4893a" },
  beauvoir: { bg: "#f6e4ea", wash: "#ebc9d4", ink: "#6a3146", accent: "#c46b86" },
  camus: { bg: "#f8edd9", wash: "#efd7b0", ink: "#6a4b28", accent: "#d0893a" },
};

function Motif({ mentorId, ink, accent }: { mentorId: MentorId; ink: string; accent: string }) {
  if (mentorId === "schopenhauer") {
    return (
      <g fill="none" stroke={ink} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="20" cy="18.5" r="6.2" fill={accent} fillOpacity="0.18" />
        <path d="M14.2 18.5h11.6" />
        <circle cx="17.2" cy="18.5" r="2.1" />
        <circle cx="22.8" cy="18.5" r="2.1" />
        <path d="M16.4 27.4c1.2 1.4 6 1.4 7.2 0" />
      </g>
    );
  }
  if (mentorId === "marcus") {
    return (
      <g fill="none" stroke={ink} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12.5 24.5c2.2-6.8 12.8-6.8 15 0" fill={accent} fillOpacity="0.16" />
        <path d="M14 16.2c1.6-3.4 4-5 6-5s4.4 1.6 6 5" />
        <path d="M13.2 20.4c.4 4.6 2.8 7.4 6.8 7.4s6.4-2.8 6.8-7.4" />
        <path d="M17.4 22.2h5.2" />
      </g>
    );
  }
  if (mentorId === "seneca") {
    return (
      <g fill="none" stroke={ink} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 12.5h10l-3.4 7.2L25 27H15l3.4-7.3L15 12.5z" fill={accent} fillOpacity="0.18" />
        <path d="M17.2 16.4h5.6" />
        <path d="M17.6 23.4h4.8" />
      </g>
    );
  }
  if (mentorId === "beauvoir") {
    return (
      <g fill="none" stroke={ink} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13.5 14.2h13v13.2h-13z" fill={accent} fillOpacity="0.16" />
        <path d="M20 14.2v13.2" />
        <path d="M16 18.2h2.4M16 21.4h2.4M21.6 18.2H24M21.6 21.4H24" />
      </g>
    );
  }
  return (
    <g fill="none" stroke={ink} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="20" cy="19.5" r="5.2" fill={accent} fillOpacity="0.22" />
      <path d="M20 11.4v2.2M20 25.4v2.2M11.8 19.5H14M26 19.5h2.2M14.2 13.7l1.5 1.5M24.3 23.8l1.5 1.5M25.8 13.7l-1.5 1.5M15.7 23.8l-1.5 1.5" />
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
      title={mentor.monogram}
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
