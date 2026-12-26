"use client";

import type { ReactNode } from "react";

export function ManualOptions({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="manual-options mt-4">
      <summary>{title}</summary>
      <div className="mt-3 space-y-3">{children}</div>
    </details>
  );
}
