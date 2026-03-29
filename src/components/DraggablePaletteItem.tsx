import { useDraggable } from '@dnd-kit/core'
import type { DragPayload } from '../types'

type PaletteKind = Extract<
  DragPayload,
  { type: 'library-profile' | 'library-skill' | 'library-layer' }
>['type']

interface DraggablePaletteItemProps {
  id: string
  data: DragPayload
  kind: PaletteKind
  title: string
  subtitle?: string
  disabled?: boolean
  onActivate?: () => void
}

const kindStyles: Record<
  PaletteKind,
  { border: string; chip: string; ring: string }
> = {
  'library-profile': {
    border: 'border-cyan-500/35 hover:border-cyan-400/55',
    chip: 'bg-cyan-500/15 text-cyan-200',
    ring: 'ring-cyan-400/40',
  },
  'library-skill': {
    border: 'border-violet-500/35 hover:border-violet-400/55',
    chip: 'bg-violet-500/15 text-violet-200',
    ring: 'ring-violet-400/40',
  },
  'library-layer': {
    border: 'border-amber-500/35 hover:border-amber-400/55',
    chip: 'bg-amber-500/15 text-amber-200',
    ring: 'ring-amber-400/40',
  },
}

export function DraggablePaletteItem({
  id,
  data,
  kind,
  title,
  subtitle,
  disabled,
  onActivate,
}: DraggablePaletteItemProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id,
    data,
    disabled,
  })

  const style = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
      }
    : undefined

  const s = kindStyles[kind]

  return (
    <button
      type="button"
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={(e) => {
        if (disabled) return
        e.preventDefault()
        onActivate?.()
      }}
      className={[
        'w-full rounded-xl border bg-[#161d27]/90 px-3 py-2.5 text-left text-sm transition',
        'shadow-sm backdrop-blur-sm focus:outline-none focus-visible:ring-2',
        s.border,
        s.ring,
        disabled ? 'cursor-not-allowed opacity-45' : 'cursor-grab active:cursor-grabbing',
        isDragging ? 'opacity-40' : 'opacity-100',
      ].join(' ')}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-medium text-slate-100">{title}</span>
        {subtitle ? (
          <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase ${s.chip}`}>
            {subtitle}
          </span>
        ) : null}
      </div>
      <p className="mt-1 text-[11px] text-slate-500">Drag to canvas or click to add</p>
    </button>
  )
}
