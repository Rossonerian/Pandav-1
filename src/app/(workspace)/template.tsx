import type { ReactNode } from "react";

/** Re-mounts on every workspace route change: 160ms fade + 4px rise (transform/opacity only). */
export default function WorkspaceTemplate({ children }: { children: ReactNode }) {
  return (
    <div className="animate-[page-in_160ms_cubic-bezier(0.2,0.8,0.2,1)_both] motion-reduce:animate-none">
      {children}
    </div>
  );
}
