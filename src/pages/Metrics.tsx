import DashboardLayout from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import {
  Plus, Calendar, ChevronDown, Loader2,
  Moon, Utensils, Dumbbell, Brain,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { logJournalEntry, getUserJournalEntries, JournalEntry } from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";

// ─── Constants ────────────────────────────────────────────────────────────────

const SUGGESTED_TAGS = [
  "Sleep", "Diet", "Hydration", "Conditioning", "Forehand", "Backhand",
  "Serve", "Mental", "Movement", "Recovery", "Match", "Training",
];

type MetricKey = "sleep" | "diet" | "conditioning" | "mental";

const METRICS: { key: MetricKey; label: string; shortLabel: string; icon: typeof Moon }[] = [
  { key: "sleep",        label: "Sleep Quality",      shortLabel: "Sleep",   icon: Moon },
  { key: "diet",         label: "Nutrition / Diet",    shortLabel: "Diet",    icon: Utensils },
  { key: "conditioning", label: "Physical Readiness",  shortLabel: "Physical",icon: Dumbbell },
  { key: "mental",       label: "Mental Focus",        shortLabel: "Mental",  icon: Brain },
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

function MetricSlider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  const cls = ratingCls(value);
  const pct = ((value - 1) / 9) * 100;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{label}</span>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cls.badge}`}>
            {ratingWord(value)}
          </span>
          <span className={`text-xl font-display font-bold w-7 text-right ${cls.text}`}>
            {value}
          </span>
        </div>
      </div>

      {/* Custom track */}
      <div className="relative h-2 rounded-full bg-secondary">
        <div
          className={`absolute left-0 top-0 h-full rounded-full transition-all ${cls.fill}`}
          style={{ width: `${pct}%` }}
        />
        <div
          className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-background ${cls.fill} transition-all`}
          style={{ left: `calc(${pct}% - 8px)` }}
        />
        <input
          type="range"
          min={1}
          max={10}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>

      <div className="flex justify-between text-xs text-muted-foreground">
        <span>1 — Poor</span>
        <span>10 — Excellent</span>
      </div>
    </div>
  );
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

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Metrics() {
  const { currentUser } = useAuth();
  const { toast } = useToast();

  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const today = new Date().toISOString().split("T")[0];
  const [form, setForm] = useState({
    date: today,
    sleep: 5,
    diet: 5,
    conditioning: 5,
    mental: 5,
    notes: "",
    tags: [] as string[],
  });

  useEffect(() => {
    if (!currentUser) return;
    getUserJournalEntries(currentUser.uid)
      .then(setEntries)
      .finally(() => setLoading(false));
  }, [currentUser]);

  function setMetric(key: MetricKey, val: number) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  function toggleTag(tag: string) {
    setForm((f) => ({
      ...f,
      tags: f.tags.includes(tag) ? f.tags.filter((t) => t !== tag) : [...f.tags, tag],
    }));
  }

  function resetForm() {
    setForm({ date: today, sleep: 5, diet: 5, conditioning: 5, mental: 5, notes: "", tags: [] });
    setShowForm(false);
  }

  async function handleSave() {
    if (!currentUser) return;
    setSaving(true);
    try {
      await logJournalEntry({
        userId: currentUser.uid,
        sleep: form.sleep,
        diet: form.diet,
        conditioning: form.conditioning,
        mental: form.mental,
        notes: form.notes,
        tags: form.tags,
        date: form.date,
      });
      const updated = await getUserJournalEntries(currentUser.uid);
      setEntries(updated);
      resetForm();
      toast({ title: "Journal entry saved!" });
    } catch {
      toast({ title: "Failed to save entry", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Performance Journal</h1>
            <p className="text-muted-foreground mt-1">
              Rate your daily metrics — data powers your Predictions page.
            </p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity"
          >
            <Plus className="w-4 h-4" /> New Entry
          </button>
        </div>

        {/* 7-day summary */}
        <SummaryBar entries={entries} />

        {/* New entry form */}
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="p-6 rounded-xl bg-card border border-border space-y-6"
          >
            <h2 className="font-display font-semibold text-foreground">Today's Check-in</h2>

            {/* Date */}
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Date</label>
              <input
                type="date"
                value={form.date}
                max={today}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Metric sliders */}
            <div className="space-y-5">
              <p className="text-sm font-medium text-foreground">Rate today on a scale of 1–10</p>
              <div className="grid md:grid-cols-2 gap-6">
                {METRICS.map(({ key, label, icon: Icon }) => (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium text-foreground">{label}</span>
                    </div>
                    <MetricSlider
                      label=""
                      value={form[key]}
                      onChange={(v) => setMetric(key, v)}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Notes (optional)</label>
              <textarea
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                rows={4}
                placeholder="Anything else worth noting — what you trained, how a match went, what's on your mind..."
                className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>

            {/* Tags */}
            <div>
              <p className="text-sm text-muted-foreground mb-2">Tags</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                      form.tags.includes(tag)
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Entry
              </button>
              <button
                onClick={resetForm}
                className="px-5 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:text-foreground transition-colors"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        )}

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
              return (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.04, 0.4) }}
                  className="rounded-xl bg-card border border-border overflow-hidden"
                >
                  <button
                    onClick={() => setExpandedId(expandedId === entry.id ? null : entry.id!)}
                    className="w-full flex items-center justify-between p-5 hover:bg-secondary/20 transition-colors"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground flex-shrink-0">
                        <Calendar className="w-3 h-3" />
                        <span className="font-medium text-foreground">{entry.date}</span>
                      </div>

                      {/* Metric badges (only if ratings were filled) */}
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

                      {entry.notes && (
                        <p className="text-xs text-muted-foreground truncate max-w-[200px] hidden md:block">
                          {entry.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {entry.tags.length > 0 && (
                        <span className="text-xs text-muted-foreground">{entry.tags.length} tags</span>
                      )}
                      <ChevronDown
                        className={`w-4 h-4 text-muted-foreground transition-transform ${expandedId === entry.id ? "rotate-180" : ""}`}
                      />
                    </div>
                  </button>

                  {expandedId === entry.id && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: "auto" }}
                      className="border-t border-border px-5 py-4 space-y-4"
                    >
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
