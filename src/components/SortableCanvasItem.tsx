import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { DragPayload } from '../types'

interface SortableCanvasItemProps {
  id: string
  data: Extract<DragPayload, { type: 'sort-skill' | 'sort-layer' }>
  title: string
  subtitle?: string
  accent: 'violet' | 'amber'
  onRemove: () => void
}

const accents = {
  violet: {
    border: 'border-violet-500/30',
    chip: 'bg-violet-500/12 text-violet-200',
    btn: 'text-violet-300 hover:bg-violet-500/15',
  },
  amber: {
    border: 'border-amber-500/30',
    chip: 'bg-amber-500/12 text-amber-200',
    btn: 'text-amber-300 hover:bg-amber-500/15',
  },
} as const

export function SortableCanvasItem({
  id,
  data,
  title,
  subtitle,
  accent,
  onRemove,
}: SortableCanvasItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    data,
  })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  const a = accents[accent]

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={[
        'flex items-center gap-3 rounded-lg border bg-[#121822]/95 px-3 py-2',
        a.border,
        isDragging ? 'z-10 opacity-90 shadow-lg ring-2 ring-cyan-400/25' : '',
      ].join(' ')}
    >
      <button
        type="button"
        className="cursor-grab touch-none rounded p-1 text-slate-500 hover:bg-white/5 active:cursor-grabbing"
        aria-label="Reorder"
        {...attributes}
        {...listeners}
      >
        <GripIcon />
      </button>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-slate-100">{title}</div>
        {subtitle ? (
          <span className={`mt-0.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${a.chip}`}>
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
  )
}

function GripIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M9 5h2v2H9V5zm4 0h2v2h-2V5zM9 9h2v2H9V9zm4 0h2v2h-2V9zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2zm-4 4h2v2H9v-2zm4 0h2v2h-2v-2z" />
    </svg>
  )
}
