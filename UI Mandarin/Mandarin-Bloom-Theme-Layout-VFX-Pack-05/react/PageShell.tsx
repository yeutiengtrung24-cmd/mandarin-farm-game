import type { PropsWithChildren, ReactNode } from "react";

type PageShellProps = PropsWithChildren<{
  title?: string;
  eyebrow?: string;
  actions?: ReactNode;
  layout?: "dashboard" | "reader" | "focus" | "cards" | "calendar" | "story" | "profile" | "journey" | "quiz" | "writing" | "speaking" | "stats" | "festival";
}>;

export function PageShell({ title, eyebrow, actions, layout = "cards", children }: PageShellProps) {
  return (
    <main className="mb-page">
      {(title || eyebrow || actions) && (
        <header className="mb-section-heading">
          <div>
            {eyebrow && <p className="mb-muted">{eyebrow}</p>}
            {title && <h1>{title}</h1>}
          </div>
          {actions}
        </header>
      )}
      <section className={`mb-grid mb-layout-${layout}`}>{children}</section>
    </main>
  );
}
