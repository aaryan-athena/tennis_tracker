import DashboardLayout from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import { Trophy, Target, Users, Activity, TrendingUp, Calendar, Flame, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { getUserMatches, Match } from "@/lib/firestore";

export default function Dashboard() {
  const { currentUser, userProfile } = useAuth();
  const [recentMatches, setRecentMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    getUserMatches(currentUser.uid)
      .then((m) => setRecentMatches(m.slice(0, 5)))
      .finally(() => setLoading(false));
  }, [currentUser]);

  const matchCount = userProfile?.matchCount ?? 0;
  const wins = userProfile?.wins ?? 0;
  const losses = userProfile?.losses ?? 0;
  const winRate = matchCount > 0 ? Math.round((wins / matchCount) * 100) : 0;
  const streak = userProfile?.streak ?? 0;

  const stats = [
    {
      label: "Matches Played",
      value: matchCount.toString(),
      icon: Target,
      change: `${wins}W - ${losses}L`,
    },
    {
      label: "Win Rate",
      value: `${winRate}%`,
      icon: TrendingUp,
      change: matchCount > 0 ? "from confirmed matches" : "play more matches",
    },
    {
      label: "Day Streak",
      value: streak.toString(),
      icon: Flame,
      change: streak > 0 ? "Keep it up!" : "Start your streak today",
    },
    {
      label: "Active Tags",
      value: (userProfile?.tags?.length ?? 0).toString(),
      icon: Users,
      change: "on your player card",
    },
  ];

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            Welcome back, {userProfile?.displayName || currentUser?.displayName || "Player"}. Here's your tennis overview.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-5 rounded-xl bg-card border border-border"
            >
              <div className="flex items-center justify-between mb-3">
                <s.icon className="w-5 h-5 text-primary" />
                <span className="text-xs text-muted-foreground text-right leading-tight max-w-[8rem]">{s.change}</span>
              </div>
              <p className="text-2xl font-display font-bold text-foreground">{s.value}</p>
              <p className="text-sm text-muted-foreground">{s.label}</p>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Matches */}
          <div className="p-6 rounded-xl bg-card border border-border">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-semibold text-foreground">Recent Matches</h2>
              <Calendar className="w-4 h-4 text-muted-foreground" />
            </div>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-5 h-5 animate-spin text-primary" />
              </div>
            ) : recentMatches.length === 0 ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                No matches yet.{" "}
                <Link to="/matches" className="text-primary hover:underline">
                  Log your first match
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {recentMatches.map((m) => {
                  const isPlayer1 = m.player1Id === currentUser?.uid;
                  const opponent = isPlayer1 ? m.player2Name : m.player1Name;
                  const isWin = m.winnerId === currentUser?.uid;
                  const result = m.status === "confirmed" ? (isWin ? "W" : "L") : null;
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between p-3 rounded-lg bg-secondary/50"
                    >
                      <div>
                        <p className="font-medium text-foreground text-sm">vs {opponent}</p>
                        <p className="text-xs text-muted-foreground">{m.date}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-muted-foreground">{m.score}</span>
                        {result ? (
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded ${
                              result === "W"
                                ? "bg-primary/20 text-primary"
                                : "bg-destructive/20 text-destructive"
                            }`}
                          >
                            {result}
                          </span>
                        ) : (
                          <span className="text-xs px-2 py-0.5 rounded bg-amber-400/20 text-amber-400 capitalize">
                            {m.status}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="p-6 rounded-xl bg-card border border-border">
            <h2 className="font-display font-semibold text-foreground mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "Find Players", icon: Users, href: "/players" },
                { label: "Log Match", icon: Target, href: "/matches" },
                { label: "Log Training", icon: Activity, href: "/matches" },
                { label: "Journal", icon: Activity, href: "/metrics" },
              ].map((action) => (
                <Link
                  key={action.label}
                  to={action.href}
                  className="flex flex-col items-center gap-2 p-4 rounded-lg bg-secondary/50 hover:bg-secondary transition-colors text-center"
                >
                  <action.icon className="w-6 h-6 text-primary" />
                  <span className="text-sm font-medium text-foreground">{action.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Tags / Player Card Preview */}
        {userProfile && userProfile.tags && userProfile.tags.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="p-6 rounded-xl bg-card border border-border"
          >
            <h2 className="font-display font-semibold text-foreground mb-3">Your Play Style</h2>
            <div className="flex flex-wrap gap-2">
              {userProfile.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1.5 rounded-full text-xs font-medium bg-primary/10 text-primary"
                >
                  {tag}
                </span>
              ))}
            </div>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
