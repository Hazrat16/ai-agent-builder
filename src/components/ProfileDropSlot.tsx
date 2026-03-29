import { useDroppable } from '@dnd-kit/core'
import type { AgentProfile } from '../types'

interface ProfileDropSlotProps {
  profile: AgentProfile | null
  onClear: () => void
}

export function ProfileDropSlot({ profile, onClear }: ProfileDropSlotProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'drop-profile',
    data: { type: 'drop-profile' } as const,
  })

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Base profile</h3>
        <span className="text-[10px] text-slate-600">One required persona</span>
      </div>
      <div
        ref={setNodeRef}
        className={[
          'rounded-xl border-2 border-dashed p-4 transition-colors',
          isOver ? 'border-cyan-400/50 bg-cyan-500/5' : 'border-[#2a3444] bg-[#0c1016]/60',
        ].join(' ')}
      >
        {profile ? (
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-cyan-100">{profile.name}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{profile.description}</p>
            </div>
            <button
              type="button"
              onClick={onClear}
              className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-slate-400 transition hover:bg-white/5 hover:text-slate-200"
            >
              Clear
            </button>
          </div>
        ) : (
          <p className="text-center text-sm text-slate-600">
            Drag a profile card here from the library, or click a profile to select it.
          </p>
        )}
      </div>
    </div>
  )
}
