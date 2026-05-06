import DashboardLayout from "@/components/DashboardLayout";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus, Calendar, ChevronDown, Loader2, Trash2, Pencil, Link2,
  Moon, Utensils, Dumbbell, Brain, Clock, Droplets, X, Check,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  logJournalEntry, getUserJournalEntries, updateJournalEntry, deleteJournalEntry,
  JournalEntry, SleepDetails, DietDetails, WarmUpDetails,
} from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";

// ─── Constants ────────────────────────────────────────────────────────────────

const SUGGESTED_TAGS = [
  "Sleep", "Diet", "Hydration", "Conditioning", "Forehand", "Backhand",
  "Serve", "Mental", "Movement", "Recovery", "Match", "Training",
];

type MetricKey = "sleep" | "diet" | "conditioning" | "mental";

const METRICS: { key: MetricKey; label: string; shortLabel: string; icon: typeof Moon }[] = [
  { key: "sleep",        label: "Sleep Quality",     shortLabel: "Sleep",    icon: Moon },
  { key: "diet",         label: "Nutrition / Diet",   shortLabel: "Diet",     icon: Utensils },
  { key: "conditioning", label: "Physical Readiness", shortLabel: "Physical", icon: Dumbbell },
  { key: "mental",       label: "Mental Focus",       shortLabel: "Mental",   icon: Brain },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function ratingWord(v: number) {
  if (v >= 9) return "Excellent";
  if (v >= 7) return "Good";
  if (v >= 5) return "Average";
  if (v >= 3) return "Below Avg";
  return "Poor";
}

function ratingCls(v: number) {
  if (v >= 7) return { badge: "bg-primary/20 text-primary", fill: "bg-primary", text: "text-primary" };
  if (v >= 4) return { badge: "bg-amber-400/20 text-amber-400", fill: "bg-amber-400", text: "text-amber-400" };
  return { badge: "bg-destructive/20 text-destructive", fill: "bg-destructive", text: "text-destructive" };
}

function avg(vals: number[]) {
  const filtered = vals.filter((v) => v > 0);
  return filtered.length ? filtered.reduce((a, b) => a + b, 0) / filtered.length : 0;
}

function daysAgoISO(n: number) {
  const d = new Date(Date.now() - n * 86_400_000);
  return d.toISOString().split("T")[0];
}

// ─── Metric Slider ────────────────────────────────────────────────────────────

function MetricSlider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const cls = ratingCls(value);
  const pct = ((value - 1) / 9) * 100;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cls.badge}`}>{ratingWord(value)}</span>
          <span className={`text-xl font-display font-bold w-7 text-right ${cls.text}`}>{value}</span>
        </div>
      </div>
      <div className="relative h-2 rounded-full bg-secondary">
        <div className={`absolute left-0 top-0 h-full rounded-full transition-all ${cls.fill}`} style={{ width: `${pct}%` }} />
        <div className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-background ${cls.fill} transition-all`} style={{ left: `calc(${pct}% - 8px)` }} />
        <input type="range" min={1} max={10} value={value} onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>1 — Poor</span><span>10 — Excellent</span>
      </div>
    </div>
  );
}

// ─── Section Header (collapsible) ─────────────────────────────────────────────

function SectionHeader({ label, icon: Icon, open, onToggle }: {
  label: string; icon: typeof Moon; open: boolean; onToggle: () => void;
}) {
  return (
    <button type="button" onClick={onToggle}
      className="w-full flex items-center justify-between py-2 border-b border-border text-left hover:opacity-80 transition-opacity">
      <div className="flex items-center gap-2">
        <Icon className="w-4 h-4 text-primary" />
        <span className="text-sm font-semibold text-foreground">{label}</span>
      </div>
      <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
    </button>
  );
}

// ─── Number Input ─────────────────────────────────────────────────────────────

function NumberInput({ label, value, onChange, placeholder, min = 0, step = 1 }: {
  label: string; value: string; onChange: (v: string) => void;
  placeholder?: string; min?: number; step?: number;
}) {
  return (
    <div>
      <label className="text-xs text-muted-foreground mb-1 block">{label}</label>
      <input type="number" value={value} onChange={(e) => onChange(e.target.value)} min={min} step={step}
        placeholder={placeholder}
        className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
    </div>
  );
}

// ─── Form State Type ──────────────────────────────────────────────────────────

interface FormState {
  date: string;
  sleep: number; diet: number; conditioning: number; mental: number;
  notes: string; tags: string[];
  sleepDuration: string; sleepTiming: string;
  dietHydration: number; dietTimeBeforeMatch: string;
  dietMeals: string; dietSnacks: string;
  warmUpStretching: string; warmUpPhysical: string; warmUpRecovery: string;
}

function blankForm(today: string): FormState {
  return {
    date: today, sleep: 5, diet: 5, conditioning: 5, mental: 5,
    notes: "", tags: [],
    sleepDuration: "", sleepTiming: "",
    dietHydration: 5, dietTimeBeforeMatch: "", dietMeals: "", dietSnacks: "",
    warmUpStretching: "", warmUpPhysical: "", warmUpRecovery: "",
  };
}

function entryToForm(e: JournalEntry): FormState {
  return {
    date: e.date,
    sleep: e.sleep, diet: e.diet, conditioning: e.conditioning, mental: e.mental,
    notes: e.notes ?? "", tags: e.tags ?? [],
    sleepDuration: e.sleepDetails?.duration != null ? String(e.sleepDetails.duration) : "",
    sleepTiming: e.sleepDetails?.timing ?? "",
    dietHydration: e.dietDetails?.hydration ?? 5,
    dietTimeBeforeMatch: e.dietDetails?.timeBeforeMatch != null ? String(e.dietDetails.timeBeforeMatch) : "",
    dietMeals: e.dietDetails?.mealsBeforeMatch != null ? String(e.dietDetails.mealsBeforeMatch) : "",
    dietSnacks: e.dietDetails?.snacksBeforeMatch != null ? String(e.dietDetails.snacksBeforeMatch) : "",
    warmUpStretching: e.warmUpDetails?.stretchingDuration != null ? String(e.warmUpDetails.stretchingDuration) : "",
    warmUpPhysical: e.warmUpDetails?.physicalWarmUpDuration != null ? String(e.warmUpDetails.physicalWarmUpDuration) : "",
    warmUpRecovery: e.warmUpDetails?.recovery ?? "",
  };
}

function formToEntry(form: FormState, userId: string): Omit<JournalEntry, "id" | "createdAt"> {
  const sleepDetails: SleepDetails = {
    quality: form.sleep,
    ...(form.sleepDuration ? { duration: Number(form.sleepDuration) } : {}),
    ...(form.sleepTiming ? { timing: form.sleepTiming } : {}),
  };
  const dietDetails: DietDetails = {
    nutrition: form.diet,
    hydration: form.dietHydration,
    ...(form.dietTimeBeforeMatch ? { timeBeforeMatch: Number(form.dietTimeBeforeMatch) } : {}),
    ...(form.dietMeals ? { mealsBeforeMatch: Number(form.dietMeals) } : {}),
    ...(form.dietSnacks ? { snacksBeforeMatch: Number(form.dietSnacks) } : {}),
  };
  const warmUpDetails: WarmUpDetails = {
    ...(form.warmUpStretching ? { stretchingDuration: Number(form.warmUpStretching) } : {}),
    ...(form.warmUpPhysical ? { physicalWarmUpDuration: Number(form.warmUpPhysical) } : {}),
    ...(form.warmUpRecovery ? { recovery: form.warmUpRecovery } : {}),
  };
  return {
    userId, date: form.date,
    sleep: form.sleep, diet: form.diet, conditioning: form.conditioning, mental: form.mental,
    notes: form.notes, tags: form.tags,
    sleepDetails,
    dietDetails,
    warmUpDetails,
  };
}

// ─── 7-day Summary ────────────────────────────────────────────────────────────

function SummaryBar({ entries }: { entries: JournalEntry[] }) {
  const sevenAgo = daysAgoISO(7);
  const recent = entries.filter((e) => e.date >= sevenAgo && (e.sleep > 0 || e.mental > 0));
  if (recent.length === 0) return null;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {METRICS.map(({ key, shortLabel, icon: Icon }) => {
        const a = avg(recent.map((e) => e[key]));
        const cls = ratingCls(Math.round(a));
        return (
          <div key={key} className="p-4 rounded-xl bg-card border border-border flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${cls.badge}`}>
              <Icon className="w-4 h-4" />
            </div>
            <div>
              <p className={`text-xl font-display font-bold ${a > 0 ? cls.text : "text-muted-foreground"}`}>
                {a > 0 ? a.toFixed(1) : "—"}
              </p>
              <p className="text-xs text-muted-foreground">{shortLabel} avg</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Entry Form ───────────────────────────────────────────────────────────────

function EntryForm({
  initialForm, today, saving,
  onSave, onCancel,
}: {
  initialForm: FormState; today: string; saving: boolean;
  onSave: (form: FormState) => void; onCancel: () => void;
}) {
  const [form, setForm] = useState<FormState>(initialForm);
  const [sleepOpen, setSleepOpen] = useState(true);
  const [dietOpen, setDietOpen] = useState(true);
  const [condOpen, setCondOpen] = useState(true);
  const [mentalOpen, setMentalOpen] = useState(true);
  const [warmOpen, setWarmOpen] = useState(false);

  function set<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }
  function toggleTag(tag: string) {
    setForm((f) => ({ ...f, tags: f.tags.includes(tag) ? f.tags.filter((t) => t !== tag) : [...f.tags, tag] }));
  }

  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
      className="p-6 rounded-xl bg-card border border-border space-y-6">
      <h2 className="font-display font-semibold text-foreground">
        {initialForm === blankForm(today) ? "New Journal Entry" : "Edit Journal Entry"}
      </h2>

      {/* Date */}
      <div>
        <label className="text-sm text-muted-foreground mb-1 block">Date</label>
        <input type="date" value={form.date} max={today}
          onChange={(e) => set("date", e.target.value)}
          className="px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
      </div>

      {/* Sleep */}
      <div className="space-y-4">
        <SectionHeader label="Sleep" icon={Moon} open={sleepOpen} onToggle={() => setSleepOpen(!sleepOpen)} />
        {sleepOpen && (
          <div className="space-y-4 pl-1">
            <MetricSlider label="Sleep Quality" value={form.sleep} onChange={(v) => set("sleep", v)} />
            <div className="grid sm:grid-cols-2 gap-4">
              <NumberInput label="Sleep Duration (hours)" value={form.sleepDuration}
                onChange={(v) => set("sleepDuration", v)} placeholder="e.g. 7.5" min={0} step={0.5} />
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Bedtime</label>
                <input type="time" value={form.sleepTiming}
                  onChange={(e) => set("sleepTiming", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Diet */}
      <div className="space-y-4">
        <SectionHeader label="Diet & Nutrition" icon={Utensils} open={dietOpen} onToggle={() => setDietOpen(!dietOpen)} />
        {dietOpen && (
          <div className="space-y-4 pl-1">
            <MetricSlider label="Nutrition Quality" value={form.diet} onChange={(v) => set("diet", v)} />
            <MetricSlider label="Hydration" value={form.dietHydration} onChange={(v) => set("dietHydration", v)} />
            <div className="grid sm:grid-cols-3 gap-4">
              <NumberInput label="Time Before Match (hrs)" value={form.dietTimeBeforeMatch}
                onChange={(v) => set("dietTimeBeforeMatch", v)} placeholder="e.g. 2" min={0} step={0.5} />
              <NumberInput label="Meals Before Match" value={form.dietMeals}
                onChange={(v) => set("dietMeals", v)} placeholder="e.g. 2" />
              <NumberInput label="Snacks Before Match" value={form.dietSnacks}
                onChange={(v) => set("dietSnacks", v)} placeholder="e.g. 1" />
            </div>
          </div>
        )}
      </div>

      {/* Physical Readiness */}
      <div className="space-y-4">
        <SectionHeader label="Physical Readiness" icon={Dumbbell} open={condOpen} onToggle={() => setCondOpen(!condOpen)} />
        {condOpen && (
          <div className="pl-1">
            <MetricSlider label="Physical Readiness" value={form.conditioning} onChange={(v) => set("conditioning", v)} />
          </div>
        )}
      </div>

      {/* Mental Focus */}
      <div className="space-y-4">
        <SectionHeader label="Mental Focus" icon={Brain} open={mentalOpen} onToggle={() => setMentalOpen(!mentalOpen)} />
        {mentalOpen && (
          <div className="pl-1">
            <MetricSlider label="Mental Focus" value={form.mental} onChange={(v) => set("mental", v)} />
          </div>
        )}
      </div>

      {/* Warm-Up */}
      <div className="space-y-4">
        <SectionHeader label="Warm-Up & Recovery" icon={Clock} open={warmOpen} onToggle={() => setWarmOpen(!warmOpen)} />
        {warmOpen && (
          <div className="space-y-4 pl-1">
            <div className="grid sm:grid-cols-2 gap-4">
              <NumberInput label="Stretching Duration (min)" value={form.warmUpStretching}
                onChange={(v) => set("warmUpStretching", v)} placeholder="e.g. 10" />
              <NumberInput label="Physical Warm-Up Duration (min)" value={form.warmUpPhysical}
                onChange={(v) => set("warmUpPhysical", v)} placeholder="e.g. 15" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Recovery Notes</label>
              <input value={form.warmUpRecovery} onChange={(e) => set("warmUpRecovery", e.target.value)}
                placeholder="Ice bath, foam rolling, etc."
                className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
          </div>
        )}
      </div>

      {/* Notes */}
      <div>
        <label className="text-sm text-muted-foreground mb-1 block">Notes (optional)</label>
        <textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3}
          placeholder="Anything else worth noting..."
          className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
      </div>

      {/* Tags */}
      <div>
        <p className="text-sm text-muted-foreground mb-2">Tags</p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_TAGS.map((tag) => (
            <button key={tag} type="button" onClick={() => toggleTag(tag)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                form.tags.includes(tag)
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-muted-foreground hover:bg-secondary/80"
              }`}>
              {tag}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={() => onSave(form)} disabled={saving}
          className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          Save Entry
        </button>
        <button onClick={onCancel}
          className="px-5 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:text-foreground transition-colors">
          Cancel
        </button>
      </div>
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Metrics() {
  const { currentUser } = useAuth();
  const { toast } = useToast();

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const today = new Date().toISOString().split("T")[0];

  async function loadEntries() {
    if (!currentUser) return;
    const data = await getUserJournalEntries(currentUser.uid);
    setEntries(data);
  }

  useEffect(() => {
    if (!currentUser) return;
    loadEntries().finally(() => setLoading(false));
  }, [currentUser]);

  async function handleSave(form: FormState) {
    if (!currentUser) return;
    setSaving(true);
    try {
      const data = formToEntry(form, currentUser.uid);
      if (editingEntry?.id) {
        await updateJournalEntry(editingEntry.id, data);
        toast({ title: "Entry updated!" });
      } else {
        await logJournalEntry(data);
        toast({ title: "Journal entry saved!" });
      }
      await loadEntries();
      setShowForm(false);
      setEditingEntry(null);
    } catch {
      toast({ title: "Failed to save entry", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteJournalEntry(id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
      setConfirmDeleteId(null);
      if (expandedId === id) setExpandedId(null);
      toast({ title: "Entry deleted" });
    } catch {
      toast({ title: "Failed to delete entry", variant: "destructive" });
    }
  }

  function startEdit(entry: JournalEntry) {
    setEditingEntry(entry);
    setShowForm(true);
    setExpandedId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelForm() {
    setShowForm(false);
    setEditingEntry(null);
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Performance Journal</h1>
            <p className="text-muted-foreground mt-1">Track daily wellness — data powers your Predictions page.</p>
          </div>
          {!showForm && (
            <button onClick={() => { setShowForm(true); setEditingEntry(null); }}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity">
              <Plus className="w-4 h-4" /> New Entry
            </button>
          )}
        </div>

        {/* 7-day summary */}
        <SummaryBar entries={entries} />

        {/* Form */}
        {showForm && (
          <EntryForm
            initialForm={editingEntry ? entryToForm(editingEntry) : blankForm(today)}
            today={today}
            saving={saving}
            onSave={handleSave}
            onCancel={cancelForm}
          />
        )}

        {/* Delete confirm dialog */}
        <AnimatePresence>
          {confirmDeleteId && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }}
                className="bg-card border border-border rounded-xl p-6 max-w-sm w-full space-y-4">
                <p className="font-semibold text-foreground">Delete this journal entry?</p>
                <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
                <div className="flex gap-3">
                  <button onClick={() => handleDelete(confirmDeleteId)}
                    className="flex-1 py-2 rounded-lg bg-destructive text-destructive-foreground text-sm font-medium hover:opacity-90">
                    Delete
                  </button>
                  <button onClick={() => setConfirmDeleteId(null)}
                    className="flex-1 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:text-foreground">
                    Cancel
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Entry list */}
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-20 text-muted-foreground">
            <Brain className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p className="font-medium text-foreground">No journal entries yet</p>
            <p className="text-sm mt-1">Start logging daily check-ins to unlock predictions & insights</p>
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry, i) => {
              const hasRatings = entry.sleep > 0 || entry.diet > 0 || entry.conditioning > 0 || entry.mental > 0;
              const linkedCount = entry.linkedActivityIds?.length ?? 0;
              return (
                <motion.div key={entry.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.04, 0.4) }}
                  className="rounded-xl bg-card border border-border overflow-hidden">

                  <button onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id!)}
                    className="w-full flex items-center justify-between p-5 hover:bg-secondary/20 transition-colors">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground flex-shrink-0">
                        <Calendar className="w-3 h-3" />
                        <span className="font-medium text-foreground">{entry.date}</span>
                      </div>
                      {hasRatings && (
                        <div className="hidden sm:flex gap-1.5">
                          {METRICS.map(({ key, shortLabel }) => {
                            const v = entry[key];
                            if (!v) return null;
                            const cls = ratingCls(v);
                            return (
                              <span key={key} className={`text-xs font-medium px-2 py-0.5 rounded-full ${cls.badge}`}>
                                {shortLabel}: {v}
                              </span>
                            );
                          })}
                        </div>
                      )}
                      {linkedCount > 0 && (
                        <span className="hidden md:flex items-center gap-1 text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                          <Link2 className="w-3 h-3" /> {linkedCount} activit{linkedCount === 1 ? "y" : "ies"}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {entry.tags.length > 0 && (
                        <span className="text-xs text-muted-foreground">{entry.tags.length} tags</span>
                      )}
                      <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${expandedId === entry.id ? "rotate-180" : ""}`} />
                    </div>
                  </button>

                  {expandedId === entry.id && (
                    <motion.div initial={{ height: 0 }} animate={{ height: "auto" }}
                      className="border-t border-border px-5 py-4 space-y-4">

                      {/* Metric bars */}
                      {hasRatings && (
                        <div className="grid sm:grid-cols-2 gap-3">
                          {METRICS.map(({ key, label, icon: Icon }) => {
                            const v = entry[key];
                            if (!v) return null;
                            const cls = ratingCls(v);
                            const pct = ((v - 1) / 9) * 100;
                            return (
                              <div key={key} className="space-y-1">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="flex items-center gap-1 text-muted-foreground">
                                    <Icon className="w-3 h-3" /> {label}
                                  </span>
                                  <span className={`font-bold ${cls.text}`}>{v}/10 — {ratingWord(v)}</span>
                                </div>
                                <div className="h-1.5 rounded-full bg-secondary">
                                  <div className={`h-full rounded-full ${cls.fill}`} style={{ width: `${pct}%` }} />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Sleep details */}
                      {(entry.sleepDetails?.duration || entry.sleepDetails?.timing) && (
                        <div className="flex flex-wrap gap-3 text-xs">
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <Moon className="w-3 h-3" />
                            {entry.sleepDetails.duration != null && <span>{entry.sleepDetails.duration}h sleep</span>}
                            {entry.sleepDetails.timing && <span>· Bedtime {entry.sleepDetails.timing}</span>}
                          </span>
                        </div>
                      )}

                      {/* Diet details */}
                      {entry.dietDetails && (entry.dietDetails.hydration || entry.dietDetails.mealsBeforeMatch != null || entry.dietDetails.snacksBeforeMatch != null) && (
                        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                          <Droplets className="w-3 h-3 mt-0.5" />
                          {entry.dietDetails.hydration != null && (
                            <span>Hydration: {entry.dietDetails.hydration}/10</span>
                          )}
                          {entry.dietDetails.mealsBeforeMatch != null && (
                            <span>· {entry.dietDetails.mealsBeforeMatch} meal{entry.dietDetails.mealsBeforeMatch !== 1 ? "s" : ""}</span>
                          )}
                          {entry.dietDetails.snacksBeforeMatch != null && (
                            <span>· {entry.dietDetails.snacksBeforeMatch} snack{entry.dietDetails.snacksBeforeMatch !== 1 ? "s" : ""}</span>
                          )}
                          {entry.dietDetails.timeBeforeMatch != null && (
                            <span>· Last ate {entry.dietDetails.timeBeforeMatch}h before</span>
                          )}
                        </div>
                      )}

                      {/* Warm-up details */}
                      {entry.warmUpDetails && (entry.warmUpDetails.stretchingDuration || entry.warmUpDetails.physicalWarmUpDuration || entry.warmUpDetails.recovery) && (
                        <div className="text-xs text-muted-foreground space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <Clock className="w-3 h-3" />
                            <span className="font-medium text-foreground">Warm-Up</span>
                          </div>
                          <div className="pl-4 flex flex-wrap gap-3">
                            {entry.warmUpDetails.stretchingDuration != null && (
                              <span>Stretching: {entry.warmUpDetails.stretchingDuration} min</span>
                            )}
                            {entry.warmUpDetails.physicalWarmUpDuration != null && (
                              <span>Physical: {entry.warmUpDetails.physicalWarmUpDuration} min</span>
                            )}
                            {entry.warmUpDetails.recovery && (
                              <span>Recovery: {entry.warmUpDetails.recovery}</span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Linked activities */}
                      {linkedCount > 0 && (
                        <div className="flex items-center gap-2 text-xs text-primary">
                          <Link2 className="w-3 h-3" />
                          <span>{linkedCount} linked activit{linkedCount === 1 ? "y" : "ies"} on this date</span>
                        </div>
                      )}

                      {entry.notes && (
                        <p className="text-sm text-foreground whitespace-pre-wrap">{entry.notes}</p>
                      )}

                      {entry.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {entry.tags.map((tag) => (
                            <span key={tag} className="text-xs px-2.5 py-1 rounded-lg bg-primary/10 text-primary font-medium">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Edit / Delete actions */}
                      <div className="flex gap-2 pt-1 border-t border-border">
                        <button onClick={() => startEdit(entry)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs font-medium hover:bg-secondary/80 transition-colors">
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button onClick={() => setConfirmDeleteId(entry.id!)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive text-xs font-medium hover:bg-destructive/20 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
