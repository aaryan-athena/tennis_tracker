import DashboardLayout from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import { Trophy, Medal, Award, Flame, Loader2, Globe, Flag, MapPin, Map } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getAllPlayers, UserProfile } from "@/lib/firestore";

// ─── Points Formula ───────────────────────────────────────────────────────────
// wins × 100  +  win-rate bonus (up to 500)  +  streak × 25

function calcPoints(p: UserProfile): number {
  const winRate = p.matchCount > 0 ? p.wins / p.matchCount : 0;
  return Math.round(p.wins * 100 + winRate * 500 + (p.streak ?? 0) * 25);
}

// ─── Types ────────────────────────────────────────────────────────────────────

type Scope = "Local" | "National" | "Global";

const SCOPES: { key: Scope; label: string; icon: typeof Globe }[] = [
  { key: "Local",    label: "Local",    icon: MapPin },
  { key: "National", label: "National", icon: Flag   },
  { key: "Global",   label: "Global",   icon: Globe  },
];

// ─── Rank Badge ───────────────────────────────────────────────────────────────

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) return <Trophy className="w-5 h-5 text-amber-400" />;
  if (rank === 2) return <Medal  className="w-5 h-5 text-slate-300" />;
  if (rank === 3) return <Award  className="w-5 h-5 text-amber-600" />;
  return (
    <span className="text-sm font-display font-bold text-muted-foreground w-5 text-center">
      {rank}
    </span>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Leaderboard() {
  const { currentUser, userProfile } = useAuth();
  const [scope, setScope] = useState<Scope>("Global");
  const [players, setPlayers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllPlayers()
      .then(setPlayers)
      .finally(() => setLoading(false));
  }, []);

  // ── Filter by scope using current user's location fields ──────────────────

  const ranked = useMemo(() => {
    let pool = players;

    if (scope === "National" && userProfile?.country) {
      pool = players.filter((p) => p.country === userProfile.country);
    } else if (scope === "Local" && userProfile?.country) {
      pool = players.filter((p) => {
        if (p.country !== userProfile.country) return false;
        // Match state if the current user has one
        if (userProfile.state && p.state !== userProfile.state) return false;
        return true;
      });
    }

    return pool
      .map((p) => ({ ...p, points: calcPoints(p) }))
      .sort((a, b) => b.points - a.points);
  }, [players, scope, userProfile]);

  const myRank = ranked.findIndex((p) => p.uid === currentUser?.uid) + 1;
  const top3 = ranked.slice(0, 3);
  const rest = ranked.slice(3);

  // ── Scope description shown below tabs ────────────────────────────────────

  function scopeLabel() {
    if (scope === "Local")    return userProfile?.state    ? `${userProfile.state}, ${userProfile.country}` : "your region";
    if (scope === "National") return userProfile?.country  ? userProfile.country                            : "your country";
    return "worldwide";
  }

  // ── Podium order: 2nd · 1st · 3rd ────────────────────────────────────────

  const podiumOrder = [
    top3[1] ?? null,
    top3[0] ?? null,
    top3[2] ?? null,
  ];

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-foreground">Leaderboard</h1>
            <p className="text-muted-foreground mt-1">
              Top players {scopeLabel()}
            </p>
          </div>

          {/* Scope selector */}
          <div className="flex bg-secondary rounded-lg p-1 gap-1">
            {SCOPES.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setScope(key)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  scope === key
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* My rank chip */}
        {myRank > 0 && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Map className="w-4 h-4" />
            Your rank:
            <span className="font-bold text-primary">#{myRank}</span>
            {scope !== "Global" && (
              <span className="text-xs">({scope.toLowerCase()} view)</span>
            )}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : ranked.length === 0 ? (
          <div className="text-center py-24 text-muted-foreground">
            <Trophy className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p className="font-medium text-foreground">No players found</p>
            <p className="text-sm mt-1">
              {scope !== "Global"
                ? "No other players have set their location to this region yet."
                : "Be the first to log matches and climb the rankings!"}
            </p>
          </div>
        ) : (
          <>
            {/* ── Podium (top 3) ─────────────────────────────────────────── */}
            {top3.length >= 1 && (
              <div className="grid grid-cols-3 gap-3">
                {podiumOrder.map((p, colIdx) => {
                  if (!p) return <div key={colIdx} />;
                  const rank = ranked.findIndex((r) => r.uid === p.uid) + 1;
                  const isFirst = rank === 1;
                  const isMe = p.uid === currentUser?.uid;
                  return (
                    <motion.div
                      key={p.uid}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: colIdx * 0.08 }}
                      className={`p-5 rounded-xl border text-center ${
                        isFirst
                          ? "bg-primary/5 border-primary/30 glow-border"
                          : "bg-card border-border"
                      } ${isFirst ? "-mt-4" : "mt-4"} ${isMe ? "ring-2 ring-primary/40" : ""}`}
                    >
                      <div className={`w-12 h-12 mx-auto rounded-full flex items-center justify-center mb-3 ${
                        isFirst ? "bg-amber-400/20" : "bg-secondary"
                      }`}>
                        {isFirst ? (
                          <Trophy className="w-6 h-6 text-amber-400" />
                        ) : rank === 2 ? (
                          <Medal className="w-5 h-5 text-slate-300" />
                        ) : (
                          <Award className="w-5 h-5 text-amber-600" />
                        )}
                      </div>
                      <p className="font-display font-bold text-foreground text-sm truncate">
                        {p.displayName}
                        {isMe && <span className="text-primary ml-1 text-xs">(you)</span>}
                      </p>
                      <p className="text-2xl font-display font-bold text-primary mt-1">{p.points}</p>
                      <p className="text-xs text-muted-foreground">pts</p>
                      <div className="flex justify-center gap-3 mt-2 text-xs text-muted-foreground">
                        <span>{p.wins}W–{p.losses}L</span>
                        {(p.streak ?? 0) > 0 && (
                          <span className="flex items-center gap-0.5 text-primary">
                            <Flame className="w-3 h-3" />{p.streak}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}

            {/* ── Full table ─────────────────────────────────────────────── */}
            <div className="rounded-xl bg-card border border-border overflow-hidden">
              <div className="grid grid-cols-12 gap-2 px-5 py-3 text-xs font-medium text-muted-foreground border-b border-border">
                <div className="col-span-1">#</div>
                <div className="col-span-5">Player</div>
                <div className="col-span-2 text-right">Points</div>
                <div className="col-span-2 text-right">W / L</div>
                <div className="col-span-2 text-right">Win %</div>
              </div>

              {ranked.map((p, i) => {
                const rank = i + 1;
                const winPct = p.matchCount > 0
                  ? Math.round((p.wins / p.matchCount) * 100)
                  : 0;
                const isMe = p.uid === currentUser?.uid;

                return (
                  <motion.div
                    key={p.uid}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(i * 0.03, 0.5) }}
                    className={`grid grid-cols-12 gap-2 px-5 py-3 items-center border-b border-border/50 last:border-0 transition-colors ${
                      isMe
                        ? "bg-primary/5 hover:bg-primary/10"
                        : "hover:bg-secondary/30"
                    }`}
                  >
                    {/* Rank */}
                    <div className="col-span-1 flex items-center">
                      <RankBadge rank={rank} />
                    </div>

                    {/* Player */}
                    <div className="col-span-5 flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <span className="text-primary font-display font-bold text-xs">
                          {p.displayName.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-foreground text-sm truncate">
                          {p.displayName}
                          {isMe && <span className="text-primary ml-1 text-xs font-normal">(you)</span>}
                        </p>
                        {p.location && (
                          <p className="text-xs text-muted-foreground truncate">{p.location}</p>
                        )}
                      </div>
                    </div>

                    {/* Points */}
                    <div className="col-span-2 text-right font-display font-bold text-foreground">
                      {p.points}
                    </div>

                    {/* W / L */}
                    <div className="col-span-2 text-right text-sm text-muted-foreground">
                      {p.wins}–{p.losses}
                    </div>

                    {/* Win % */}
                    <div className="col-span-2 text-right">
                      <span className={`text-sm font-medium ${
                        winPct >= 60
                          ? "text-primary"
                          : winPct >= 40
                          ? "text-foreground"
                          : "text-muted-foreground"
                      }`}>
                        {winPct}%
                      </span>
                      {(p.streak ?? 0) >= 3 && (
                        <span className="ml-1 text-xs text-primary">
                          <Flame className="w-3 h-3 inline" />
                        </span>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Points legend */}
            <div className="p-4 rounded-xl bg-secondary/40 border border-border text-xs text-muted-foreground space-y-1">
              <p className="font-medium text-foreground mb-2">How points are calculated</p>
              <p>• <span className="text-foreground font-medium">Win bonus:</span> each win = 100 pts</p>
              <p>• <span className="text-foreground font-medium">Win-rate bonus:</span> up to 500 pts based on win percentage</p>
              <p>• <span className="text-foreground font-medium">Streak bonus:</span> each active streak day = 25 pts</p>
              <p className="pt-1 opacity-70">Only confirmed matches count toward your points.</p>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
