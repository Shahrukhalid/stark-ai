"use client";

import { Activity, BarChart3, Tag, Workflow, Ear, Library, PenLine, TrendingUp, WandSparkles, Brain, CalendarClock, CalendarDays, Command, Cpu, Home, Gauge, LogOut, MessageSquare, Moon, Network, OctagonX, Radar, Rocket, ScrollText, Settings, ShieldCheck, Sparkles, Sun, Users, Wrench, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { saveFx, useFx, type FxLevel } from "@/lib/fx";
import { isDesktop } from "@/lib/api";
import { ttsSupported } from "@/lib/voice";
import { applyTheme, saveTheme } from "@/lib/theme";
import { AnalyticsView } from "./AnalyticsView";
import { CalendarView } from "./CalendarView";
import { CommandPalette, type PaletteAction } from "./CommandPalette";
import { BootOverlay } from "./fx/BootOverlay";
import { ParticleField } from "./fx/ParticleField";
import { ComposerView } from "./ComposerView";
import { GrowthView } from "./GrowthView";
import { LibraryView } from "./LibraryView";
import { BrandsView } from "./BrandsView";
import { BrandSwitcher } from "./BrandSwitcher";
import { AutomationsView } from "./AutomationsView";
import { ListeningView } from "./ListeningView";
import { LiveView } from "./LiveView";
import { StudioView } from "./StudioView";
import { useStark } from "@/lib/store";
import { ActivityView } from "./ActivityView";
import { ApprovalsView } from "./ApprovalsView";
import { AutopilotView } from "./AutopilotView";
import { CommandView, type ChatState } from "./CommandView";
import { ContentView } from "./ContentView";
import { HomeView } from "./HomeView";
import { DiagnosticsView } from "./DiagnosticsView";
import { MemoryView } from "./MemoryView";
import { ModelsView } from "./ModelsView";
import { SettingsView } from "./SettingsView";
import { TasksView } from "./TasksView";
import { TeamView } from "./TeamView";
import { ToolsView } from "./ToolsView";
import { UsageView } from "./UsageView";
import { AgentGlyph } from "./ui";

export type View = "home" | "live" | "calendar" | "analytics" | "listening" | "studio" | "library" | "automations" | "brands" | "compose" | "growth" | "command" | "content" | "autopilot" | "team" | "tasks" | "approvals" | "memory" | "models" | "tools" | "diagnostics" | "usage" | "activity" | "settings";

type NavItem = { id: View; label: string; icon: React.ElementType; group: string };

/** Grouped so 24 screens stay findable at a glance; the order inside each group is the order people use them. */
const NAV: NavItem[] = [
  { id: "home", label: "Start", icon: Home, group: "Overview" },
  { id: "live", label: "Live", icon: Radar, group: "Overview" },
  { id: "command", label: "Command", icon: MessageSquare, group: "Overview" },
  { id: "compose", label: "Compose", icon: PenLine, group: "Create" },
  { id: "content", label: "Content", icon: CalendarClock, group: "Create" },
  { id: "calendar", label: "Calendar", icon: CalendarDays, group: "Create" },
  { id: "studio", label: "Studio", icon: WandSparkles, group: "Create" },
  { id: "library", label: "Library", icon: Library, group: "Create" },
  { id: "brands", label: "Brands", icon: Tag, group: "Create" },
  { id: "analytics", label: "Analytics", icon: BarChart3, group: "Grow" },
  { id: "growth", label: "Growth", icon: TrendingUp, group: "Grow" },
  { id: "listening", label: "Listening", icon: Ear, group: "Grow" },
  { id: "automations", label: "Automations", icon: Workflow, group: "Automate" },
  { id: "autopilot", label: "Autopilot", icon: Rocket, group: "Automate" },
  { id: "team", label: "Agents", icon: Users, group: "Team" },
  { id: "tasks", label: "Tasks", icon: Network, group: "Team" },
  { id: "approvals", label: "Approvals", icon: ShieldCheck, group: "Team" },
  { id: "memory", label: "Memory", icon: Brain, group: "Team" },
  { id: "models", label: "Models", icon: Cpu, group: "System" },
  { id: "tools", label: "Tools", icon: Wrench, group: "System" },
  { id: "diagnostics", label: "Diagnostics", icon: Activity, group: "System" },
  { id: "usage", label: "Usage", icon: Gauge, group: "System" },
  { id: "activity", label: "Activity", icon: ScrollText, group: "System" },
  { id: "settings", label: "Settings", icon: Settings, group: "System" },
];
const GROUPS = Array.from(new Set(NAV.map((n) => n.group)));

const MODES = [
  { id: "observe", label: "Observe" },
  { id: "assist", label: "Assist" },
  { id: "execute_approved", label: "Execute approved" },
];

export function Shell({ onSignOut }: { onSignOut: () => void }) {
  const { status, approvals, sseConnected, client, notify, toasts, dismiss, error, agents } = useStark();
  const [view, setViewRaw] = useState<View>("home");
  const [boot, setBoot] = useState(0);
  const [palette, setPalette] = useState(false);
  const fx = useFx();
  const setView = useCallback((v: View) => {
    setViewRaw(v);
    window.scrollTo(0, 0); // a new view starts at its top, not where the last one was scrolled to
    setPrefill(""); // a suggested message is offered once, not every time Command opens
    setBoot((b) => b + 1);
  }, []);
  const activity = agents.length ? agents.filter((a) => ["thinking", "executing", "collaborating", "listening", "waiting_approval"].includes(a.live?.status)).length / agents.length : 0;

  // The desktop shortcut (from any app) opens Command in full screen.
  useEffect(() => {
    const open = () => {
      setView("command");
      setTimeout(() => window.dispatchEvent(new Event("stark:focus")), 300);
    };
    window.addEventListener("stark:assistant", open);
    return () => window.removeEventListener("stark:assistant", open);
  }, [setView]);

  // Browsers load their voices only when first asked: ask now, so the first spoken reply has the right voice.
  useEffect(() => {
    if (ttsSupported()) window.speechSynthesis.getVoices();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPalette((p) => !p);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const cycleFx = () => saveFx(({ max: "calm", calm: "off", off: "max" } as Record<FxLevel, FxLevel>)[fx]);
  const [focusAgent, setFocusAgent] = useState<string>("jarvis");
  const [focusTask, setFocusTask] = useState<string | null>(null);
  const estop = status?.emergency_stop;

  async function toggleEstop() {
    try {
      if (estop) await client.post("/api/estop/reset");
      else await client.post("/api/estop");
    } catch (e: any) {
      notify("error", e.message);
    }
  }

  async function setMode(mode: string) {
    try {
      await client.post("/api/settings/mode", { mode });
    } catch (e: any) {
      notify("error", e.message);
    }
  }

  const openTask = (id: string) => {
    setFocusTask(id);
    setView("tasks");
  };
  // Kept here so a conversation is still open when you come back to Command from another view.
  const [chat, setChat] = useState<ChatState>({ conversations: {}, active: {} });
  const [prefill, setPrefill] = useState<string>("");
  const talkTo = (id: string, text?: string) => {
    setFocusAgent(id);
    setView("command");
    setPrefill(text || "");
  };

  const noModel = status && status.active_providers.length === 0;

  const actions = useMemo<PaletteAction[]>(() => {
    const out: PaletteAction[] = NAV.map((n) => ({ id: `go-${n.id}`, label: n.label, group: "Go to", icon: n.icon, color: "#22d3ee", run: () => setView(n.id) }));
    for (const a of agents) out.push({ id: `talk-${a.id}`, label: `Talk to ${a.name}`, hint: a.role, group: "Agent", icon: Sparkles, color: a.color, run: () => talkTo(a.id) });
    out.push(
      { id: "estop", label: estop ? "Reset emergency stop" : "Emergency stop", group: "Action", icon: OctagonX, color: "#f87171", run: toggleEstop },
      { id: "theme-dark", label: "Dark theme", group: "Appearance", icon: Moon, run: () => (saveTheme("dark"), applyTheme("dark")) },
      { id: "theme-light", label: "Light theme", group: "Appearance", icon: Sun, run: () => (saveTheme("light"), applyTheme("light")) },
      { id: "fx-max", label: "Effects: maximum", group: "Appearance", icon: Sparkles, run: () => saveFx("max") },
      { id: "fx-calm", label: "Effects: calm", group: "Appearance", icon: Sparkles, run: () => saveFx("calm") },
      { id: "fx-off", label: "Effects: off", group: "Appearance", icon: Sparkles, run: () => saveFx("off") },
    );
    for (const m of MODES) out.push({ id: `mode-${m.id}`, label: `Mode: ${m.label}`, group: "Action", icon: ShieldCheck, run: () => setMode(m.id) });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agents, estop, setView]);

  return (
    <>
    {fx === "max" && <ParticleField activity={activity} />}
    <div className="relative z-[1] flex min-h-screen flex-col">
      <header className="app-header sticky top-0 z-30 flex flex-wrap items-center gap-3 border-b border-[var(--color-line)] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="brand-mark relative inline-flex h-[30px] w-[30px] items-center justify-center rounded-full bg-black/40">
            <svg viewBox="0 0 30 30" className="absolute inset-0" aria-hidden>
              <circle cx="15" cy="15" r="14" fill="none" stroke="#a78bfa" strokeOpacity={0.7} strokeDasharray="6 4 1 4" className="orbit" />
              <circle cx="15" cy="15" r="11.5" fill="none" stroke="#f472b6" strokeOpacity={0.5} strokeDasharray="2 5" className="orbit-rev" />
            </svg>
            <AgentGlyph icon="core" color="#22d3ee" size={20} active={activity > 0} />
          </span>
          <div className="leading-tight">
            <div className="holo-text font-display text-[13px] font-semibold tracking-[0.24em]">STARK AI</div>
            <div className="text-[11px] text-[var(--color-mute)]">Project Genesis</div>
          </div>
        </div>
        <div className="ml-2 flex items-center gap-2 text-xs text-[var(--color-mute)]">
          <span className={`inline-block h-2 w-2 rounded-full ${sseConnected ? "bg-emerald-400" : "bg-red-400 anim-pulse"}`} />
          <span>{sseConnected ? "Live" : "Reconnecting"}</span>
          {status && (
            <span className="chip hidden sm:inline-flex">
              {status.active_providers.length
                ? !status.active_providers.includes("openrouter")
                  ? "Local AI"
                  : `Free models${status.quota ? ` · ${status.quota.remaining}/${status.quota.limit} requests left today` : ""}`
                : "No model configured"}
            </span>
          )}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button className="btn !py-1.5 text-xs" onClick={() => setPalette(true)} title="Command palette (Ctrl/⌘ K)" aria-label="Command palette">
            <Command size={13} />
            <span className="hidden sm:inline">Search</span>
            <kbd className="hidden rounded border border-[var(--color-line-strong)] px-1 font-mono text-[10px] sm:inline">⌘K</kbd>
          </button>
          <button className="btn !py-1.5 text-xs" onClick={cycleFx} title="Visual effects: maximum, calm or off" aria-label={`Visual effects: ${fx}`}>
            <Sparkles size={13} className={fx === "max" ? "text-fuchsia-300" : fx === "calm" ? "text-cyan-300" : "text-[var(--color-mute)]"} />
            <span className="hidden capitalize sm:inline">FX {fx === "max" ? "Max" : fx}</span>
          </button>
          <BrandSwitcher onChange={() => setBoot((b) => b + 1)} />
          <select
            aria-label="Execution mode"
            className="input !w-auto !py-1.5 text-xs"
            value={status?.mode === "scheduled" ? "assist" : status?.mode || "assist"}
            onChange={(e) => setMode(e.target.value)}
          >
            {MODES.map((m) => (
              <option key={m.id} value={m.id}>
                Mode: {m.label}
              </option>
            ))}
          </select>
          <button onClick={toggleEstop} className={`btn ${estop ? "btn-primary" : "btn-danger"} font-semibold`} title="Global emergency stop">
            <OctagonX size={16} />
            {estop ? "Reset E-Stop" : "E-STOP"}
          </button>
          <button className="btn" onClick={onSignOut} title="Sign out" aria-label="Sign out">
            <LogOut size={14} />
          </button>
        </div>
      </header>

      {estop && (
        <div className="border-b border-red-400/40 bg-red-500/15 px-4 py-2 text-center text-sm text-red-200">
          Emergency stop engaged: all tasks were cancelled, approvals voided and the content queue paused (fire suppression). New work is blocked until reset; the queue stays paused until D.U.M.-E. resumes it with your approval.
        </div>
      )}
      {noModel && (
        <div className="border-b border-amber-300/30 bg-amber-300/10 px-4 py-2 text-center text-sm text-amber-100">
          {isDesktop() ? (
            <>
              No AI model is set up, so the agents can&apos;t think yet.{" "}
              <button className="underline" onClick={() => window.dispatchEvent(new Event("stark:desktop-setup"))}>Open setup</button> to add a free key or choose local AI.
            </>
          ) : (
            <>
              No model is configured. Agents cannot reason until you add a free <code className="font-mono">OPENROUTER_API_KEY</code> (openrouter.ai/keys) to{" "}
              <code className="font-mono">.env</code>, or set up local AI with Ollama, and restart the API. Tools still work from the Tools panel.
            </>
          )}
        </div>
      )}
      {error && <div className="border-b border-red-400/30 bg-red-400/10 px-4 py-1.5 text-center text-xs text-red-200">API error: {error}</div>}

      <div className="flex flex-1 flex-col md:flex-row">
        <nav aria-label="Main" className="app-sidebar flex gap-1 overflow-x-auto border-b border-[var(--color-line)] p-2 md:sticky md:top-[53px] md:h-[calc(100vh-53px)] md:w-56 md:flex-col md:overflow-y-auto md:border-b-0 md:border-r md:p-3">
          {GROUPS.map((g) => (
            <div key={g} role="group" aria-label={g} className="flex shrink-0 gap-1 md:mb-3 md:flex-col">
              <div className="nav-group hidden px-3 pb-1 pt-1 md:block" aria-hidden>{g}</div>
              {NAV.filter((n) => n.group === g).map((n) => {
                const Icon = n.icon;
                const badge = n.id === "approvals" ? approvals.length : 0;
                return (
                  <button
                    key={n.id}
                    onClick={() => setView(n.id)}
                    aria-current={view === n.id ? "page" : undefined}
                    className={`nav-item flex shrink-0 items-center gap-2.5 rounded-[10px] px-3 py-[7px] text-[13px] font-medium ${
                      view === n.id ? "text-[var(--color-ink)]" : "text-[var(--color-mute)] hover:bg-white/[0.04] hover:text-[var(--color-ink)]"
                    }`}
                  >
                    <Icon size={16} strokeWidth={1.75} aria-hidden />
                    <span>{n.label}</span>
                    {badge > 0 && <span className="ml-auto rounded-full bg-amber-400 px-1.5 text-[11px] font-bold text-black" aria-label={`${badge} waiting`}>{badge}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <main className="grid-bg relative min-w-0 flex-1 p-3 md:p-5">
          {fx === "max" && <BootOverlay label={NAV.find((n) => n.id === view)?.label || view} run={boot} />}
          <div key={`${view}-${boot}`} className="view-enter">
          {view === "command" && <CommandView agentId={focusAgent} setAgentId={setFocusAgent} openTask={openTask} prefill={prefill} chat={chat} setChat={setChat} />}
          {view === "home" && <HomeView talkTo={talkTo} go={setView} />}
          {view === "live" && <LiveView openTask={openTask} />}
          {view === "calendar" && <CalendarView />}
          {view === "analytics" && <AnalyticsView />}
          {view === "listening" && <ListeningView talkTo={talkTo} />}
          {view === "studio" && <StudioView talkTo={talkTo} />}
          {view === "library" && <LibraryView />}
          {view === "brands" && <BrandsView />}
          {view === "automations" && <AutomationsView />}
          {view === "compose" && <ComposerView talkTo={talkTo} />}
          {view === "growth" && <GrowthView talkTo={talkTo} />}
          {view === "content" && <ContentView talkTo={talkTo} />}
          {view === "autopilot" && <AutopilotView />}
          {view === "team" && <TeamView talkTo={talkTo} openTask={openTask} />}
          {view === "tasks" && <TasksView focus={focusTask} setFocus={setFocusTask} />}
          {view === "approvals" && <ApprovalsView openTask={openTask} />}
          {view === "memory" && <MemoryView />}
          {view === "models" && <ModelsView />}
          {view === "tools" && <ToolsView />}
          {view === "diagnostics" && <DiagnosticsView />}
          {view === "usage" && <UsageView />}
          {view === "activity" && <ActivityView openTask={openTask} />}
          {view === "settings" && <SettingsView onSignOut={onSignOut} />}
          </div>
        </main>
      </div>

      <div className="fixed bottom-4 right-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            className={`panel toast flex items-start gap-2 p-3 text-sm ${
              t.kind === "error" ? "!border-red-400/50" : t.kind === "warn" ? "!border-amber-300/50" : t.kind === "success" ? "!border-emerald-400/50" : ""
            }`}
          >
            <span className="break-anywhere min-w-0 flex-1">{t.text}</span>
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-[var(--color-mute)] hover:text-white">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
      <CommandPalette open={palette} onClose={() => setPalette(false)} actions={actions} onAsk={(t) => talkTo("jarvis", t)} />
    </div>
    </>
  );
}
