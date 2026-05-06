import DashboardLayout from "@/components/DashboardLayout";
import { motion, AnimatePresence } from "framer-motion";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Plus, Calendar, CheckCircle, Clock, XCircle, MessageSquare,
  ChevronDown, Dumbbell, Target, Loader2, AlarmClock, MapPin, RefreshCw,
  Trash2, Pencil, Link2, Settings, X, Check,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  getUserMatches, createMatch, confirmMatch, rejectMatch, resubmitMatch,
  updateMatchNotes, deleteMatch,
  getUserTrainingSessions, logTrainingSession, updateTrainingSession, deleteTrainingSession,
  getPastAcceptedChallenges, linkChallengeToMatch,
  getUserCustomActivityTypes, createCustomActivityType, deleteCustomActivityType,
  getUserJournalEntries,
  Match, TrainingSession, Challenge, CustomActivityType, JournalEntry,
  HittingDetails, GymDetails, getAllPlayers, UserProfile,
} from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";

// ─── Types ────────────────────────────────────────────────────────────────────

type ApprovalStatus = "pending" | "confirmed" | "rejected";

const statusConfig: Record<ApprovalStatus, { icon: typeof CheckCircle; label: string; className: string }> = {
  confirmed: { icon: CheckCircle, label: "Confirmed", className: "text-primary" },
  pending:   { icon: Clock,        label: "Pending",   className: "text-amber-400" },
  rejected:  { icon: XCircle,      label: "Disputed",  className: "text-destructive" },
};

const trainingTypeLabel: Record<string, string> = {
  hitting: "Hitting Session",
  serve: "Serve Practice",
  footwork: "Footwork Drills",
  gym: "Gym Session",
  cardio: "Cardio",
  "match-play": "Match Play",
  custom: "Custom",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function CheckItem({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer group">
      <div onClick={() => onChange(!checked)}
        className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-colors cursor-pointer ${
          checked ? "bg-primary border-primary" : "border-border group-hover:border-primary/50"
        }`}>
        {checked && <Check className="w-2.5 h-2.5 text-primary-foreground" />}
      </div>
      <span className="text-sm text-foreground">{label}</span>
    </label>
  );
}

function SubSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{title}</p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pl-1">{children}</div>
    </div>
  );
}

function SectionBlock({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="space-y-3">
      <button type="button" onClick={() => setOpen(!open)}
        className="flex items-center gap-2 text-sm font-semibold text-foreground hover:opacity-80 transition-opacity">
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
        {title}
      </button>
      {open && <div className="pl-2 space-y-3">{children}</div>}
    </div>
  );
}

function MetricSlider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  const pct = ((value - 1) / 9) * 100;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{label}</span><span className="font-bold text-foreground">{value}/10</span>
      </div>
      <div className="relative h-2 rounded-full bg-secondary">
        <div className="absolute left-0 top-0 h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
        <input type="range" min={1} max={10} value={value} onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
      </div>
    </div>
  );
}

// ─── Default Hitting State ────────────────────────────────────────────────────

function blankHitting(): HittingDetails {
  return {
    forehand: {}, backhand: {},
    serve: { flat: {}, slice: {}, kick: {} },
    volley: { forehand: {}, backhand: {} },
    movement: {}, mental: {},
  };
}

function blankGym(): GymDetails {
  return { cardioLength: undefined, weightTrainingLength: undefined, upperBody: {}, lowerBody: {}, cardioTypes: {}, difficulty: 5 };
}

// ─── Hitting Details Section ──────────────────────────────────────────────────

function HittingDetailsSection({ value, onChange }: { value: HittingDetails; onChange: (v: HittingDetails) => void }) {
  function toggleFH(k: keyof HittingDetails["forehand"]) {
    onChange({ ...value, forehand: { ...value.forehand, [k]: !value.forehand[k] } });
  }
  function toggleBH(k: keyof HittingDetails["backhand"]) {
    onChange({ ...value, backhand: { ...value.backhand, [k]: !value.backhand[k] } });
  }
  function toggleFlat(k: keyof NonNullable<HittingDetails["serve"]["flat"]>) {
    onChange({ ...value, serve: { ...value.serve, flat: { ...value.serve.flat, [k]: !value.serve.flat?.[k] } } });
  }
  function toggleSlice(k: keyof NonNullable<HittingDetails["serve"]["slice"]>) {
    onChange({ ...value, serve: { ...value.serve, slice: { ...value.serve.slice, [k]: !value.serve.slice?.[k] } } });
  }
  function toggleKick(k: keyof NonNullable<HittingDetails["serve"]["kick"]>) {
    onChange({ ...value, serve: { ...value.serve, kick: { ...value.serve.kick, [k]: !value.serve.kick?.[k] } } });
  }
  function toggleVolleyFH(k: keyof NonNullable<HittingDetails["volley"]["forehand"]>) {
    onChange({ ...value, volley: { ...value.volley, forehand: { ...value.volley.forehand, [k]: !value.volley.forehand?.[k] } } });
  }
  function toggleVolleyBH(k: keyof NonNullable<HittingDetails["volley"]["backhand"]>) {
    onChange({ ...value, volley: { ...value.volley, backhand: { ...value.volley.backhand, [k]: !value.volley.backhand?.[k] } } });
  }
  function toggleMov(k: keyof HittingDetails["movement"]) {
    onChange({ ...value, movement: { ...value.movement, [k]: !value.movement[k] } });
  }
  function toggleMental(k: keyof HittingDetails["mental"]) {
    onChange({ ...value, mental: { ...value.mental, [k]: !value.mental[k] } });
  }

  return (
    <div className="space-y-4 p-4 rounded-xl bg-secondary/30 border border-border">
      <p className="text-sm font-semibold text-foreground">Session Focus</p>

      <SectionBlock title="Forehand">
        <SubSection title="Strokes">
          <CheckItem label="Topspin" checked={!!value.forehand.topspin} onChange={() => toggleFH("topspin")} />
          <CheckItem label="Slice" checked={!!value.forehand.slice} onChange={() => toggleFH("slice")} />
          <CheckItem label="Baseline" checked={!!value.forehand.baseline} onChange={() => toggleFH("baseline")} />
          <CheckItem label="Short ball" checked={!!value.forehand.shortBall} onChange={() => toggleFH("shortBall")} />
        </SubSection>
      </SectionBlock>

      <SectionBlock title="Backhand">
        <SubSection title="Strokes">
          <CheckItem label="Topspin" checked={!!value.backhand.topspin} onChange={() => toggleBH("topspin")} />
          <CheckItem label="Slice" checked={!!value.backhand.slice} onChange={() => toggleBH("slice")} />
          <CheckItem label="Baseline" checked={!!value.backhand.baseline} onChange={() => toggleBH("baseline")} />
          <CheckItem label="Short ball" checked={!!value.backhand.shortBall} onChange={() => toggleBH("shortBall")} />
        </SubSection>
      </SectionBlock>

      <SectionBlock title="Serve">
        <SubSection title="Flat Serve">
          <CheckItem label="T serve" checked={!!value.serve.flat?.t} onChange={() => toggleFlat("t")} />
          <CheckItem label="Wide serve" checked={!!value.serve.flat?.wide} onChange={() => toggleFlat("wide")} />
          <CheckItem label="Body serve" checked={!!value.serve.flat?.body} onChange={() => toggleFlat("body")} />
        </SubSection>
        <SubSection title="Slice Serve">
          <CheckItem label="Ad court" checked={!!value.serve.slice?.adCourt} onChange={() => toggleSlice("adCourt")} />
          <CheckItem label="Deuce court" checked={!!value.serve.slice?.deuceCourt} onChange={() => toggleSlice("deuceCourt")} />
        </SubSection>
        <SubSection title="Kick Serve">
          <CheckItem label="T serve" checked={!!value.serve.kick?.t} onChange={() => toggleKick("t")} />
          <CheckItem label="Wide serve" checked={!!value.serve.kick?.wide} onChange={() => toggleKick("wide")} />
          <CheckItem label="Body serve" checked={!!value.serve.kick?.body} onChange={() => toggleKick("body")} />
        </SubSection>
      </SectionBlock>

      <SectionBlock title="Volley">
        <SubSection title="Forehand Volley">
          <CheckItem label="Drop volley" checked={!!value.volley.forehand?.dropVolley} onChange={() => toggleVolleyFH("dropVolley")} />
          <CheckItem label="Deep volley" checked={!!value.volley.forehand?.deepVolley} onChange={() => toggleVolleyFH("deepVolley")} />
        </SubSection>
        <SubSection title="Backhand Volley">
          <CheckItem label="Drop volley" checked={!!value.volley.backhand?.dropVolley} onChange={() => toggleVolleyBH("dropVolley")} />
          <CheckItem label="Deep volley" checked={!!value.volley.backhand?.deepVolley} onChange={() => toggleVolleyBH("deepVolley")} />
        </SubSection>
      </SectionBlock>

      <SectionBlock title="Movement">
        <SubSection title="">
          <CheckItem label="Lateral" checked={!!value.movement.lateral} onChange={() => toggleMov("lateral")} />
          <CheckItem label="Crossover" checked={!!value.movement.crossover} onChange={() => toggleMov("crossover")} />
          <CheckItem label="Forward sprint" checked={!!value.movement.forwardSprint} onChange={() => toggleMov("forwardSprint")} />
          <CheckItem label="Recovery" checked={!!value.movement.recovery} onChange={() => toggleMov("recovery")} />
          <CheckItem label="At the net" checked={!!value.movement.atNet} onChange={() => toggleMov("atNet")} />
          <CheckItem label="Split step" checked={!!value.movement.splitStep} onChange={() => toggleMov("splitStep")} />
        </SubSection>
      </SectionBlock>

      <SectionBlock title="Mental">
        <SubSection title="">
          <CheckItem label="Happiness" checked={!!value.mental.happiness} onChange={() => toggleMental("happiness")} />
          <CheckItem label="Anger" checked={!!value.mental.anger} onChange={() => toggleMental("anger")} />
          <CheckItem label="Frustration" checked={!!value.mental.frustration} onChange={() => toggleMental("frustration")} />
          <CheckItem label="Pressure points" checked={!!value.mental.pressurePoints} onChange={() => toggleMental("pressurePoints")} />
        </SubSection>
      </SectionBlock>
    </div>
  );
}

// ─── Gym Details Section ──────────────────────────────────────────────────────

function GymDetailsSection({ value, onChange }: { value: GymDetails; onChange: (v: GymDetails) => void }) {
  function toggleUB(k: keyof NonNullable<GymDetails["upperBody"]>) {
    onChange({ ...value, upperBody: { ...value.upperBody, [k]: !value.upperBody?.[k] } });
  }
  function toggleLB(k: keyof NonNullable<GymDetails["lowerBody"]>) {
    onChange({ ...value, lowerBody: { ...value.lowerBody, [k]: !value.lowerBody?.[k] } });
  }
  function toggleCardio(k: keyof NonNullable<GymDetails["cardioTypes"]>) {
    onChange({ ...value, cardioTypes: { ...value.cardioTypes, [k]: !value.cardioTypes?.[k] } });
  }

  return (
    <div className="space-y-4 p-4 rounded-xl bg-secondary/30 border border-border">
      <p className="text-sm font-semibold text-foreground">Gym Session Details</p>

      {/* Time split */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Cardio Length (min)</label>
          <input type="number" min={0} value={value.cardioLength ?? ""}
            onChange={(e) => onChange({ ...value, cardioLength: e.target.value ? Number(e.target.value) : undefined })}
            placeholder="e.g. 20"
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Weight Training Length (min)</label>
          <input type="number" min={0} value={value.weightTrainingLength ?? ""}
            onChange={(e) => onChange({ ...value, weightTrainingLength: e.target.value ? Number(e.target.value) : undefined })}
            placeholder="e.g. 40"
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
      </div>

      {/* Body sections */}
      <SectionBlock title="Body Sections Trained">
        <SubSection title="Upper Body">
          <CheckItem label="Biceps" checked={!!value.upperBody?.biceps} onChange={() => toggleUB("biceps")} />
          <CheckItem label="Triceps" checked={!!value.upperBody?.triceps} onChange={() => toggleUB("triceps")} />
          <CheckItem label="Chest" checked={!!value.upperBody?.chest} onChange={() => toggleUB("chest")} />
          <CheckItem label="Shoulders" checked={!!value.upperBody?.shoulders} onChange={() => toggleUB("shoulders")} />
        </SubSection>
        <SubSection title="Lower Body">
          <CheckItem label="Calves" checked={!!value.lowerBody?.calves} onChange={() => toggleLB("calves")} />
          <CheckItem label="Quads" checked={!!value.lowerBody?.quads} onChange={() => toggleLB("quads")} />
          <CheckItem label="Glutes" checked={!!value.lowerBody?.glutes} onChange={() => toggleLB("glutes")} />
          <CheckItem label="Hamstrings" checked={!!value.lowerBody?.hamstrings} onChange={() => toggleLB("hamstrings")} />
        </SubSection>
        <SubSection title="Full Body">
          <CheckItem label="Full body session" checked={!!value.fullBody}
            onChange={(v) => onChange({ ...value, fullBody: v })} />
        </SubSection>
      </SectionBlock>

      {/* Cardio types */}
      <SectionBlock title="Cardio Types">
        <SubSection title="">
          <CheckItem label="Running" checked={!!value.cardioTypes?.running} onChange={() => toggleCardio("running")} />
          <CheckItem label="Cycling" checked={!!value.cardioTypes?.cycling} onChange={() => toggleCardio("cycling")} />
          <CheckItem label="Ski machine" checked={!!value.cardioTypes?.skiMachine} onChange={() => toggleCardio("skiMachine")} />
          <CheckItem label="Rowing" checked={!!value.cardioTypes?.rowing} onChange={() => toggleCardio("rowing")} />
        </SubSection>
      </SectionBlock>

      {/* Difficulty */}
      <MetricSlider label="Workout Difficulty" value={value.difficulty ?? 5}
        onChange={(v) => onChange({ ...value, difficulty: v })} />
    </div>
  );
}

// ─── Training Form ────────────────────────────────────────────────────────────

interface TrainingFormValues {
  type: string; duration: string; date: string; notes: string;
  hittingDetails: HittingDetails; gymDetails: GymDetails;
  customTypeId: string; customTypeName: string; difficulty: number;
}

function blankTrainingForm(): TrainingFormValues {
  return {
    type: "hitting", duration: "60", date: new Date().toISOString().split("T")[0],
    notes: "", hittingDetails: blankHitting(), gymDetails: blankGym(),
    customTypeId: "", customTypeName: "", difficulty: 5,
  };
}

function TrainingForm({
  onSave, onCancel, customTypes, initialValues,
}: {
  onSave: (data: TrainingFormValues) => Promise<void>;
  onCancel?: () => void;
  customTypes: CustomActivityType[];
  initialValues?: Partial<TrainingFormValues>;
}) {
  const [form, setForm] = useState<TrainingFormValues>({ ...blankTrainingForm(), ...initialValues });
  const [saving, setSaving] = useState(false);

  function set<K extends keyof TrainingFormValues>(k: K, v: TrainingFormValues[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const isHitting = form.type === "hitting" || form.type === "match-play";
  const isGym = form.type === "gym";
  const isCustom = form.type === "custom";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.duration || !form.date) return;
    setSaving(true);
    await onSave(form);
    setSaving(false);
  }

  return (
    <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
      onSubmit={handleSubmit}
      className="p-6 rounded-xl bg-card border border-border space-y-5">
      <h2 className="font-display font-semibold text-foreground">
        {initialValues ? "Edit Training Session" : "New Training Session"}
      </h2>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Type */}
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Type</label>
          <select value={form.type} onChange={(e) => set("type", e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary">
            <option value="hitting">Hitting Session</option>
            <option value="match-play">Match Play</option>
            <option value="serve">Serve Practice</option>
            <option value="footwork">Footwork Drills</option>
            <option value="gym">Gym Session</option>
            <option value="cardio">Cardio</option>
            {customTypes.length > 0 && <option value="custom">Custom Type</option>}
          </select>
        </div>

        {/* Duration */}
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Duration (minutes)</label>
          <input type="number" value={form.duration} onChange={(e) => set("duration", e.target.value)}
            min="1" required
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>

        {/* Date */}
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Date</label>
          <input type="date" value={form.date} onChange={(e) => set("date", e.target.value)} required
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>

        {/* Custom type selector */}
        {isCustom && customTypes.length > 0 && (
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Custom Type</label>
            <select value={form.customTypeId}
              onChange={(e) => {
                const ct = customTypes.find((c) => c.id === e.target.value);
                set("customTypeId", e.target.value);
                set("customTypeName", ct?.name ?? "");
              }}
              className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary">
              <option value="">Select type...</option>
              {customTypes.map((ct) => (
                <option key={ct.id} value={ct.id}>{ct.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Custom type difficulty */}
      {isCustom && form.customTypeId && (() => {
        const ct = customTypes.find((c) => c.id === form.customTypeId);
        return ct?.trackDifficulty ? (
          <MetricSlider label="Difficulty" value={form.difficulty} onChange={(v) => set("difficulty", v)} />
        ) : null;
      })()}

      {/* Hitting details */}
      {isHitting && (
        <HittingDetailsSection value={form.hittingDetails}
          onChange={(v) => set("hittingDetails", v)} />
      )}

      {/* Gym details */}
      {isGym && (
        <GymDetailsSection value={form.gymDetails}
          onChange={(v) => set("gymDetails", v)} />
      )}

      {/* Notes */}
      <div>
        <label className="text-sm text-muted-foreground mb-1 block">Notes</label>
        <textarea rows={3} value={form.notes} onChange={(e) => set("notes", e.target.value)}
          placeholder="What did you focus on? Any takeaways..."
          className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
      </div>

      <div className="flex gap-3">
        <button type="submit" disabled={saving}
          className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50">
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          {initialValues ? "Update Session" : "Save Training"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}
            className="px-5 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:text-foreground transition-colors">
            Cancel
          </button>
        )}
      </div>
    </motion.form>
  );
}

// ─── Custom Activity Type Manager ──────────────────────────────────────────────

function CustomTypesManager({
  types, onAdd, onDelete,
}: {
  types: CustomActivityType[];
  onAdd: (name: string, trackDifficulty: boolean, categories: string[]) => void;
  onDelete: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [trackDiff, setTrackDiff] = useState(false);
  const [catInput, setCatInput] = useState("");
  const [cats, setCats] = useState<string[]>([]);

  function addCat() {
    const v = catInput.trim();
    if (v && !cats.includes(v)) setCats((c) => [...c, v]);
    setCatInput("");
  }

  function handleAdd() {
    if (!name.trim()) return;
    onAdd(name.trim(), trackDiff, cats);
    setName(""); setTrackDiff(false); setCats([]); setCatInput(""); setOpen(false);
  }

  return (
    <div className="rounded-xl bg-card border border-border overflow-hidden">
      <button onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-4 hover:bg-secondary/20 transition-colors">
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium text-foreground">Custom Activity Types</span>
          {types.length > 0 && (
            <span className="text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full">{types.length}</span>
          )}
        </div>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="border-t border-border p-4 space-y-4">
          {/* Existing types */}
          {types.map((ct) => (
            <div key={ct.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/50">
              <div>
                <p className="text-sm font-medium text-foreground">{ct.name}</p>
                {ct.categories.length > 0 && (
                  <p className="text-xs text-muted-foreground">{ct.categories.map((c) => c.name).join(", ")}</p>
                )}
                {ct.trackDifficulty && <p className="text-xs text-primary">Tracks difficulty</p>}
              </div>
              <button onClick={() => onDelete(ct.id!)}
                className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}

          {/* Add new */}
          <div className="space-y-3 pt-2 border-t border-border">
            <p className="text-xs font-semibold text-muted-foreground">Add New Type</p>
            <input value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Activity name (e.g. Yoga, Boxing)"
              className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />

            {/* Categories */}
            <div>
              <p className="text-xs text-muted-foreground mb-1">Categories (optional)</p>
              <div className="flex gap-2">
                <input value={catInput} onChange={(e) => setCatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCat())}
                  placeholder="e.g. Plyometrics"
                  className="flex-1 px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
                <button type="button" onClick={addCat}
                  className="px-3 py-2 rounded-lg bg-secondary border border-border text-sm hover:bg-secondary/80">
                  Add
                </button>
              </div>
              {cats.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {cats.map((c) => (
                    <span key={c} className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg bg-primary/10 text-primary">
                      {c}
                      <button onClick={() => setCats((p) => p.filter((x) => x !== c))}><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={trackDiff} onChange={(e) => setTrackDiff(e.target.checked)} className="rounded" />
              <span className="text-sm text-muted-foreground">Track difficulty (1–10)</span>
            </label>

            <button type="button" onClick={handleAdd} disabled={!name.trim()}
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 disabled:opacity-50">
              Create Type
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Hitting Details Summary (read-only) ──────────────────────────────────────

function HittingDetailsSummary({ d }: { d: HittingDetails }) {
  const items: string[] = [];
  if (d.forehand.topspin) items.push("FH Topspin");
  if (d.forehand.slice) items.push("FH Slice");
  if (d.forehand.baseline) items.push("FH Baseline");
  if (d.forehand.shortBall) items.push("FH Short ball");
  if (d.backhand.topspin) items.push("BH Topspin");
  if (d.backhand.slice) items.push("BH Slice");
  if (d.backhand.baseline) items.push("BH Baseline");
  if (d.backhand.shortBall) items.push("BH Short ball");
  if (d.serve.flat?.t) items.push("Flat T");
  if (d.serve.flat?.wide) items.push("Flat Wide");
  if (d.serve.flat?.body) items.push("Flat Body");
  if (d.serve.slice?.adCourt) items.push("Slice Ad");
  if (d.serve.slice?.deuceCourt) items.push("Slice Deuce");
  if (d.serve.kick?.t) items.push("Kick T");
  if (d.serve.kick?.wide) items.push("Kick Wide");
  if (d.serve.kick?.body) items.push("Kick Body");
  if (d.volley.forehand?.dropVolley) items.push("FH Drop volley");
  if (d.volley.forehand?.deepVolley) items.push("FH Deep volley");
  if (d.volley.backhand?.dropVolley) items.push("BH Drop volley");
  if (d.volley.backhand?.deepVolley) items.push("BH Deep volley");
  if (d.movement.lateral) items.push("Lateral");
  if (d.movement.crossover) items.push("Crossover");
  if (d.movement.forwardSprint) items.push("Forward sprint");
  if (d.movement.recovery) items.push("Recovery run");
  if (d.movement.atNet) items.push("At the net");
  if (d.movement.splitStep) items.push("Split step");
  if (d.mental.happiness) items.push("Happiness");
  if (d.mental.anger) items.push("Anger");
  if (d.mental.frustration) items.push("Frustration");
  if (d.mental.pressurePoints) items.push("Pressure points");
  if (items.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span key={item} className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{item}</span>
      ))}
    </div>
  );
}

function GymDetailsSummary({ d }: { d: GymDetails }) {
  const items: string[] = [];
  if (d.cardioLength) items.push(`Cardio: ${d.cardioLength} min`);
  if (d.weightTrainingLength) items.push(`Weights: ${d.weightTrainingLength} min`);
  if (d.upperBody?.biceps) items.push("Biceps");
  if (d.upperBody?.triceps) items.push("Triceps");
  if (d.upperBody?.chest) items.push("Chest");
  if (d.upperBody?.shoulders) items.push("Shoulders");
  if (d.lowerBody?.calves) items.push("Calves");
  if (d.lowerBody?.quads) items.push("Quads");
  if (d.lowerBody?.glutes) items.push("Glutes");
  if (d.lowerBody?.hamstrings) items.push("Hamstrings");
  if (d.fullBody) items.push("Full body");
  if (d.cardioTypes?.running) items.push("Running");
  if (d.cardioTypes?.cycling) items.push("Cycling");
  if (d.cardioTypes?.skiMachine) items.push("Ski machine");
  if (d.cardioTypes?.rowing) items.push("Rowing");
  if (items.length === 0) return null;
  return (
    <div className="space-y-1">
      {d.difficulty != null && (
        <p className="text-xs text-muted-foreground">Difficulty: <span className="font-medium text-foreground">{d.difficulty}/10</span></p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <span key={item} className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">{item}</span>
        ))}
      </div>
    </div>
  );
}

// ─── Match Form ───────────────────────────────────────────────────────────────

function MatchForm({
  onSave, platformPlayers,
}: {
  onSave: (data: {
    opponentId?: string; opponentName: string; isPlatform: boolean;
    score: string; date: string; location: string; notes: string; didWin: boolean;
  }) => Promise<void>;
  platformPlayers: UserProfile[];
}) {
  const [isPlatform, setIsPlatform] = useState(true);
  const [opponentId, setOpponentId] = useState("");
  const [opponentName, setOpponentName] = useState("");
  const [score, setScore] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [didWin, setDidWin] = useState(true);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = isPlatform ? platformPlayers.find((p) => p.uid === opponentId)?.displayName ?? "" : opponentName;
    if (!name || !score || !date) return;
    setSaving(true);
    await onSave({ opponentId: isPlatform ? opponentId : undefined, opponentName: name, isPlatform, score, date, location, notes, didWin });
    setSaving(false);
  }

  return (
    <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
      onSubmit={handleSubmit}
      className="p-6 rounded-xl bg-card border border-border space-y-4">
      <h2 className="font-display font-semibold text-foreground">New Match</h2>
      <div className="flex gap-3">
        <button type="button" onClick={() => setIsPlatform(true)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${isPlatform ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>
          CourtSync Player
        </button>
        <button type="button" onClick={() => setIsPlatform(false)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${!isPlatform ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`}>
          External Player
        </button>
      </div>
      {isPlatform && (
        <p className="text-xs text-amber-400">
          ⚡ Matches against CourtSync players require opponent confirmation before counting on the leaderboard.
        </p>
      )}
      <div className="grid md:grid-cols-2 gap-4">
        {isPlatform ? (
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Opponent</label>
            <select value={opponentId} onChange={(e) => setOpponentId(e.target.value)} required
              className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary">
              <option value="">Select opponent...</option>
              {platformPlayers.map((p) => <option key={p.uid} value={p.uid}>{p.displayName}</option>)}
            </select>
          </div>
        ) : (
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Opponent Name</label>
            <input value={opponentName} onChange={(e) => setOpponentName(e.target.value)} required placeholder="Player name"
              className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          </div>
        )}
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Score (e.g. 6-4, 7-5)</label>
          <input value={score} onChange={(e) => setScore(e.target.value)} required placeholder="6-4, 7-5"
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Date</label>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Location</label>
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Court location"
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Result</label>
          <div className="flex gap-2">
            <button type="button" onClick={() => setDidWin(true)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${didWin ? "bg-primary/20 text-primary border border-primary/30" : "bg-secondary text-muted-foreground"}`}>
              I Won
            </button>
            <button type="button" onClick={() => setDidWin(false)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${!didWin ? "bg-destructive/20 text-destructive border border-destructive/30" : "bg-secondary text-muted-foreground"}`}>
              I Lost
            </button>
          </div>
        </div>
      </div>
      <div>
        <label className="text-sm text-muted-foreground mb-1 block">Notes</label>
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="How did the match go?"
          className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
      </div>
      <button type="submit" disabled={saving}
        className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50">
        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
        Save Match
      </button>
    </motion.form>
  );
}

// ─── Pending Result Form ──────────────────────────────────────────────────────

function PendingResultForm({ challenge, myUid, onSaved }: { challenge: Challenge; myUid: string; onSaved: () => void }) {
  const { toast } = useToast();
  const opponentName = challenge.fromId === myUid ? challenge.toName : challenge.fromName;
  const opponentId   = challenge.fromId === myUid ? challenge.toId   : challenge.fromId;
  const [score, setScore] = useState("");
  const [didWin, setDidWin] = useState(true);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!score.trim()) return;
    setSaving(true);
    try {
      const matchData: Omit<Match, "id"> = {
        player1Id: myUid,
        player1Name: challenge.fromId === myUid ? challenge.fromName : challenge.toName,
        player2Id: opponentId, player2Name: opponentName,
        score, status: "pending", date: challenge.scheduledDate, notes,
        winnerId: didWin ? myUid : opponentId,
      };
      const matchId = await createMatch(matchData);
      await linkChallengeToMatch(challenge.id!, matchId);
      toast({ title: "Result submitted — waiting for opponent confirmation" });
      onSaved();
    } catch {
      toast({ title: "Failed to save result", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
      onSubmit={handleSubmit} className="border-t border-border px-5 py-4 space-y-4 bg-secondary/10">
      <p className="text-sm font-medium text-foreground">Enter match result</p>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Score (e.g. 6-4, 7-5)</label>
          <input value={score} onChange={(e) => setScore(e.target.value)} required placeholder="6-4, 7-5"
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Result</label>
          <div className="flex gap-2">
            <button type="button" onClick={() => setDidWin(true)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${didWin ? "bg-primary/20 text-primary border border-primary/30" : "bg-secondary text-muted-foreground"}`}>
              I Won
            </button>
            <button type="button" onClick={() => setDidWin(false)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${!didWin ? "bg-destructive/20 text-destructive border border-destructive/30" : "bg-secondary text-muted-foreground"}`}>
              I Lost
            </button>
          </div>
        </div>
      </div>
      <div>
        <label className="text-xs text-muted-foreground mb-1 block">Notes (optional)</label>
        <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="How did it go?"
          className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
      </div>
      <p className="text-xs text-muted-foreground">
        Result will be sent to <strong>{opponentName}</strong> for confirmation.
      </p>
      <button type="submit" disabled={saving}
        className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 disabled:opacity-50">
        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
        Save Match Result
      </button>
    </motion.form>
  );
}

// ─── Resubmit Form ────────────────────────────────────────────────────────────

function ResubmitForm({ match, myUid, onSubmit, onCancel }: {
  match: Match; myUid: string; onSubmit: (score: string, didWin: boolean) => void; onCancel: () => void;
}) {
  const [score, setScore] = useState(match.score ?? "");
  const [didWin, setDidWin] = useState(match.winnerId === myUid);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!score.trim()) return;
    onSubmit(score.trim(), didWin);
  }

  return (
    <motion.form initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
      onSubmit={handleSubmit} className="space-y-3 pt-1">
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Corrected Score</label>
          <input value={score} onChange={(e) => setScore(e.target.value)} required placeholder="e.g. 6-4, 7-5"
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Result</label>
          <div className="flex gap-2">
            <button type="button" onClick={() => setDidWin(true)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${didWin ? "bg-primary/20 text-primary border border-primary/30" : "bg-secondary text-muted-foreground"}`}>
              I Won
            </button>
            <button type="button" onClick={() => setDidWin(false)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${!didWin ? "bg-destructive/20 text-destructive border border-destructive/30" : "bg-secondary text-muted-foreground"}`}>
              I Lost
            </button>
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        <button type="submit"
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity">
          <RefreshCw className="w-3.5 h-3.5" /> Resubmit for Approval
        </button>
        <button type="button" onClick={onCancel}
          className="px-4 py-2 rounded-lg border border-border text-muted-foreground text-xs font-medium hover:bg-secondary transition-colors">
          Cancel
        </button>
      </div>
    </motion.form>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Matches() {
  const { currentUser, userProfile } = useAuth();
  const { toast } = useToast();

  const [matches, setMatches] = useState<Match[]>([]);
  const [training, setTraining] = useState<TrainingSession[]>([]);
  const [pendingChallenges, setPendingChallenges] = useState<Challenge[]>([]);
  const [platformPlayers, setPlatformPlayers] = useState<UserProfile[]>([]);
  const [customTypes, setCustomTypes] = useState<CustomActivityType[]>([]);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>([]);
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [loadingTraining, setLoadingTraining] = useState(true);
  const [showMatchForm, setShowMatchForm] = useState(false);
  const [showTrainingForm, setShowTrainingForm] = useState(false);
  const [editingSession, setEditingSession] = useState<TrainingSession | null>(null);
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [editMatchNotes, setEditMatchNotes] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [logResultId, setLogResultId] = useState<string | null>(null);
  const [resubmitId, setResubmitId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteType, setConfirmDeleteType] = useState<"match" | "training">("training");

  async function loadAll() {
    if (!currentUser) return;
    await Promise.all([
      getUserMatches(currentUser.uid).then((m) => { setMatches(m); setLoadingMatches(false); }),
      getUserTrainingSessions(currentUser.uid).then((t) => { setTraining(t); setLoadingTraining(false); }),
      getPastAcceptedChallenges(currentUser.uid).then(setPendingChallenges),
      getAllPlayers(currentUser.uid).then(setPlatformPlayers),
      getUserCustomActivityTypes(currentUser.uid).then(setCustomTypes),
      getUserJournalEntries(currentUser.uid).then(setJournalEntries),
    ]);
  }

  useEffect(() => { loadAll(); }, [currentUser]);

  // ── Match handlers ──────────────────────────────────────────────────────────

  async function handleSaveMatch(data: {
    opponentId?: string; opponentName: string; isPlatform: boolean;
    score: string; date: string; location: string; notes: string; didWin: boolean;
  }) {
    if (!currentUser || !userProfile) return;
    try {
      const matchData: Omit<Match, "id"> = {
        player1Id: currentUser.uid, player1Name: userProfile.displayName,
        player2Id: data.opponentId ?? "external", player2Name: data.opponentName,
        score: data.score,
        status: data.isPlatform ? "pending" : "confirmed",
        date: data.date, notes: data.notes,
        winnerId: data.isPlatform ? undefined : (data.didWin ? currentUser.uid : data.opponentId ?? "external"),
      };
      if (!data.isPlatform) {
        const id = await createMatch(matchData);
        await confirmMatch(id, matchData.winnerId!);
      } else {
        await createMatch(matchData);
      }
      const updated = await getUserMatches(currentUser.uid);
      setMatches(updated);
      setShowMatchForm(false);
      toast({ title: data.isPlatform ? "Match logged — waiting for opponent confirmation" : "Match saved!" });
    } catch {
      toast({ title: "Failed to save match", variant: "destructive" });
    }
  }

  async function handleConfirmMatch(matchId: string, match: Match) {
    if (!currentUser) return;
    try {
      await confirmMatch(matchId, match.player1Id);
      const updated = await getUserMatches(currentUser.uid);
      setMatches(updated);
      toast({ title: "Match confirmed!" });
    } catch {
      toast({ title: "Failed to confirm match", variant: "destructive" });
    }
  }

  async function handleRejectMatch(matchId: string) {
    try {
      await rejectMatch(matchId);
      const updated = await getUserMatches(currentUser!.uid);
      setMatches(updated);
      toast({ title: "Match disputed" });
    } catch {
      toast({ title: "Failed to dispute match", variant: "destructive" });
    }
  }

  async function handleResubmit(matchId: string, score: string, didWin: boolean, match: Match) {
    if (!currentUser) return;
    const winnerId = didWin ? currentUser.uid : (match.player2Id === currentUser.uid ? match.player1Id : match.player2Id);
    try {
      await resubmitMatch(matchId, score, winnerId);
      const updated = await getUserMatches(currentUser.uid);
      setMatches(updated);
      setResubmitId(null);
      toast({ title: "Result resubmitted — waiting for opponent confirmation" });
    } catch {
      toast({ title: "Failed to resubmit result", variant: "destructive" });
    }
  }

  async function handleSaveMatchNotes(matchId: string) {
    try {
      await updateMatchNotes(matchId, editMatchNotes);
      setMatches((prev) => prev.map((m) => m.id === matchId ? { ...m, notes: editMatchNotes } : m));
      setEditingMatchId(null);
      toast({ title: "Notes updated!" });
    } catch {
      toast({ title: "Failed to update notes", variant: "destructive" });
    }
  }

  async function handleDeleteMatch(matchId: string) {
    try {
      await deleteMatch(matchId);
      setMatches((prev) => prev.filter((m) => m.id !== matchId));
      setConfirmDeleteId(null);
      if (expandedId === matchId) setExpandedId(null);
      toast({ title: "Match deleted" });
    } catch {
      toast({ title: "Failed to delete match", variant: "destructive" });
    }
  }

  // ── Training handlers ───────────────────────────────────────────────────────

  async function handleSaveTraining(data: TrainingFormValues) {
    if (!currentUser) return;
    try {
      const sessionData: Omit<TrainingSession, "id"> = {
        userId: currentUser.uid,
        type: data.type as any,
        duration: Number(data.duration),
        date: data.date,
        notes: data.notes,
        ...(data.type === "hitting" || data.type === "match-play" ? { hittingDetails: data.hittingDetails } : {}),
        ...(data.type === "gym" ? { gymDetails: data.gymDetails } : {}),
        ...(data.type === "custom" ? { customTypeId: data.customTypeId, customTypeName: data.customTypeName, difficulty: data.difficulty } : {}),
      };

      if (editingSession?.id) {
        await updateTrainingSession(editingSession.id, sessionData);
        toast({ title: "Session updated!" });
      } else {
        await logTrainingSession(sessionData);
        toast({ title: "Training session saved!" });
      }
      const updated = await getUserTrainingSessions(currentUser.uid);
      setTraining(updated);
      setJournalEntries(await getUserJournalEntries(currentUser.uid));
      setShowTrainingForm(false);
      setEditingSession(null);
    } catch {
      toast({ title: "Failed to save training", variant: "destructive" });
    }
  }

  async function handleDeleteTraining(id: string) {
    try {
      await deleteTrainingSession(id);
      setTraining((prev) => prev.filter((t) => t.id !== id));
      setConfirmDeleteId(null);
      if (expandedId === id) setExpandedId(null);
      toast({ title: "Session deleted" });
    } catch {
      toast({ title: "Failed to delete session", variant: "destructive" });
    }
  }

  function startEditSession(session: TrainingSession) {
    setEditingSession(session);
    setShowTrainingForm(true);
    setExpandedId(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ── Custom type handlers ────────────────────────────────────────────────────

  async function handleAddCustomType(name: string, trackDifficulty: boolean, categoryNames: string[]) {
    if (!currentUser) return;
    try {
      await createCustomActivityType({
        userId: currentUser.uid, name, trackDifficulty,
        categories: categoryNames.map((n) => ({ name: n, subCategories: [] })),
      });
      const updated = await getUserCustomActivityTypes(currentUser.uid);
      setCustomTypes(updated);
      toast({ title: `Custom type "${name}" created!` });
    } catch {
      toast({ title: "Failed to create custom type", variant: "destructive" });
    }
  }

  async function handleDeleteCustomType(id: string) {
    try {
      await deleteCustomActivityType(id);
      setCustomTypes((prev) => prev.filter((c) => c.id !== id));
      toast({ title: "Custom type deleted" });
    } catch {
      toast({ title: "Failed to delete custom type", variant: "destructive" });
    }
  }

  // ── Helpers ─────────────────────────────────────────────────────────────────

  function getLinkedJournal(session: TrainingSession): JournalEntry | undefined {
    return session.linkedJournalEntryId
      ? journalEntries.find((j) => j.id === session.linkedJournalEntryId)
      : journalEntries.find((j) => j.date === session.date);
  }

  function getInitialTrainingValues(session: TrainingSession): Partial<TrainingFormValues> {
    return {
      type: session.type,
      duration: String(session.duration),
      date: session.date,
      notes: session.notes ?? "",
      hittingDetails: session.hittingDetails ?? blankHitting(),
      gymDetails: session.gymDetails ?? blankGym(),
      customTypeId: session.customTypeId ?? "",
      customTypeName: session.customTypeName ?? "",
      difficulty: session.difficulty ?? 5,
    };
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Activity Log</h1>
          <p className="text-muted-foreground mt-1">Track your matches and training sessions</p>
        </div>

        {/* Delete confirmation dialog */}
        <AnimatePresence>
          {confirmDeleteId && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
              <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }}
                className="bg-card border border-border rounded-xl p-6 max-w-sm w-full space-y-4">
                <p className="font-semibold text-foreground">
                  Delete this {confirmDeleteType === "match" ? "match" : "training session"}?
                </p>
                {confirmDeleteType === "match" && (
                  <p className="text-xs text-amber-400">⚠ Confirmed matches cannot have their stats reversed automatically.</p>
                )}
                <p className="text-sm text-muted-foreground">This action cannot be undone.</p>
                <div className="flex gap-3">
                  <button onClick={() => confirmDeleteType === "match" ? handleDeleteMatch(confirmDeleteId) : handleDeleteTraining(confirmDeleteId)}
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

        <Tabs defaultValue="matches" className="w-full">
          <TabsList className="bg-secondary border border-border">
            <TabsTrigger value="matches" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
              <Target className="w-4 h-4 mr-2" /> Matches
            </TabsTrigger>
            <TabsTrigger value="training" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
              <Dumbbell className="w-4 h-4 mr-2" /> Training
            </TabsTrigger>
          </TabsList>

          {/* MATCHES TAB */}
          <TabsContent value="matches" className="space-y-4">
            <div className="flex justify-end">
              <button onClick={() => setShowMatchForm(!showMatchForm)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity">
                <Plus className="w-4 h-4" /> Log Match
              </button>
            </div>

            {showMatchForm && <MatchForm onSave={handleSaveMatch} platformPlayers={platformPlayers} />}

            {/* Pending results from challenges */}
            {pendingChallenges.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <AlarmClock className="w-4 h-4 text-amber-400" />
                  <h2 className="text-sm font-semibold text-foreground">Awaiting Your Result</h2>
                  <span className="w-5 h-5 rounded-full bg-amber-400/20 text-amber-400 text-xs font-bold flex items-center justify-center">
                    {pendingChallenges.length}
                  </span>
                </div>
                {pendingChallenges.map((c) => {
                  const opponentName = c.fromId === currentUser?.uid ? c.toName : c.fromName;
                  const isExpanded = logResultId === c.id;
                  return (
                    <div key={c.id} className="rounded-xl bg-card border border-amber-400/30 overflow-hidden">
                      <button onClick={() => setLogResultId(isExpanded ? null : c.id!)}
                        className="w-full flex items-center justify-between p-5 hover:bg-secondary/20 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-amber-400/10 flex items-center justify-center">
                            <AlarmClock className="w-5 h-5 text-amber-400" />
                          </div>
                          <div className="text-left">
                            <p className="font-medium text-foreground">vs {opponentName}</p>
                            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground mt-0.5">
                              <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{c.scheduledDate}</span>
                              <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{c.location}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-full">Log Result</span>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                        </div>
                      </button>
                      {isExpanded && (
                        <PendingResultForm challenge={c} myUid={currentUser!.uid}
                          onSaved={() => { setLogResultId(null); loadAll(); }} />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {loadingMatches ? (
              <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : matches.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <p className="font-medium">No matches yet</p>
                <p className="text-sm mt-1">Log your first match to get started</p>
              </div>
            ) : (
              <div className="space-y-3">
                {matches.map((m, i) => {
                  const status = statusConfig[m.status];
                  const StatusIcon = status.icon;
                  const isPlayer1 = m.player1Id === currentUser?.uid;
                  const opponentName = isPlayer1 ? m.player2Name : m.player1Name;
                  const isWin = m.winnerId === currentUser?.uid;
                  const isPending = m.status === "pending" && m.player2Id === currentUser?.uid;
                  const isDisputed = m.status === "rejected" && m.player1Id === currentUser?.uid;
                  const isEditingNotes = editingMatchId === m.id;

                  return (
                    <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className={`rounded-xl bg-card border overflow-hidden ${isDisputed ? "border-destructive/40" : "border-border"}`}>
                      <button onClick={() => setExpandedId(expandedId === m.id ? null : m.id!)}
                        className="w-full flex items-center justify-between p-5 hover:bg-secondary/20 transition-colors">
                        <div className="flex items-center gap-4">
                          {m.status === "confirmed" && (
                            <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${isWin ? "bg-primary/20 text-primary" : "bg-destructive/20 text-destructive"}`}>
                              {isWin ? "W" : "L"}
                            </span>
                          )}
                          <div className="text-left">
                            <p className="font-medium text-foreground">vs {opponentName}</p>
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Calendar className="w-3 h-3" /> {m.date}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="font-display font-semibold text-foreground hidden sm:block">{m.score}</span>
                          <div className="flex items-center gap-1.5">
                            <StatusIcon className={`w-4 h-4 ${status.className}`} />
                            <span className={`text-xs font-medium ${status.className}`}>{status.label}</span>
                          </div>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${expandedId === m.id ? "rotate-180" : ""}`} />
                        </div>
                      </button>

                      {expandedId === m.id && (
                        <motion.div initial={{ height: 0 }} animate={{ height: "auto" }}
                          className="border-t border-border px-5 py-4 space-y-3">
                          <p className="font-display font-semibold text-foreground sm:hidden">{m.score}</p>

                          {/* Notes (editable) */}
                          {isEditingNotes ? (
                            <div className="space-y-2">
                              <textarea value={editMatchNotes} onChange={(e) => setEditMatchNotes(e.target.value)}
                                rows={3} placeholder="Match notes..."
                                className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none" />
                              <div className="flex gap-2">
                                <button onClick={() => handleSaveMatchNotes(m.id!)}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90">
                                  <Check className="w-3.5 h-3.5" /> Save Notes
                                </button>
                                <button onClick={() => setEditingMatchId(null)}
                                  className="px-3 py-1.5 rounded-lg border border-border text-muted-foreground text-xs hover:text-foreground">
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            m.notes ? (
                              <div className="flex gap-2">
                                <MessageSquare className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                                <p className="text-sm text-muted-foreground">{m.notes}</p>
                              </div>
                            ) : (
                              <p className="text-sm text-muted-foreground italic">No notes added.</p>
                            )
                          )}

                          {/* Confirm/dispute */}
                          {isPending && (
                            <div className="flex gap-2 pt-2">
                              <button onClick={() => handleConfirmMatch(m.id!, m)}
                                className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90">
                                Confirm Match
                              </button>
                              <button onClick={() => handleRejectMatch(m.id!)}
                                className="px-3 py-1.5 rounded-lg border border-destructive text-destructive text-xs font-medium hover:bg-destructive/10">
                                Dispute
                              </button>
                            </div>
                          )}

                          {/* Resubmit */}
                          {isDisputed && (
                            <div className="space-y-3 pt-1">
                              <p className="text-xs text-destructive font-medium">
                                Your opponent disputed this result. Correct it and resubmit for approval.
                              </p>
                              {resubmitId === m.id ? (
                                <ResubmitForm match={m} myUid={currentUser!.uid}
                                  onSubmit={(score, didWin) => handleResubmit(m.id!, score, didWin, m)}
                                  onCancel={() => setResubmitId(null)} />
                              ) : (
                                <button onClick={() => setResubmitId(m.id!)}
                                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary border border-border text-foreground text-xs font-medium hover:bg-secondary/80 transition-colors">
                                  <RefreshCw className="w-3.5 h-3.5" /> Change Result & Resubmit
                                </button>
                              )}
                            </div>
                          )}

                          {/* Edit notes / delete */}
                          {!isEditingNotes && (
                            <div className="flex gap-2 pt-1 border-t border-border">
                              <button onClick={() => { setEditingMatchId(m.id!); setEditMatchNotes(m.notes ?? ""); }}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs font-medium hover:bg-secondary/80 transition-colors">
                                <Pencil className="w-3.5 h-3.5" /> Edit Notes
                              </button>
                              {m.status !== "confirmed" && (
                                <button onClick={() => { setConfirmDeleteId(m.id!); setConfirmDeleteType("match"); }}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive text-xs font-medium hover:bg-destructive/20 transition-colors">
                                  <Trash2 className="w-3.5 h-3.5" /> Delete
                                </button>
                              )}
                            </div>
                          )}
                        </motion.div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </TabsContent>

          {/* TRAINING TAB */}
          <TabsContent value="training" className="space-y-4">
            <div className="flex justify-end">
              <button
                onClick={() => {
                  if (showTrainingForm && !editingSession) { setShowTrainingForm(false); return; }
                  setEditingSession(null);
                  setShowTrainingForm(true);
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity">
                <Plus className="w-4 h-4" /> Log Training
              </button>
            </div>

            {showTrainingForm && (
              <TrainingForm
                onSave={handleSaveTraining}
                onCancel={() => { setShowTrainingForm(false); setEditingSession(null); }}
                customTypes={customTypes}
                initialValues={editingSession ? getInitialTrainingValues(editingSession) : undefined}
              />
            )}

            {/* Custom types manager */}
            <CustomTypesManager types={customTypes} onAdd={handleAddCustomType} onDelete={handleDeleteCustomType} />

            {loadingTraining ? (
              <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : training.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <p className="font-medium">No training sessions yet</p>
                <p className="text-sm mt-1">Log a session to start tracking</p>
              </div>
            ) : (
              <div className="space-y-3">
                {training.map((t, i) => {
                  const linkedJournal = getLinkedJournal(t);
                  const label = t.type === "custom" ? (t.customTypeName || "Custom") : (trainingTypeLabel[t.type] ?? t.type);
                  return (
                    <motion.div key={t.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="rounded-xl bg-card border border-border overflow-hidden">
                      <button onClick={() => setExpandedId(expandedId === t.id ? null : t.id!)}
                        className="w-full flex items-center justify-between p-5 hover:bg-secondary/20 transition-colors">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                            <Dumbbell className="w-5 h-5 text-primary" />
                          </div>
                          <div className="text-left">
                            <p className="font-medium text-foreground">{label}</p>
                            <p className="text-xs text-muted-foreground">{t.duration} min</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          {linkedJournal && (
                            <span className="hidden sm:flex items-center gap-1 text-xs text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                              <Link2 className="w-3 h-3" /> Journal
                            </span>
                          )}
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="w-3 h-3" /> {t.date}
                          </div>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${expandedId === t.id ? "rotate-180" : ""}`} />
                        </div>
                      </button>

                      {expandedId === t.id && (
                        <motion.div initial={{ height: 0 }} animate={{ height: "auto" }}
                          className="border-t border-border px-5 py-4 space-y-4">

                          {/* Linked journal entry */}
                          {linkedJournal && (
                            <div className="flex items-center gap-2 text-xs text-primary bg-primary/5 border border-primary/20 rounded-lg px-3 py-2">
                              <Link2 className="w-3.5 h-3.5 flex-shrink-0" />
                              <span>Linked to journal entry — <strong>{linkedJournal.date}</strong> (Sleep: {linkedJournal.sleep}/10 · Mental: {linkedJournal.mental}/10)</span>
                            </div>
                          )}

                          {/* Hitting details */}
                          {t.hittingDetails && (
                            <HittingDetailsSummary d={t.hittingDetails} />
                          )}

                          {/* Gym details */}
                          {t.gymDetails && (
                            <GymDetailsSummary d={t.gymDetails} />
                          )}

                          {/* Custom difficulty */}
                          {t.difficulty != null && t.type === "custom" && (
                            <p className="text-xs text-muted-foreground">Difficulty: <span className="font-medium text-foreground">{t.difficulty}/10</span></p>
                          )}

                          {t.notes ? (
                            <div className="flex gap-2">
                              <MessageSquare className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                              <p className="text-sm text-muted-foreground">{t.notes}</p>
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground italic">No notes added.</p>
                          )}

                          {/* Edit / Delete */}
                          <div className="flex gap-2 pt-1 border-t border-border">
                            <button onClick={() => startEditSession(t)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs font-medium hover:bg-secondary/80 transition-colors">
                              <Pencil className="w-3.5 h-3.5" /> Edit
                            </button>
                            <button onClick={() => { setConfirmDeleteId(t.id!); setConfirmDeleteType("training"); }}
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
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
