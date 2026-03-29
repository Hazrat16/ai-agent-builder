import { useDraggable } from "@dnd-kit/core";
import type { DragPayload } from "../types";

type PaletteKind = Extract<
  DragPayload,
  { type: "library-profile" | "library-skill" | "library-layer" }
>["type"];

interface DraggablePaletteItemProps {
  id: string;
  data: DragPayload;
  kind: PaletteKind;
  title: string;
  subtitle?: string;
  disabled?: boolean;
  onActivate?: () => void;
}

/** Palette chrome is driven by CSS variables in `index.css` (:root / html.dark). */
const kindStyles: Record<
  PaletteKind,
  { border: string; chip: string; ring: string }
> = {
  "library-profile": {
    border:
      "border-[color:var(--palette-profile-border)] hover:border-[color:var(--palette-profile-border-hover)]",
    chip: "bg-[var(--palette-profile-chip-bg)] text-[var(--palette-profile-chip-fg)]",
    ring: "ring-[var(--palette-profile-ring)]",
  },
  "library-skill": {
    border:
      "border-[color:var(--palette-skill-border)] hover:border-[color:var(--palette-skill-border-hover)]",
    chip: "bg-[var(--palette-skill-chip-bg)] text-[var(--palette-skill-chip-fg)]",
    ring: "ring-[var(--palette-skill-ring)]",
  },
  "library-layer": {
    border:
      "border-[color:var(--palette-layer-border)] hover:border-[color:var(--palette-layer-border-hover)]",
    chip: "bg-[var(--palette-layer-chip-bg)] text-[var(--palette-layer-chip-fg)]",
    ring: "ring-[var(--palette-layer-ring)]",
  },
};

export const DraggablePaletteItem = ({
  id,
  data,
  kind,
  title,
  subtitle,
  disabled,
  onActivate,
}: DraggablePaletteItemProps) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id,
      data,
      disabled,
    });

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined;

  const s = kindStyles[kind];

  return (
    <button
      type="button"
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={(e) => {
        if (disabled) return;
        e.preventDefault();
        onActivate?.();
      }}
      className={[
        "w-full rounded-xl border bg-app-palette px-3 py-2.5 text-left text-sm shadow-sm backdrop-blur-sm transition focus:outline-none focus-visible:ring-2",
        s.border,
        s.ring,
        disabled
          ? "cursor-not-allowed opacity-45"
          : "cursor-grab active:cursor-grabbing",
        isDragging ? "opacity-40" : "opacity-100",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-medium text-app-fg">{title}</span>
        {subtitle ? (
          <span
            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${s.chip}`}
          >
            {subtitle}
          </span>
        ) : null}
      </div>
      <p className="mt-1 text-[11px] text-app-faint">
        Drag to canvas or click to add
      </p>
    </button>
  );
};
