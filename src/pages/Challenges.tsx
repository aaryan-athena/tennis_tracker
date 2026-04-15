import DashboardLayout from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Swords, CheckCircle, XCircle, Clock, Calendar, MapPin,
  AlarmClock, Loader2, Send, Inbox,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  getIncomingChallenges, getSentChallenges,
  respondToChallenge, Challenge,
} from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDateTime(date: string, time: string) {
  const d = new Date(`${date}T${time}`);
  return d.toLocaleString([], {
    weekday: "short", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function isUpcoming(date: string) {
  return date > new Date().toISOString().split("T")[0];
}

const STATUS_STYLES: Record<string, { label: string; icon: typeof Clock; cls: string }> = {
  pending:  { label: "Pending",  icon: Clock,        cls: "text-amber-400 bg-amber-400/10" },
  accepted: { label: "Accepted", icon: CheckCircle,  cls: "text-primary  bg-primary/10"   },
  rejected: { label: "Rejected", icon: XCircle,      cls: "text-destructive bg-destructive/10" },
};

// ─── Challenge Card ───────────────────────────────────────────────────────────

function ChallengeCard({
  challenge,
  perspective,
  onAccept,
  onReject,
  responding,
}: {
  challenge: Challenge;
  perspective: "incoming" | "sent";
  onAccept?: (id: string) => void;
  onReject?: (id: string) => void;
  responding: string | null;
}) {
  const s = STATUS_STYLES[challenge.status];
  const StatusIcon = s.icon;
  const isPending = challenge.status === "pending";
  const isThisResponding = responding === challenge.id;
  const counterpart = perspective === "incoming" ? challenge.fromName : challenge.toName;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-5 rounded-xl bg-card border border-border space-y-3"
    >
      {/* Top row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
            <span className="text-primary font-display font-bold">{counterpart.charAt(0)}</span>
          </div>
          <div>
            <p className="font-medium text-foreground text-sm">
              {perspective === "incoming" ? (
                <><span className="text-muted-foreground">from</span> {counterpart}</>
              ) : (
                <><span className="text-muted-foreground">to</span> {counterpart}</>
              )}
            </p>
            {challenge.message && (
              <p className="text-xs text-muted-foreground mt-0.5 italic">"{challenge.message}"</p>
            )}
          </div>
        </div>
        <span className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${s.cls}`}>
          <StatusIcon className="w-3 h-3" />
          {s.label}
        </span>
      </div>

      {/* Match details */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {formatDateTime(challenge.scheduledDate, challenge.scheduledTime)}
        </span>
        <span className="flex items-center gap-1">
          <MapPin className="w-3 h-3" />
          {challenge.location}
        </span>
        {challenge.status === "accepted" && isUpcoming(challenge.scheduledDate) && (
          <span className="flex items-center gap-1 text-primary">
            <AlarmClock className="w-3 h-3" /> Upcoming match
          </span>
        )}
        {challenge.status === "accepted" && !isUpcoming(challenge.scheduledDate) && !challenge.resultMatchId && (
          <span className="flex items-center gap-1 text-amber-400">
            <AlarmClock className="w-3 h-3" /> Awaiting result — check Activity Log
          </span>
        )}
        {challenge.resultMatchId && (
          <span className="flex items-center gap-1 text-primary">
            <CheckCircle className="w-3 h-3" /> Result logged
          </span>
        )}
      </div>

      {/* Accept / Reject for incoming pending challenges */}
      {perspective === "incoming" && isPending && (
        <div className="flex gap-2 pt-1">
          <button
            onClick={() => onAccept?.(challenge.id!)}
            disabled={isThisResponding}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {isThisResponding ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3 h-3" />}
            Accept
          </button>
          <button
            onClick={() => onReject?.(challenge.id!)}
            disabled={isThisResponding}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg border border-destructive text-destructive text-xs font-bold hover:bg-destructive/10 transition-colors disabled:opacity-50"
          >
            <XCircle className="w-3 h-3" /> Reject
          </button>
        </div>
      )}
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Challenges() {
  const { currentUser } = useAuth();
  const { toast } = useToast();

  const [incoming, setIncoming] = useState<Challenge[]>([]);
  const [sent, setSent] = useState<Challenge[]>([]);
  const [loadingIncoming, setLoadingIncoming] = useState(true);
  const [loadingSent, setLoadingSent] = useState(true);
  const [responding, setResponding] = useState<string | null>(null);

  async function load() {
    if (!currentUser) return;
    await Promise.all([
      getIncomingChallenges(currentUser.uid).then(setIncoming).finally(() => setLoadingIncoming(false)),
      getSentChallenges(currentUser.uid).then(setSent).finally(() => setLoadingSent(false)),
    ]);
  }

  useEffect(() => { load(); }, [currentUser]);

  async function handleAccept(id: string) {
    setResponding(id);
    try {
      await respondToChallenge(id, "accepted");
      toast({ title: "Challenge accepted! 🎾" });
      await load();
    } catch {
      toast({ title: "Failed to accept challenge", variant: "destructive" });
    } finally {
      setResponding(null);
    }
  }

  async function handleReject(id: string) {
    setResponding(id);
    try {
      await respondToChallenge(id, "rejected");
      toast({ title: "Challenge rejected" });
      await load();
    } catch {
      toast({ title: "Failed to reject challenge", variant: "destructive" });
    } finally {
      setResponding(null);
    }
  }

  const pendingIncoming = incoming.filter((c) => c.status === "pending");
  const upcomingAccepted = [
    ...incoming.filter((c) => c.status === "accepted" && isUpcoming(c.scheduledDate)),
    ...sent.filter((c)    => c.status === "accepted" && isUpcoming(c.scheduledDate)),
  ].sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate));

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Challenges</h1>
          <p className="text-muted-foreground mt-1">Manage your match requests and upcoming games</p>
        </div>

        <Tabs defaultValue="incoming" className="w-full">
          <TabsList className="bg-secondary border border-border">
            <TabsTrigger value="incoming" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
              <Inbox className="w-4 h-4 mr-2" />
              Incoming
              {pendingIncoming.length > 0 && (
                <span className="ml-1.5 w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
                  {pendingIncoming.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="sent" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
              <Send className="w-4 h-4 mr-2" /> Sent
            </TabsTrigger>
            <TabsTrigger value="upcoming" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
              <AlarmClock className="w-4 h-4 mr-2" /> Upcoming
              {upcomingAccepted.length > 0 && (
                <span className="ml-1.5 w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
                  {upcomingAccepted.length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {/* INCOMING */}
          <TabsContent value="incoming" className="space-y-3 mt-4">
            {loadingIncoming ? (
              <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
            ) : incoming.length === 0 ? (
              <Empty icon={Inbox} text="No incoming challenges yet" sub="When someone challenges you, it'll appear here" />
            ) : (
              incoming.map((c) => (
                <ChallengeCard
                  key={c.id}
                  challenge={c}
                  perspective="incoming"
                  onAccept={handleAccept}
                  onReject={handleReject}
                  responding={responding}
                />
              ))
            )}
          </TabsContent>

          {/* SENT */}
          <TabsContent value="sent" className="space-y-3 mt-4">
            {loadingSent ? (
              <div className="flex justify-center py-16"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
            ) : sent.length === 0 ? (
              <Empty icon={Swords} text="No challenges sent yet" sub="Go to Find Players and challenge someone!" />
            ) : (
              sent.map((c) => (
                <ChallengeCard key={c.id} challenge={c} perspective="sent" responding={responding} />
              ))
            )}
          </TabsContent>

          {/* UPCOMING */}
          <TabsContent value="upcoming" className="space-y-3 mt-4">
            {upcomingAccepted.length === 0 ? (
              <Empty icon={AlarmClock} text="No upcoming matches" sub="Accept a challenge or send one to schedule a match" />
            ) : (
              upcomingAccepted.map((c) => {
                const perspective = c.fromId === currentUser?.uid ? "sent" : "incoming";
                return (
                  <ChallengeCard key={c.id} challenge={c} perspective={perspective} responding={responding} />
                );
              })
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}

function Empty({ icon: Icon, text, sub }: { icon: any; text: string; sub: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center text-muted-foreground gap-3">
      <Icon className="w-10 h-10 opacity-20" />
      <p className="font-medium text-foreground">{text}</p>
      <p className="text-sm">{sub}</p>
    </div>
  );
}
