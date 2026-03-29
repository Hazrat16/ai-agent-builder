import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { DragPayload } from "../types";

interface SortableCanvasItemProps {
  id: string;
  data: Extract<DragPayload, { type: "sort-skill" | "sort-layer" }>;
  title: string;
  subtitle?: string;
  accent: "violet" | "amber";
  onRemove: () => void;
}

/** Accent colors from CSS variables in `index.css`. */
const accents = {
  violet: {
    border: "border-[color:var(--accent-violet-border)]",
    chip: "bg-[var(--accent-violet-chip-bg)] text-[var(--accent-violet-chip-fg)]",
    btn: "text-[color:var(--accent-violet-btn)] hover:bg-[var(--accent-violet-btn-hover)]",
  },
  amber: {
    border: "border-[color:var(--accent-amber-border)]",
    chip: "bg-[var(--accent-amber-chip-bg)] text-[var(--accent-amber-chip-fg)]",
    btn: "text-[color:var(--accent-amber-btn)] hover:bg-[var(--accent-amber-btn-hover)]",
  },
} as const;

export const SortableCanvasItem = ({
  id,
  data,
  title,
  subtitle,
  accent,
  onRemove,
}: SortableCanvasItemProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id,
      data,
    });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const a = accents[accent];

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        "flex items-center gap-3 rounded-lg border bg-app-sortable px-3 py-2 shadow-app-sortable",
        a.border,
        isDragging ? "z-10 opacity-90 shadow-lg ring-2 ring-cyan-400/25" : "",
      ].join(" ")}
    >
      <button
        type="button"
        className="cursor-grab touch-none rounded p-1 text-app-faint hover:bg-app-grip-hover active:cursor-grabbing"
        aria-label="Reorder"
        {...attributes}
        {...listeners}
      >
        <GripIcon />
      </button>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-app-fg">{title}</div>
        {subtitle ? (
          <span
            className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${a.chip}`}
          >
            {subtitle}
          </span>
        ) : null}
      </div>
      <button
        type="button"
        onClick={onRemove}
        className={`rounded-md px-2 py-1 text-xs font-medium transition ${a.btn}`}
      >
        Remove
      </button>
    </div>
  );
};

const GripIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden
  >
    <path d="M9 5h2v2H9V5zm4 0h2v2h-2V5zM9 9h2v2H9V9zm4 0h2v2h-2V9zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2z" />
  </svg>
);
