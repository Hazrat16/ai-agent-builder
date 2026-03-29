import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { useAgentCatalog } from './hooks/useAgentCatalog'
import { useSavedAgents } from './hooks/useSavedAgents'
import { handleAgentDragEnd } from './drag/handleAgentDragEnd'
import { DraggablePaletteItem } from './components/DraggablePaletteItem'
import { SortableCanvasItem } from './components/SortableCanvasItem'
import { DropCanvasSection } from './components/DropCanvasSection'
import { ProfileDropSlot } from './components/ProfileDropSlot'
import { AI_PROVIDERS } from './constants'
import type { AgentData, DragPayload, SavedAgent, Skill, Layer, AgentProfile } from './types'

function useSessionSeconds() {
  const [sessionTime, setSessionTime] = useState(0)
  useEffect(() => {
    const interval = setInterval(() => setSessionTime((t) => t + 1), 1000)
    return () => clearInterval(interval)
  }, [])
  return sessionTime
}

function useAnalyticsHeartbeat(agentName: string) {
  const nameRef = useRef(agentName)
  useEffect(() => {
    nameRef.current = agentName
  }, [agentName])

  useEffect(() => {
    const interval = setInterval(() => {
      const n = nameRef.current
      if (n !== '') {
        console.log(`[Analytics Heartbeat] User is working on agent named: "${n}"`)
      } else {
        console.log(`[Analytics Heartbeat] User is working on an unnamed agent draft...`)
      }
    }, 8000)
    return () => clearInterval(interval)
  }, [])
}

type OverlayInfo = { title: string; subtitle?: string; tone: 'cyan' | 'violet' | 'amber' }

export function AgentStudio() {
  const { data, loading, error, refetch } = useAgentCatalog()
  const { savedAgents, clearAll, removeAt, appendAgent } = useSavedAgents()
  const sessionTime = useSessionSeconds()

  const [selectedProfile, setSelectedProfile] = useState('')
  const [selectedSkills, setSelectedSkills] = useState<string[]>([])
  const [selectedLayers, setSelectedLayers] = useState<string[]>([])
  const [agentName, setAgentName] = useState('')
  const [selectedProvider, setSelectedProvider] = useState('')

  const [overlay, setOverlay] = useState<OverlayInfo | null>(null)

  useAnalyticsHeartbeat(agentName)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
  )

  const profileEntity = useMemo(() => {
    if (!data || !selectedProfile) return null
    return data.agentProfiles.find((p) => p.id === selectedProfile) ?? null
  }, [data, selectedProfile])

  const availableSkills = useMemo(() => {
    if (!data) return []
    return data.skills.filter((s) => !selectedSkills.includes(s.id))
  }, [data, selectedSkills])

  const availableLayers = useMemo(() => {
    if (!data) return []
    return data.layers.filter((l) => !selectedLayers.includes(l.id))
  }, [data, selectedLayers])

  const skillIdsForSortable = useMemo(
    () => selectedSkills.map((id) => `skill-${id}`),
    [selectedSkills],
  )
  const layerIdsForSortable = useMemo(
    () => selectedLayers.map((id) => `layer-${id}`),
    [selectedLayers],
  )

  const onDragStart = useCallback(
    (event: DragStartEvent) => {
      const payload = event.active.data.current as DragPayload | undefined
      if (!payload) return
      if (payload.type === 'library-profile') {
        const p = data?.agentProfiles.find((x) => x.id === payload.profileId)
        setOverlay({
          title: p?.name ?? 'Profile',
          subtitle: 'Profile',
          tone: 'cyan',
        })
        return
      }
      if (payload.type === 'library-skill' || payload.type === 'sort-skill') {
        const s = data?.skills.find((x) => x.id === payload.skillId)
        setOverlay({
          title: s?.name ?? 'Skill',
          subtitle: s?.category,
          tone: 'violet',
        })
        return
      }
      if (payload.type === 'library-layer' || payload.type === 'sort-layer') {
        const l = data?.layers.find((x) => x.id === payload.layerId)
        setOverlay({
          title: l?.name ?? 'Layer',
          subtitle: l?.type,
          tone: 'amber',
        })
      }
    },
    [data],
  )

  const onDragEnd = useCallback(
    (event: DragEndEvent) => {
      setOverlay(null)
      handleAgentDragEnd(event, {
        setSelectedProfile,
        setSelectedSkills,
        setSelectedLayers,
      })
    },
    [],
  )

  const onDragCancel = useCallback(() => setOverlay(null), [])

  const handleSaveAgent = () => {
    if (!agentName.trim()) {
      alert('Please enter a name for your agent.')
      return
    }
    const newAgent: SavedAgent = {
      id: crypto.randomUUID(),
      name: agentName.trim(),
      profileId: selectedProfile,
      skillIds: selectedSkills,
      layerIds: selectedLayers,
      provider: selectedProvider || undefined,
    }
    appendAgent(newAgent)
    setAgentName('')
    alert(`Agent "${newAgent.name}" saved successfully!`)
  }

  const handleLoadAgent = (agent: SavedAgent) => {
    setSelectedProfile(agent.profileId || '')
    setSelectedSkills(agent.skillIds || [])
    setSelectedLayers([...(agent.layerIds || [])])
    setAgentName(agent.name)
    setSelectedProvider(agent.provider || '')
  }

  const resolveSkill = (id: string, catalog: AgentData | null): Skill | undefined =>
    catalog?.skills.find((s) => s.id === id)
  const resolveLayer = (id: string, catalog: AgentData | null): Layer | undefined =>
    catalog?.layers.find((l) => l.id === id)

  return (
    <div className="min-h-screen text-slate-100">
      <header className="border-b border-[#2a3444]/80 bg-[#0f1419]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400/90">
                AI Agent Profile Builder
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Compose your agent
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
                Drag profiles, skills, and personality layers onto the canvas. Reorder stacks, pick a
                provider, and save presets locally.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void refetch()}
                disabled={loading}
                className="inline-flex items-center justify-center rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-[#0a1628] shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? 'Loading…' : 'Reload catalog'}
              </button>
              <span className="rounded-lg border border-[#2a3444] bg-[#161d27] px-3 py-2 text-xs text-slate-500">
                Session <span className="font-mono text-slate-300">{sessionTime}s</span>
              </span>
            </div>
          </div>
          <CvStrip />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {error ? (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            {error}
          </div>
        ) : null}

        {loading && !data ? (
          <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/5 px-6 py-16 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
            <p className="mt-4 text-sm text-cyan-100/90">Loading agent catalog…</p>
            <p className="mt-1 text-xs text-slate-500">Simulated network delay (1–3s)</p>
          </div>
        ) : null}

        {data ? (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onDragCancel={onDragCancel}
          >
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
              <LibraryColumn
                data={data}
                availableSkills={availableSkills}
                availableLayers={availableLayers}
                onPickProfile={setSelectedProfile}
                onPickSkill={(id) =>
                  setSelectedSkills((prev) => (prev.includes(id) ? prev : [...prev, id]))
                }
                onPickLayer={(id) =>
                  setSelectedLayers((prev) => (prev.includes(id) ? prev : [...prev, id]))
                }
              />

              <section className="space-y-6 rounded-2xl border border-[#2a3444] bg-[#121822]/40 p-5 shadow-xl shadow-black/20 backdrop-blur-sm sm:p-6">
                <div>
                  <h2 className="text-lg font-semibold text-white">Canvas</h2>
                  <p className="text-sm text-slate-500">Drop targets for your configuration</p>
                </div>

                <ProfileDropSlot
                  profile={profileEntity}
                  onClear={() => setSelectedProfile('')}
                />

                <DropCanvasSection
                  id="drop-skills"
                  dropData={{ type: 'drop-skills' }}
                  title="Skills stack"
                  hint="Order matters for priority"
                  emptyLabel="Drop skills here or click items in the library."
                  itemIds={skillIdsForSortable}
                >
                  {selectedSkills.map((skillId) => {
                    const skill = resolveSkill(skillId, data)
                    return (
                      <SortableCanvasItem
                        key={skillId}
                        id={`skill-${skillId}`}
                        data={{ type: 'sort-skill', skillId }}
                        title={skill?.name ?? skillId}
                        subtitle={skill?.category}
                        accent="violet"
                        onRemove={() =>
                          setSelectedSkills((prev) => prev.filter((x) => x !== skillId))
                        }
                      />
                    )
                  })}
                </DropCanvasSection>

                <DropCanvasSection
                  id="drop-layers"
                  dropData={{ type: 'drop-layers' }}
                  title="Personality layers"
                  hint="Stack reasoning & tone"
                  emptyLabel="Drop layers here. Reorder with the handle."
                  itemIds={layerIdsForSortable}
                >
                  {selectedLayers.map((layerId) => {
                    const layer = resolveLayer(layerId, data)
                    return (
                      <SortableCanvasItem
                        key={layerId}
                        id={`layer-${layerId}`}
                        data={{ type: 'sort-layer', layerId }}
                        title={layer?.name ?? layerId}
                        subtitle={layer?.type}
                        accent="amber"
                        onRemove={() =>
                          setSelectedLayers((prev) => prev.filter((x) => x !== layerId))
                        }
                      />
                    )
                  })}
                </DropCanvasSection>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    AI provider
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {AI_PROVIDERS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setSelectedProvider((cur) => (cur === p ? '' : p))}
                        className={[
                          'rounded-full border px-3 py-1.5 text-xs font-medium transition',
                          selectedProvider === p
                            ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-100'
                            : 'border-[#2a3444] text-slate-400 hover:border-slate-500 hover:text-slate-200',
                        ].join(' ')}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[#2a3444] pt-5">
                  <h3 className="text-sm font-semibold text-white">Save preset</h3>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      placeholder="Agent display name…"
                      value={agentName}
                      onChange={(e) => setAgentName(e.target.value)}
                      className="min-h-11 flex-1 rounded-xl border border-[#2a3444] bg-[#0c1016] px-4 text-sm text-slate-100 placeholder:text-slate-600 focus:border-cyan-500/50 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
                    />
                    <button
                      type="button"
                      onClick={handleSaveAgent}
                      className="min-h-11 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 px-5 text-sm font-semibold text-[#0a1628] shadow-lg shadow-cyan-500/15 transition hover:brightness-110"
                    >
                      Save agent
                    </button>
                  </div>
                </div>
              </section>
            </div>

            <DragOverlay dropAnimation={null}>
              {overlay ? <OverlayCard {...overlay} /> : null}
            </DragOverlay>
          </DndContext>
        ) : null}

        {savedAgents.length > 0 && data ? (
          <SavedAgentsGrid
            data={data}
            agents={savedAgents}
            onLoad={handleLoadAgent}
            onDelete={removeAt}
            onClearAll={() => {
              if (confirm('Are you sure you want to clear all saved agents?')) clearAll()
            }}
          />
        ) : null}
      </main>
    </div>
  )
}

function OverlayCard({ title, subtitle, tone }: OverlayInfo) {
  const ring =
    tone === 'cyan'
      ? 'border-cyan-400/50 shadow-cyan-500/20'
      : tone === 'violet'
        ? 'border-violet-400/50 shadow-violet-500/20'
        : 'border-amber-400/50 shadow-amber-500/20'
  return (
    <div
      className={`max-w-xs cursor-grabbing rounded-xl border-2 bg-[#161d27] px-4 py-3 shadow-2xl ${ring}`}
    >
      <p className="font-semibold text-white">{title}</p>
      {subtitle ? <p className="mt-0.5 text-xs uppercase text-slate-500">{subtitle}</p> : null}
    </div>
  )
}

function CvStrip() {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-[#2a3444] bg-gradient-to-r from-[#161d27] to-[#121a24] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Candidate</p>
        <p className="text-sm text-slate-300">
          CV (PDF) — replace <code className="rounded bg-black/30 px-1 text-cyan-300">public/cv.pdf</code> with
          yours for the submission.
        </p>
      </div>
      <a
        href="/cv.pdf"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex shrink-0 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
      >
        Open CV
      </a>
    </div>
  )
}

interface LibraryColumnProps {
  data: AgentData
  availableSkills: Skill[]
  availableLayers: Layer[]
  onPickProfile: (id: string) => void
  onPickSkill: (id: string) => void
  onPickLayer: (id: string) => void
}

function LibraryColumn({
  data,
  availableSkills,
  availableLayers,
  onPickProfile,
  onPickSkill,
  onPickLayer,
}: LibraryColumnProps) {
  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-white">Library</h2>
        <p className="text-sm text-slate-500">Drag into the canvas or tap to add</p>
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Profiles</h3>
        <div className="grid max-h-[280px] gap-2 overflow-y-auto pr-1 sm:max-h-[320px]">
          {data.agentProfiles.map((p: AgentProfile) => (
            <DraggablePaletteItem
              key={p.id}
              id={`lib-profile-${p.id}`}
              kind="library-profile"
              data={{ type: 'library-profile', profileId: p.id }}
              title={p.name}
              subtitle="Profile"
              onActivate={() => onPickProfile(p.id)}
            />
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Skills</h3>
        <div className="grid max-h-[220px] gap-2 overflow-y-auto pr-1">
          {availableSkills.map((s) => (
            <DraggablePaletteItem
              key={s.id}
              id={`lib-skill-${s.id}`}
              kind="library-skill"
              data={{ type: 'library-skill', skillId: s.id }}
              title={s.name}
              subtitle={s.category}
              onActivate={() => onPickSkill(s.id)}
            />
          ))}
        </div>
        {availableSkills.length === 0 ? (
          <p className="text-xs text-slate-600">All skills are on the canvas. Remove one to add again.</p>
        ) : null}
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Layers</h3>
        <div className="grid max-h-[220px] gap-2 overflow-y-auto pr-1">
          {availableLayers.map((l) => (
            <DraggablePaletteItem
              key={l.id}
              id={`lib-layer-${l.id}`}
              kind="library-layer"
              data={{ type: 'library-layer', layerId: l.id }}
              title={l.name}
              subtitle={l.type}
              onActivate={() => onPickLayer(l.id)}
            />
          ))}
        </div>
        {availableLayers.length === 0 ? (
          <p className="text-xs text-slate-600">All layers are in use.</p>
        ) : null}
      </div>
    </section>
  )
}

interface SavedAgentsGridProps {
  data: AgentData
  agents: SavedAgent[]
  onLoad: (a: SavedAgent) => void
  onDelete: (index: number) => void
  onClearAll: () => void
}

function SavedAgentsGrid({ data, agents, onLoad, onDelete, onClearAll }: SavedAgentsGridProps) {
  return (
    <section className="mt-10 rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/5 to-transparent p-5 sm:p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-white">Saved agents</h2>
        <button
          type="button"
          onClick={onClearAll}
          className="rounded-lg bg-red-500/15 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/25"
        >
          Clear all
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {agents.map((agent, index) => (
          <article
            key={agent.id}
            className="flex flex-col rounded-xl border border-[#2a3444] bg-[#161d27]/80 p-4 shadow-md"
          >
            <h3 className="font-semibold text-cyan-100">{agent.name}</h3>
            <dl className="mt-2 space-y-1 text-xs text-slate-400">
              <div>
                <dt className="inline font-medium text-slate-500">Profile: </dt>
                <dd className="inline">
                  {data.agentProfiles.find((p) => p.id === agent.profileId)?.name ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="inline font-medium text-slate-500">Skills: </dt>
                <dd className="inline">{agent.skillIds?.length ?? 0}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-slate-500">Layers: </dt>
                <dd className="inline">{agent.layerIds?.length ?? 0}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-slate-500">Provider: </dt>
                <dd className="inline">{agent.provider ?? '—'}</dd>
              </div>
            </dl>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => onLoad(agent)}
                className="flex-1 rounded-lg bg-cyan-600/80 py-2 text-xs font-semibold text-white transition hover:bg-cyan-500"
              >
                Load
              </button>
              <button
                type="button"
                onClick={() => onDelete(index)}
                className="rounded-lg bg-red-500/20 px-3 py-2 text-xs font-semibold text-red-300 transition hover:bg-red-500/30"
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
