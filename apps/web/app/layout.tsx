import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./configurator.css";
import "./authority-card.css";
import "./agent-stage.css";
import "./observer.css";
import "./taskfence-connection-overview.css";
import "./operator-notification-center.css";

export const metadata: Metadata = {
  title: "TaskFence Ai | User-Controlled Agentic Autonomy",
  description:
    "Give Ai assistants useful power inside limits you can see, approve, audit, and revoke.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
