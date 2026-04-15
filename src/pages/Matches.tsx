import DashboardLayout from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Plus, Calendar, CheckCircle, Clock, XCircle, MessageSquare,
  ChevronDown, Dumbbell, Target, Loader2, AlarmClock, MapPin, RefreshCw,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  getUserMatches, createMatch, confirmMatch, rejectMatch, resubmitMatch,
  getUserTrainingSessions, logTrainingSession,
  getPastAcceptedChallenges, linkChallengeToMatch,
  Match, TrainingSession, Challenge, getAllPlayers, UserProfile,
} from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";

type ApprovalStatus = "pending" | "confirmed" | "rejected";

const statusConfig: Record<ApprovalStatus, { icon: typeof CheckCircle; label: string; className: string }> = {
  confirmed: { icon: CheckCircle, label: "Confirmed", className: "text-primary" },
  pending:   { icon: Clock,        label: "Pending",   className: "text-amber-400" },
  rejected:  { icon: XCircle,      label: "Disputed",  className: "text-destructive" },
};

// ─── Match Form ───────────────────────────────────────────────────────────────

function MatchForm({
  onSave,
  platformPlayers,
}: {
  onSave: (data: {
    opponentId?: string;
    opponentName: string;
    isPlatform: boolean;
    score: string;
    date: string;
    location: string;
    notes: string;
    didWin: boolean;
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
    const name = isPlatform
      ? platformPlayers.find((p) => p.uid === opponentId)?.displayName ?? ""
      : opponentName;
    if (!name || !score || !date) return;
    setSaving(true);
    await onSave({ opponentId: isPlatform ? opponentId : undefined, opponentName: name, isPlatform, score, date, location, notes, didWin });
    setSaving(false);
  }

  return (
    <motion.form
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      onSubmit={handleSubmit}
      className="p-6 rounded-xl bg-card border border-border space-y-4"
    >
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
            <select
              value={opponentId}
              onChange={(e) => setOpponentId(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Select opponent...</option>
              {platformPlayers.map((p) => (
                <option key={p.uid} value={p.uid}>{p.displayName}</option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label className="text-sm text-muted-foreground mb-1 block">Opponent Name</label>
            <input
              value={opponentName}
              onChange={(e) => setOpponentName(e.target.value)}
              required
              placeholder="Player name"
              className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        )}
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Score (e.g. 6-4, 7-5)</label>
          <input
            value={score}
            onChange={(e) => setScore(e.target.value)}
            required
            placeholder="6-4, 7-5"
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Location</label>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Court location"
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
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
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="How did the match go?"
          className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
        />
      </div>
      <button type="submit" disabled={saving}
        className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50">
        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
        Save Match
      </button>
    </motion.form>
  );
}

// ─── Training Form ────────────────────────────────────────────────────────────

function TrainingForm({ onSave }: {
  onSave: (data: { type: string; duration: number; date: string; notes: string }) => Promise<void>;
}) {
  const [type, setType] = useState("hitting");
  const [duration, setDuration] = useState("60");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await onSave({ type, duration: Number(duration), date, notes });
    setSaving(false);
  }

  return (
    <motion.form
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      onSubmit={handleSubmit}
      className="p-6 rounded-xl bg-card border border-border space-y-4"
    >
      <h2 className="font-display font-semibold text-foreground">New Training Session</h2>
      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Type</label>
          <select value={type} onChange={(e) => setType(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary">
            <option value="hitting">Hitting Session</option>
            <option value="serve">Serve Practice</option>
            <option value="footwork">Footwork Drills</option>
            <option value="gym">Gym – Full Body</option>
            <option value="cardio">Cardio</option>
            <option value="match-play">Match Play</option>
          </select>
        </div>
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Duration (minutes)</label>
          <input
            type="number"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            min="1"
            required
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div>
          <label className="text-sm text-muted-foreground mb-1 block">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>
      <div>
        <label className="text-sm text-muted-foreground mb-1 block">Notes</label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="What did you focus on? Any takeaways..."
          className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
        />
      </div>
      <button type="submit" disabled={saving}
        className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50">
        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
        Save Training
      </button>
    </motion.form>
  );
}

// ─── Pending Result Form (inline, pre-filled from a challenge) ───────────────

function PendingResultForm({
  challenge,
  myUid,
  onSaved,
}: {
  challenge: Challenge;
  myUid: string;
  onSaved: () => void;
}) {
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
      // Create a pending match (opponent must confirm result)
      const matchData: Omit<Match, "id"> = {
        player1Id:   myUid,
        player1Name: challenge.fromId === myUid ? challenge.fromName : challenge.toName,
        player2Id:   opponentId,
        player2Name: opponentName,
        score,
        status:      "pending",
        date:        challenge.scheduledDate,
        notes,
        winnerId:    didWin ? myUid : opponentId,
      };
      const matchId = await createMatch(matchData);
      await linkChallengeToMatch(challenge.id!, matchId);
      toast({ title: "Result submitted — waiting for opponent confirmation" });
      onSaved();
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to save result", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <motion.form
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      onSubmit={handleSubmit}
      className="border-t border-border px-5 py-4 space-y-4 bg-secondary/10"
    >
      <p className="text-sm font-medium text-foreground">Enter match result</p>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Score (e.g. 6-4, 7-5)</label>
          <input
            value={score}
            onChange={(e) => setScore(e.target.value)}
            required
            placeholder="6-4, 7-5"
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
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
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="How did it go?"
          className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
        />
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

// ─── Resubmit Form (inline, for disputed matches) ────────────────────────────

function ResubmitForm({
  match,
  myUid,
  onSubmit,
  onCancel,
}: {
  match: Match;
  myUid: string;
  onSubmit: (score: string, didWin: boolean) => void;
  onCancel: () => void;
}) {
  const [score, setScore] = useState(match.score ?? "");
  const [didWin, setDidWin] = useState(match.winnerId === myUid);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!score.trim()) return;
    onSubmit(score.trim(), didWin);
  }

  return (
    <motion.form
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      onSubmit={handleSubmit}
      className="space-y-3 pt-1"
    >
      <div className="grid sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Corrected Score</label>
          <input
            value={score}
            onChange={(e) => setScore(e.target.value)}
            required
            placeholder="e.g. 6-4, 7-5"
            className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Result</label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDidWin(true)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                didWin
                  ? "bg-primary/20 text-primary border border-primary/30"
                  : "bg-secondary text-muted-foreground"
              }`}
            >
              I Won
            </button>
            <button
              type="button"
              onClick={() => setDidWin(false)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                !didWin
                  ? "bg-destructive/20 text-destructive border border-destructive/30"
                  : "bg-secondary text-muted-foreground"
              }`}
            >
              I Lost
            </button>
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        <button
          type="submit"
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Resubmit for Approval
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg border border-border text-muted-foreground text-xs font-medium hover:bg-secondary transition-colors"
        >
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
  const [loadingMatches, setLoadingMatches] = useState(true);
  const [loadingTraining, setLoadingTraining] = useState(true);
  const [showMatchForm, setShowMatchForm] = useState(false);
  const [showTrainingForm, setShowTrainingForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [logResultId, setLogResultId] = useState<string | null>(null);
  const [resubmitId, setResubmitId] = useState<string | null>(null);

  async function loadAll() {
    if (!currentUser) return;
    await Promise.all([
      getUserMatches(currentUser.uid).then((m) => { setMatches(m); setLoadingMatches(false); }),
      getUserTrainingSessions(currentUser.uid).then((t) => { setTraining(t); setLoadingTraining(false); }),
      getPastAcceptedChallenges(currentUser.uid).then(setPendingChallenges),
      getAllPlayers(currentUser.uid).then(setPlatformPlayers),
    ]);
  }

  useEffect(() => { loadAll(); }, [currentUser]);

  async function handleSaveMatch(data: {
    opponentId?: string;
    opponentName: string;
    isPlatform: boolean;
    score: string;
    date: string;
    location: string;
    notes: string;
    didWin: boolean;
  }) {
    if (!currentUser || !userProfile) return;
    try {
      const myName = userProfile.displayName;
      const opponentProfile = platformPlayers.find((p) => p.uid === data.opponentId);
      const matchData: Omit<Match, "id"> = {
        player1Id: currentUser.uid,
        player1Name: myName,
        player2Id: data.opponentId ?? "external",
        player2Name: data.opponentName,
        score: data.score,
        status: data.isPlatform ? "pending" : "confirmed",
        date: data.date,
        notes: data.notes,
        winnerId: data.isPlatform ? undefined : (data.didWin ? currentUser.uid : data.opponentId ?? "external"),
      };

      // For non-platform matches, immediately confirm stats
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
    // The person confirming is player2 — they are confirming the result
    try {
      await confirmMatch(matchId, match.player1Id); // player1 reported the match, so they are the winner as they stated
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

  async function handleSaveTraining(data: { type: string; duration: number; date: string; notes: string }) {
    if (!currentUser) return;
    try {
      await logTrainingSession({
        userId: currentUser.uid,
        type: data.type as any,
        duration: data.duration,
        date: data.date,
        notes: data.notes,
      });
      const updated = await getUserTrainingSessions(currentUser.uid);
      setTraining(updated);
      setShowTrainingForm(false);
      toast({ title: "Training session saved!" });
    } catch {
      toast({ title: "Failed to save training", variant: "destructive" });
    }
  }

  const trainingTypeLabel: Record<string, string> = {
    hitting: "Hitting Session",
    serve: "Serve Practice",
    footwork: "Footwork Drills",
    gym: "Gym Session",
    cardio: "Cardio",
    "match-play": "Match Play",
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Activity Log</h1>
          <p className="text-muted-foreground mt-1">Track your matches and training sessions</p>
        </div>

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
              <button
                onClick={() => setShowMatchForm(!showMatchForm)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity"
              >
                <Plus className="w-4 h-4" /> Log Match
              </button>
            </div>

            {showMatchForm && (
              <MatchForm onSave={handleSaveMatch} platformPlayers={platformPlayers} />
            )}

            {/* ── Pending Results from accepted challenges ── */}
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
                      <button
                        onClick={() => setLogResultId(isExpanded ? null : c.id!)}
                        className="w-full flex items-center justify-between p-5 hover:bg-secondary/20 transition-colors"
                      >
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
                          <span className="text-xs font-medium text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-full">
                            Log Result
                          </span>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                        </div>
                      </button>
                      {isExpanded && (
                        <PendingResultForm
                          challenge={c}
                          myUid={currentUser!.uid}
                          onSaved={() => { setLogResultId(null); loadAll(); }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {loadingMatches ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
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
                  // Only the original submitter (player1) can resubmit a disputed result
                  const isDisputed = m.status === "rejected" && m.player1Id === currentUser?.uid;

                  return (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className={`rounded-xl bg-card border overflow-hidden ${isDisputed ? "border-destructive/40" : "border-border"}`}
                    >
                      <button
                        onClick={() => setExpandedId(expandedId === m.id ? null : m.id!)}
                        className="w-full flex items-center justify-between p-5 hover:bg-secondary/20 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          {m.status === "confirmed" && (
                            <span className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                              isWin ? "bg-primary/20 text-primary" : "bg-destructive/20 text-destructive"
                            }`}>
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
                          <span className="font-display font-semibold text-foreground hidden sm:block">
                            {m.score}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <StatusIcon className={`w-4 h-4 ${status.className}`} />
                            <span className={`text-xs font-medium ${status.className}`}>{status.label}</span>
                          </div>
                          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${expandedId === m.id ? "rotate-180" : ""}`} />
                        </div>
                      </button>

                      {expandedId === m.id && (
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: "auto" }}
                          className="border-t border-border px-5 py-4 space-y-3"
                        >
                          <p className="font-display font-semibold text-foreground sm:hidden">{m.score}</p>
                          {m.notes ? (
                            <div className="flex gap-2">
                              <MessageSquare className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                              <p className="text-sm text-muted-foreground">{m.notes}</p>
                            </div>
                          ) : (
                            <p className="text-sm text-muted-foreground italic">No notes added.</p>
                          )}

                          {/* Opponent can confirm or dispute a pending result */}
                          {isPending && (
                            <div className="flex gap-2 pt-2">
                              <button
                                onClick={() => handleConfirmMatch(m.id!, m)}
                                className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:opacity-90"
                              >
                                Confirm Match
                              </button>
                              <button
                                onClick={() => handleRejectMatch(m.id!)}
                                className="px-3 py-1.5 rounded-lg border border-destructive text-destructive text-xs font-medium hover:bg-destructive/10"
                              >
                                Dispute
                              </button>
                            </div>
                          )}

                          {/* Original submitter can correct and resubmit a disputed result */}
                          {isDisputed && (
                            <div className="space-y-3 pt-1">
                              <p className="text-xs text-destructive font-medium">
                                Your opponent disputed this result. Correct it and resubmit for approval.
                              </p>
                              {resubmitId === m.id ? (
                                <ResubmitForm
                                  match={m}
                                  myUid={currentUser!.uid}
                                  onSubmit={(score, didWin) => handleResubmit(m.id!, score, didWin, m)}
                                  onCancel={() => setResubmitId(null)}
                                />
                              ) : (
                                <button
                                  onClick={() => setResubmitId(m.id!)}
                                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary border border-border text-foreground text-xs font-medium hover:bg-secondary/80 transition-colors"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" /> Change Result & Resubmit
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
                onClick={() => setShowTrainingForm(!showTrainingForm)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity"
              >
                <Plus className="w-4 h-4" /> Log Training
              </button>
            </div>

            {showTrainingForm && <TrainingForm onSave={handleSaveTraining} />}

            {loadingTraining ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : training.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <p className="font-medium">No training sessions yet</p>
                <p className="text-sm mt-1">Log a session to start tracking</p>
              </div>
            ) : (
              <div className="space-y-3">
                {training.map((t, i) => (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="rounded-xl bg-card border border-border overflow-hidden"
                  >
                    <button
                      onClick={() => setExpandedId(expandedId === t.id ? null : t.id!)}
                      className="w-full flex items-center justify-between p-5 hover:bg-secondary/20 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                          <Dumbbell className="w-5 h-5 text-primary" />
                        </div>
                        <div className="text-left">
                          <p className="font-medium text-foreground">{trainingTypeLabel[t.type] ?? t.type}</p>
                          <p className="text-xs text-muted-foreground">{t.duration} min</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="w-3 h-3" /> {t.date}
                        </div>
                        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${expandedId === t.id ? "rotate-180" : ""}`} />
                      </div>
                    </button>
                    {expandedId === t.id && (
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: "auto" }}
                        className="border-t border-border px-5 py-4"
                      >
                        {t.notes ? (
                          <div className="flex gap-2">
                            <MessageSquare className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
                            <p className="text-sm text-muted-foreground">{t.notes}</p>
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground italic">No notes added.</p>
                        )}
                      </motion.div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
