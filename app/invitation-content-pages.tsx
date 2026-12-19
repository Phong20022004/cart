"use client";

import type { ReactNode } from "react";

type Props = { mode: "vertical"; paginate?: false; children: ReactNode };

export default function InvitationContentPages({ children }: Props) {
  return <div className="invitation-content-flow">{children}</div>;
}
