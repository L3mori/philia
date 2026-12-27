import type { LucideIcon, LucideProps } from "lucide-react";

export function Icon({
  icon: Glyph,
  size = 22,
  active = false,
  className = "",
  ...props
}: {
  icon: LucideIcon;
  size?: number;
  active?: boolean;
  className?: string;
} & Omit<LucideProps, "size" | "ref">) {
  return (
    <Glyph
      size={size}
      strokeWidth={1.75}
      absoluteStrokeWidth
      fill={active ? "currentColor" : "none"}
      fillOpacity={active ? 0.18 : 0}
      className={className}
      aria-hidden="true"
      {...props}
    />
  );
}
