import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={`card p-4 ${className}`}>{children}</section>;
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="section-label">{children}</h2>;
}

export function PrimaryButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={`btn btn-primary ${className}`} {...props}>
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={`btn btn-ghost ${className}`} {...props}>
      {children}
    </button>
  );
}

export function SoftButton({
  tone = "sage",
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "sage" | "blush" | "butter" | "lavender";
}) {
  return (
    <button className={`btn btn-${tone} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function QuoteText({
  text,
  lang,
}: {
  text: string;
  lang: "fr" | "en";
}) {
  const pretty = lang === "fr" ? text.replace(/ : /g, "\u00A0: ") : text;
  return lang === "fr" ? (
    <>
      «&nbsp;{pretty}&nbsp;»
    </>
  ) : (
    <>
      “{pretty}”
    </>
  );
}

export function GoldButton({
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={`btn btn-gold ${className}`} {...props}>
      {children}
    </button>
  );
}
