import { useDroppable } from "@dnd-kit/core";
import type { AgentProfile } from "../types";

interface ProfileDropSlotProps {
  profile: AgentProfile | null;
  onClear: () => void;
}

export const ProfileDropSlot = ({
  profile,
  onClear,
}: ProfileDropSlotProps) => {
  const { setNodeRef, isOver } = useDroppable({
    id: "drop-profile",
    data: { type: "drop-profile" } as const,
  });

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-app-label">
          Base profile
        </h3>
        <span className="text-[10px] text-app-hint">One required persona</span>
      </div>
      <div
        ref={setNodeRef}
        className={[
          "rounded-xl border-2 border-dashed p-4 transition-colors",
          isOver
            ? "border-app-drop-active-border bg-app-drop-active"
            : "border-app-drop-idle-border bg-app-drop-idle",
        ].join(" ")}
      >
        {profile ? (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-app-cyan-heading">{profile.name}</p>
              <p className="mt-1 text-sm leading-relaxed text-app-muted">
                {profile.description}
              </p>
            </div>
            <button
              type="button"
              onClick={onClear}
              className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-app-faint transition hover:bg-app-clear-hover-bg hover:text-app-clear-hover-fg"
            >
              Clear
            </button>
          </div>
        ) : (
          <p className="text-center text-sm text-app-empty">
            Drag a profile card here from the library, or click a profile to
            select it.
          </p>
        )}
      </div>
    </div>
  );
};
