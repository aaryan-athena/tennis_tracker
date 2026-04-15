import DashboardLayout from "@/components/DashboardLayout";
import ChallengeModal from "@/components/ChallengeModal";
import { motion } from "framer-motion";
import { MapPin, Swords, Filter, Flame, Hash, MessageCircle, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getAllPlayers, getOrCreateConversation, UserProfile } from "@/lib/firestore";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";

const TAG_COLORS: Record<string, string> = {
  "Big Serve":       "bg-blue-500/20 text-blue-400",
  "Net Player":      "bg-purple-500/20 text-purple-400",
  "Baseline":        "bg-amber-500/20 text-amber-400",
  "Clay Specialist": "bg-orange-500/20 text-orange-400",
  "Grass Court":     "bg-green-500/20 text-green-400",
  "Aggressive":      "bg-red-500/20 text-red-400",
  "Counter-Puncher": "bg-teal-500/20 text-teal-400",
  "All-Court":       "bg-indigo-500/20 text-indigo-400",
  "Lefty":           "bg-pink-500/20 text-pink-400",
  "Heavy Topspin":   "bg-yellow-500/20 text-yellow-400",
};
function tagColor(tag: string) {
  return TAG_COLORS[tag] ?? "bg-primary/20 text-primary";
}

export default function Players() {
  const [filter, setFilter] = useState("all");
  const [players, setPlayers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [challengeTarget, setChallengeTarget] = useState<UserProfile | null>(null);

  const { currentUser, userProfile } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);
    getAllPlayers(currentUser.uid)
      .then(setPlayers)
      .catch(() => toast({ title: "Failed to load players", variant: "destructive" }))
      .finally(() => setLoading(false));
  }, [currentUser?.uid]);

  const filtered =
    filter === "all" ? players : players.filter((p) => p.level.toLowerCase() === filter);

  async function handleMessage(player: UserProfile) {
    if (!currentUser || !userProfile) return;
    try {
      await getOrCreateConversation(currentUser.uid, userProfile.displayName, player.uid, player.displayName);
      navigate("/chat");
    } catch {
      toast({ title: "Could not start conversation", variant: "destructive" });
    }
  }

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Find Players</h1>
            <p className="text-muted-foreground mt-1">Challenge nearby players for a match</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Filter className="w-4 h-4 text-muted-foreground" />
            {["all", "beginner", "intermediate", "advanced", "professional"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                  filter === f
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-24 text-muted-foreground">
            <p className="text-lg font-medium">No players found</p>
            <p className="text-sm mt-1">Invite friends to join CourtSync!</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((player, i) => (
              <motion.div
                key={player.uid}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="p-5 rounded-xl bg-card border border-border hover:glow-border transition-all flex flex-col"
              >
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-primary/10 overflow-hidden flex items-center justify-center flex-shrink-0">
                      {player.photoURL ? (
                        <img src={player.photoURL} referrerPolicy="no-referrer" className="w-12 h-12 object-cover" alt="" />
                      ) : (
                        <span className="text-primary font-display font-bold text-lg">
                          {player.displayName.charAt(0)}
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-display font-semibold text-foreground">{player.displayName}</h3>
                      {player.location && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="w-3 h-3" /> {player.location}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-lg ${
                    player.level === "Advanced" || player.level === "Professional"
                      ? "bg-primary/20 text-primary"
                      : player.level === "Intermediate"
                      ? "bg-amber-400/20 text-amber-400"
                      : "bg-secondary text-muted-foreground"
                  }`}>
                    {player.level}
                  </span>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                  <div className="p-2 rounded-lg bg-secondary/50">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <Hash className="w-3 h-3 text-muted-foreground" />
                    </div>
                    <p className="text-xs text-muted-foreground">Matches</p>
                    <p className="text-sm font-bold text-foreground">{player.matchCount ?? 0}</p>
                  </div>
                  <div className="p-2 rounded-lg bg-secondary/50">
                    <p className="text-xs text-muted-foreground">Record</p>
                    <p className="text-sm font-bold text-foreground">{player.wins ?? 0}W-{player.losses ?? 0}L</p>
                  </div>
                  <div className="p-2 rounded-lg bg-secondary/50">
                    <div className="flex items-center justify-center gap-1 mb-0.5">
                      <Flame className="w-3 h-3 text-orange-400" />
                    </div>
                    <p className="text-xs text-muted-foreground">Streak</p>
                    <p className="text-sm font-bold text-foreground">
                      {player.streak ?? 0}<span className="text-xs font-normal text-muted-foreground"> d</span>
                    </p>
                  </div>
                </div>

                {/* Tags */}
                {player.tags && player.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {player.tags.slice(0, 4).map((tag) => (
                      <span key={tag} className={`text-xs px-2 py-0.5 rounded-full font-medium ${tagColor(tag)}`}>
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {/* Actions */}
                <div className="mt-auto flex gap-2">
                  <button
                    onClick={() => setChallengeTarget(player)}
                    className="flex-1 py-2.5 rounded-lg bg-primary text-primary-foreground font-medium text-sm hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
                  >
                    <Swords className="w-4 h-4" /> Challenge
                  </button>
                  <button
                    onClick={() => handleMessage(player)}
                    className="px-3 py-2.5 rounded-lg bg-secondary text-foreground hover:bg-secondary/80 transition-colors"
                    title="Message"
                  >
                    <MessageCircle className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Challenge modal — rendered outside the grid so it overlays everything */}
      {challengeTarget && (
        <ChallengeModal
          opponent={challengeTarget}
          onClose={() => setChallengeTarget(null)}
        />
      )}
    </DashboardLayout>
  );
}
