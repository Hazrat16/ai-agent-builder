import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DraggablePaletteItem } from "./components/DraggablePaletteItem";
import { DropCanvasSection } from "./components/DropCanvasSection";
import { ProfileDropSlot } from "./components/ProfileDropSlot";
import { SortableCanvasItem } from "./components/SortableCanvasItem";
import { ThemeToggle } from "./components/ThemeToggle";
import { AI_PROVIDERS } from "./constants";
import { handleAgentDragEnd } from "./drag/handleAgentDragEnd";
import { useAgentCatalog } from "./hooks/useAgentCatalog";
import { useSavedAgents } from "./hooks/useSavedAgents";
import { useTheme } from "./hooks/useTheme";
import type {
  AgentData,
  AgentProfile,
  DragPayload,
  Layer,
  SavedAgent,
  Skill,
} from "./types";

const useSessionSeconds = () => {
  const [sessionTime, setSessionTime] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setSessionTime((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);
  return sessionTime;
};

const useAnalyticsHeartbeat = (agentName: string) => {
  const nameRef = useRef(agentName);
  useEffect(() => {
    nameRef.current = agentName;
  }, [agentName]);

  useEffect(() => {
    const interval = setInterval(() => {
      const n = nameRef.current;
      if (n !== "") {
        console.log(
          `[Analytics Heartbeat] User is working on agent named: "${n}"`,
        );
      } else {
        console.log(
          `[Analytics Heartbeat] User is working on an unnamed agent draft...`,
        );
      }
    }, 8000);
    return () => clearInterval(interval);
  }, []);
};

type OverlayInfo = {
  title: string;
  subtitle?: string;
  tone: "cyan" | "violet" | "amber";
};

export const AgentStudio = () => {
  const { data, loading, error, refetch } = useAgentCatalog();
  const { savedAgents, clearAll, removeAt, appendAgent } = useSavedAgents();
  const { theme, toggleTheme } = useTheme();
  const sessionTime = useSessionSeconds();

  const [selectedProfile, setSelectedProfile] = useState("");
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [selectedLayers, setSelectedLayers] = useState<string[]>([]);
  const [agentName, setAgentName] = useState("");
  const [selectedProvider, setSelectedProvider] = useState("");

  const [overlay, setOverlay] = useState<OverlayInfo | null>(null);

  useAnalyticsHeartbeat(agentName);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
  );

  const profileEntity = useMemo(() => {
    if (!data || !selectedProfile) return null;
    return data.agentProfiles.find((p) => p.id === selectedProfile) ?? null;
  }, [data, selectedProfile]);

  const availableSkills = useMemo(() => {
    if (!data) return [];
    return data.skills.filter((s) => !selectedSkills.includes(s.id));
  }, [data, selectedSkills]);

  const availableLayers = useMemo(() => {
    if (!data) return [];
    return data.layers.filter((l) => !selectedLayers.includes(l.id));
  }, [data, selectedLayers]);

  const skillIdsForSortable = useMemo(
    () => selectedSkills.map((id) => `skill-${id}`),
    [selectedSkills],
  );
  const layerIdsForSortable = useMemo(
    () => selectedLayers.map((id) => `layer-${id}`),
    [selectedLayers],
  );

  const onDragStart = useCallback(
    (event: DragStartEvent) => {
      const payload = event.active.data.current as DragPayload | undefined;
      if (!payload) return;
      if (payload.type === "library-profile") {
        const p = data?.agentProfiles.find((x) => x.id === payload.profileId);
        setOverlay({
          title: p?.name ?? "Profile",
          subtitle: "Profile",
          tone: "cyan",
        });
        return;
      }
      if (payload.type === "library-skill" || payload.type === "sort-skill") {
        const s = data?.skills.find((x) => x.id === payload.skillId);
        setOverlay({
          title: s?.name ?? "Skill",
          subtitle: s?.category,
          tone: "violet",
        });
        return;
      }
      if (payload.type === "library-layer" || payload.type === "sort-layer") {
        const l = data?.layers.find((x) => x.id === payload.layerId);
        setOverlay({
          title: l?.name ?? "Layer",
          subtitle: l?.type,
          tone: "amber",
        });
      }
    },
    [data],
  );

  const onDragEnd = useCallback((event: DragEndEvent) => {
    setOverlay(null);
    handleAgentDragEnd(event, {
      setSelectedProfile,
      setSelectedSkills,
      setSelectedLayers,
    });
  }, []);

  const onDragCancel = useCallback(() => setOverlay(null), []);

  const handleSaveAgent = () => {
    if (!agentName.trim()) {
      alert("Please enter a name for your agent.");
      return;
    }
    const newAgent: SavedAgent = {
      id: crypto.randomUUID(),
      name: agentName.trim(),
      profileId: selectedProfile,
      skillIds: selectedSkills,
      layerIds: selectedLayers,
      provider: selectedProvider || undefined,
    };
    appendAgent(newAgent);
    setAgentName("");
    alert(`Agent "${newAgent.name}" saved successfully!`);
  };

  const handleLoadAgent = (agent: SavedAgent) => {
    setSelectedProfile(agent.profileId || "");
    setSelectedSkills(agent.skillIds || []);
    setSelectedLayers([...(agent.layerIds || [])]);
    setAgentName(agent.name);
    setSelectedProvider(agent.provider || "");
  };

  const resolveSkill = (
    id: string,
    catalog: AgentData | null,
  ): Skill | undefined => catalog?.skills.find((s) => s.id === id);
  const resolveLayer = (
    id: string,
    catalog: AgentData | null,
  ): Layer | undefined => catalog?.layers.find((l) => l.id === id);

  return (
    <div className="min-h-screen bg-app-page text-app-fg">
      <header className="border-b border-app-header-border bg-app-header backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-app-accent-eyebrow">
                AI Agent Profile Builder
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-app-heading sm:text-4xl">
                Compose your agent
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-app-muted">
                Drag profiles, skills, and personality layers onto the canvas.
                Reorder stacks, pick a provider, and save presets locally.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ThemeToggle theme={theme} onToggle={toggleTheme} />
              <button
                type="button"
                onClick={() => void refetch()}
                disabled={loading}
                className="inline-flex items-center justify-center rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-[#0a1628] shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "Loading…" : "Reload catalog"}
              </button>
              <span className="rounded-lg border border-app-session-border bg-app-session px-3 py-2 text-xs text-app-faint shadow-sm">
                Session{" "}
                <span className="font-mono text-app-session-mono">
                  {sessionTime}s
                </span>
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
            className="mb-6 rounded-xl border border-app-error-border bg-app-error px-4 py-3 text-sm text-app-error-text"
          >
            {error}
          </div>
        ) : null}

        {loading && !data ? (
          <div className="rounded-2xl border border-app-loading-border bg-app-loading px-6 py-16 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-app-loading-spinner border-t-transparent" />
            <p className="mt-4 text-sm text-app-loading-text">
              Loading agent catalog…
            </p>
            <p className="mt-1 text-xs text-app-faint">
              Simulated network delay (1–3s)
            </p>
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
                  setSelectedSkills((prev) =>
                    prev.includes(id) ? prev : [...prev, id],
                  )
                }
                onPickLayer={(id) =>
                  setSelectedLayers((prev) =>
                    prev.includes(id) ? prev : [...prev, id],
                  )
                }
              />

              <section className="space-y-6 rounded-2xl border border-app-canvas-border bg-app-canvas p-5 shadow-app-canvas backdrop-blur-sm sm:p-6">
                <div>
                  <h2 className="text-lg font-semibold text-app-heading">Canvas</h2>
                  <p className="text-sm text-app-faint">
                    Drop targets for your configuration
                  </p>
                </div>

                <ProfileDropSlot
                  profile={profileEntity}
                  onClear={() => setSelectedProfile("")}
                />

                <DropCanvasSection
                  id="drop-skills"
                  dropData={{ type: "drop-skills" }}
                  title="Skills stack"
                  hint="Order matters for priority"
                  emptyLabel="Drop skills here or click items in the library."
                  itemIds={skillIdsForSortable}
                >
                  {selectedSkills.map((skillId) => {
                    const skill = resolveSkill(skillId, data);
                    return (
                      <SortableCanvasItem
                        key={skillId}
                        id={`skill-${skillId}`}
                        data={{ type: "sort-skill", skillId }}
                        title={skill?.name ?? skillId}
                        subtitle={skill?.category}
                        accent="violet"
                        onRemove={() =>
                          setSelectedSkills((prev) =>
                            prev.filter((x) => x !== skillId),
                          )
                        }
                      />
                    );
                  })}
                </DropCanvasSection>

                <DropCanvasSection
                  id="drop-layers"
                  dropData={{ type: "drop-layers" }}
                  title="Personality layers"
                  hint="Stack reasoning & tone"
                  emptyLabel="Drop layers here. Reorder with the handle."
                  itemIds={layerIdsForSortable}
                >
                  {selectedLayers.map((layerId) => {
                    const layer = resolveLayer(layerId, data);
                    return (
                      <SortableCanvasItem
                        key={layerId}
                        id={`layer-${layerId}`}
                        data={{ type: "sort-layer", layerId }}
                        title={layer?.name ?? layerId}
                        subtitle={layer?.type}
                        accent="amber"
                        onRemove={() =>
                          setSelectedLayers((prev) =>
                            prev.filter((x) => x !== layerId),
                          )
                        }
                      />
                    );
                  })}
                </DropCanvasSection>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-app-label">
                    AI provider
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {AI_PROVIDERS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() =>
                          setSelectedProvider((cur) => (cur === p ? "" : p))
                        }
                        className={[
                          "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                          selectedProvider === p
                            ? "border-app-provider-on-border bg-app-provider-on text-app-provider-on-text"
                            : "border-app-provider-off-border text-app-provider-off-text hover:border-app-provider-hover-border hover:text-app-provider-hover-text",
                        ].join(" ")}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-app-divider pt-5">
                  <h3 className="text-sm font-semibold text-app-heading">
                    Save preset
                  </h3>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      placeholder="Agent display name…"
                      value={agentName}
                      onChange={(e) => setAgentName(e.target.value)}
                      className="min-h-11 flex-1 rounded-xl border border-app-input-border bg-app-input px-4 text-sm text-app-input-text placeholder:text-app-input-placeholder focus:border-cyan-500/50 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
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
              if (confirm("Are you sure you want to clear all saved agents?"))
                clearAll();
            }}
          />
        ) : null}
      </main>
    </div>
  );
};

const OverlayCard = ({ title, subtitle, tone }: OverlayInfo) => {
  const ring =
    tone === "cyan"
      ? "border-[color:var(--overlay-cyan)] shadow-[0_25px_50px_-12px_var(--overlay-shadow-cyan)]"
      : tone === "violet"
        ? "border-[color:var(--overlay-violet)] shadow-[0_25px_50px_-12px_var(--overlay-shadow-violet)]"
        : "border-[color:var(--overlay-amber)] shadow-[0_25px_50px_-12px_var(--overlay-shadow-amber)]";
  return (
    <div
      className={`max-w-xs cursor-grabbing rounded-xl border-2 bg-app-overlay px-4 py-3 shadow-2xl ${ring}`}
    >
      <p className="font-semibold text-app-heading">{title}</p>
      {subtitle ? (
        <p className="mt-0.5 text-xs uppercase text-app-faint">{subtitle}</p>
      ) : null}
    </div>
  );
};

const CvStrip = () => {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-app-cv-border bg-gradient-to-r from-app-cv-from to-app-cv-to px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-app-faint">
          Candidate
        </p>
        <p className="text-sm text-app-cv-body">
          CV (PDF) — replace{" "}
          <code className="rounded bg-app-cv-code-bg px-1 text-app-cv-code-text">
            public/cv.pdf
          </code>{" "}
          with yours for the submission.
        </p>
      </div>
      <a
        href="/cv.pdf"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex shrink-0 items-center justify-center rounded-lg border border-app-cv-link-border bg-app-cv-link px-4 py-2 text-sm font-semibold text-app-cv-link-text transition hover:bg-app-cv-link-hover"
      >
        Open CV
      </a>
    </div>
  );
};

interface LibraryColumnProps {
  data: AgentData;
  availableSkills: Skill[];
  availableLayers: Layer[];
  onPickProfile: (id: string) => void;
  onPickSkill: (id: string) => void;
  onPickLayer: (id: string) => void;
}

const LibraryColumn = ({
  data,
  availableSkills,
  availableLayers,
  onPickProfile,
  onPickSkill,
  onPickLayer,
}: LibraryColumnProps) => {
  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-app-heading">Library</h2>
        <p className="text-sm text-app-faint">
          Drag into the canvas or tap to add
        </p>
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-app-label">
          Profiles
        </h3>
        <div className="grid max-h-[280px] gap-2 overflow-y-auto pr-1 sm:max-h-[320px]">
          {data.agentProfiles.map((p: AgentProfile) => (
            <DraggablePaletteItem
              key={p.id}
              id={`lib-profile-${p.id}`}
              kind="library-profile"
              data={{ type: "library-profile", profileId: p.id }}
              title={p.name}
              subtitle="Profile"
              onActivate={() => onPickProfile(p.id)}
            />
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-app-label">
          Skills
        </h3>
        <div className="grid max-h-[220px] gap-2 overflow-y-auto pr-1">
          {availableSkills.map((s) => (
            <DraggablePaletteItem
              key={s.id}
              id={`lib-skill-${s.id}`}
              kind="library-skill"
              data={{ type: "library-skill", skillId: s.id }}
              title={s.name}
              subtitle={s.category}
              onActivate={() => onPickSkill(s.id)}
            />
          ))}
        </div>
        {availableSkills.length === 0 ? (
          <p className="text-xs text-app-subtle">
            All skills are on the canvas. Remove one to add again.
          </p>
        ) : null}
      </div>

      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-app-label">
          Layers
        </h3>
        <div className="grid max-h-[220px] gap-2 overflow-y-auto pr-1">
          {availableLayers.map((l) => (
            <DraggablePaletteItem
              key={l.id}
              id={`lib-layer-${l.id}`}
              kind="library-layer"
              data={{ type: "library-layer", layerId: l.id }}
              title={l.name}
              subtitle={l.type}
              onActivate={() => onPickLayer(l.id)}
            />
          ))}
        </div>
        {availableLayers.length === 0 ? (
          <p className="text-xs text-app-subtle">All layers are in use.</p>
        ) : null}
      </div>
    </section>
  );
};

interface SavedAgentsGridProps {
  data: AgentData;
  agents: SavedAgent[];
  onLoad: (a: SavedAgent) => void;
  onDelete: (index: number) => void;
  onClearAll: () => void;
}

const SavedAgentsGrid = ({
  data,
  agents,
  onLoad,
  onDelete,
  onClearAll,
}: SavedAgentsGridProps) => {
  return (
    <section className="mt-10 rounded-2xl border border-app-saved-border bg-gradient-to-br from-app-saved-from to-transparent p-5 sm:p-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold text-app-heading">Saved agents</h2>
        <button
          type="button"
          onClick={onClearAll}
          className="rounded-lg bg-app-danger px-3 py-2 text-xs font-semibold text-app-danger-text transition hover:bg-app-danger-hover"
        >
          Clear all
        </button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {agents.map((agent, index) => (
          <article
            key={agent.id}
            className="flex flex-col rounded-xl border border-app-saved-card-border bg-app-saved-card p-4 shadow-md"
          >
            <h3 className="font-semibold text-app-cyan-heading">{agent.name}</h3>
            <dl className="mt-2 space-y-1 text-xs text-app-muted">
              <div>
                <dt className="inline font-medium text-app-faint">Profile: </dt>
                <dd className="inline">
                  {data.agentProfiles.find((p) => p.id === agent.profileId)
                    ?.name ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="inline font-medium text-app-faint">Skills: </dt>
                <dd className="inline">{agent.skillIds?.length ?? 0}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-app-faint">Layers: </dt>
                <dd className="inline">{agent.layerIds?.length ?? 0}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-app-faint">
                  Provider:{" "}
                </dt>
                <dd className="inline">{agent.provider ?? "—"}</dd>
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
                className="rounded-lg bg-app-danger px-3 py-2 text-xs font-semibold text-app-danger-text transition hover:bg-app-danger-hover"
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};
