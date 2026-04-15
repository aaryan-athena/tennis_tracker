import DashboardLayout from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import {
  Activity, TrendingUp, TrendingDown, AlertTriangle, Lightbulb,
  Zap, Moon, Utensils, Dumbbell, Brain, Flame, Minus, Loader2,
} from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getUserJournalEntries, JournalEntry } from "@/lib/firestore";

// ─── Types ────────────────────────────────────────────────────────────────────

type InsightType = "positive" | "warning" | "neutral" | "insight";

interface Insight {
  type: InsightType;
  title: string;
  desc: string;
  icon: typeof TrendingUp;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

type MetricKey = "sleep" | "diet" | "conditioning" | "mental";

function daysAgoISO(n: number) {
  return new Date(Date.now() - n * 86_400_000).toISOString().split("T")[0];
}

function avgMetric(entries: JournalEntry[], key: MetricKey) {
  const vals = entries.map((e) => e[key]).filter((v) => v > 0);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
}

function trendLabel(curr: number, prev: number): { label: string; dir: "up" | "down" | "stable" } {
  if (prev === 0) return { label: "New", dir: "stable" };
  const delta = curr - prev;
  if (delta > 0.4) return { label: `↑ +${delta.toFixed(1)}`, dir: "up" };
  if (delta < -0.4) return { label: `↓ ${delta.toFixed(1)}`, dir: "down" };
  return { label: "Stable", dir: "stable" };
}

// ─── Core insight engine ─────────────────────────────────────────────────────

function buildInsights(
  entries: JournalEntry[],
  wins: number,
  losses: number,
  matchCount: number,
  streak: number
): Insight[] {
  const result: Insight[] = [];
  const sevenAgo     = daysAgoISO(7);
  const fourteenAgo  = daysAgoISO(14);

  const rated = entries.filter(
    (e) => e.sleep > 0 || e.diet > 0 || e.conditioning > 0 || e.mental > 0
  );
  const last7  = rated.filter((e) => e.date >= sevenAgo);
  const prev7  = rated.filter((e) => e.date >= fourteenAgo && e.date < sevenAgo);

  const sl7  = avgMetric(last7, "sleep");
  const di7  = avgMetric(last7, "diet");
  const co7  = avgMetric(last7, "conditioning");
  const me7  = avgMetric(last7, "mental");
  const slP  = avgMetric(prev7, "sleep");
  const meP  = avgMetric(prev7, "mental");
  const diP  = avgMetric(prev7, "diet");
  const coP  = avgMetric(prev7, "conditioning");

  // ── Sleep ───────────────────────────────────────────────────────────────
  if (sl7 > 0) {
    const trend = trendLabel(sl7, slP);
    if (sl7 < 5) {
      result.push({
        type: "warning", icon: AlertTriangle,
        title: "Low Sleep Quality Detected",
        desc: `Your sleep is averaging ${sl7.toFixed(1)}/10 this week. Poor rest impacts reaction time, decision-making, and stamina on court. Prioritise consistent, high-quality sleep before matches.`,
      });
    } else if (sl7 >= 7) {
      result.push({
        type: "positive", icon: TrendingUp,
        title: "Strong Sleep Routine",
        desc: `Averaging ${sl7.toFixed(1)}/10 for sleep this week${trend.dir !== "stable" ? ` — ${trend.label}` : ""}. Well-rested players show measurably better footwork and point-construction.`,
      });
    } else {
      result.push({
        type: "neutral", icon: Minus,
        title: "Moderate Sleep Levels",
        desc: `Sleep quality at ${sl7.toFixed(1)}/10 this week. Even marginal improvements here tend to have outsized effects on in-match focus and energy.`,
      });
    }
  }

  // ── Mental focus ────────────────────────────────────────────────────────
  if (me7 > 0) {
    if (me7 < 5) {
      result.push({
        type: "warning", icon: AlertTriangle,
        title: "Mental Focus Below Average",
        desc: `Mental focus averaging ${me7.toFixed(1)}/10. Consider short mindfulness sessions, pre-match visualisation, or reducing stress loads before your next competitive game.`,
      });
    } else if (me7 >= 7) {
      const trendNote = meP > 0 && me7 > meP ? ` Up from ${meP.toFixed(1)} last week — great momentum.` : "";
      result.push({
        type: "positive", icon: Zap,
        title: "Sharp Mental Focus",
        desc: `Mental focus score of ${me7.toFixed(1)}/10 this week.${trendNote} You're in a strong headspace — ideal for competitive matches and high-pressure situations.`,
      });
    }
  }

  // ── Diet ────────────────────────────────────────────────────────────────
  if (di7 > 0) {
    if (di7 < 5) {
      result.push({
        type: "warning", icon: AlertTriangle,
        title: "Nutrition Needs Attention",
        desc: `Diet quality averaging ${di7.toFixed(1)}/10. Proper fuelling before and after play directly impacts stamina in long matches and recovery between sessions.`,
      });
    } else if (di7 >= 7) {
      result.push({
        type: "positive", icon: TrendingUp,
        title: "Good Nutritional Habits",
        desc: `Diet scores averaging ${di7.toFixed(1)}/10 this week. Consistent nutrition supports faster recovery and sustained energy through 3-set matches.`,
      });
    }
  }

  // ── Conditioning ────────────────────────────────────────────────────────
  if (co7 > 0) {
    if (co7 < 4) {
      result.push({
        type: "warning", icon: AlertTriangle,
        title: "Physical Conditioning Low",
        desc: `Physical readiness averaging ${co7.toFixed(1)}/10. Listen to your body — consider lighter training or a rest day before pushing hard again.`,
      });
    } else if (co7 >= 8) {
      result.push({
        type: "positive", icon: Zap,
        title: "Peak Physical Condition",
        desc: `Conditioning scores at ${co7.toFixed(1)}/10 — you're in excellent shape. Now is the right time for high-intensity training or scheduling competitive matches.`,
      });
    } else if (co7 >= 6) {
      result.push({
        type: "neutral", icon: Activity,
        title: "Solid Physical Base",
        desc: `Physical readiness at ${co7.toFixed(1)}/10. You're ready to compete and train — keep building that conditioning base for longevity.`,
      });
    }
  }

  // ── Cross-metric: sleep vs mental correlation ────────────────────────────
  if (sl7 > 0 && me7 > 0 && sl7 < 5 && me7 < 5) {
    result.push({
      type: "warning", icon: AlertTriangle,
      title: "Sleep–Focus Spiral Detected",
      desc: `Both sleep (${sl7.toFixed(1)}) and mental focus (${me7.toFixed(1)}) are below average this week. These often reinforce each other — improving sleep is the fastest path to sharper focus.`,
    });
  }

  // ── Journaling consistency ───────────────────────────────────────────────
  const daysLogged = new Set(last7.map((e) => e.date)).size;
  if (daysLogged >= 5) {
    result.push({
      type: "positive", icon: TrendingUp,
      title: "Excellent Tracking Consistency",
      desc: `${daysLogged}/7 days logged this week. Consistent tracking is what makes these predictions accurate over time. Keep it up.`,
    });
  } else if (rated.length > 0 && daysLogged < 3) {
    result.push({
      type: "neutral", icon: Lightbulb,
      title: "Log More to Improve Accuracy",
      desc: `Only ${daysLogged} entries this week. The more check-ins you log, the more reliable and specific your insights become. Try logging daily — it takes under a minute.`,
    });
  }

  // ── Tag frequency analysis ───────────────────────────────────────────────
  const tagCounts: Record<string, number> = {};
  entries.forEach((e) => e.tags.forEach((t) => { tagCounts[t] = (tagCounts[t] ?? 0) + 1; }));
  const topTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (topTags.length >= 2) {
    result.push({
      type: "insight", icon: Lightbulb,
      title: "Your Key Focus Areas",
      desc: `Most logged topics: ${topTags.map(([t, c]) => `${t} (${c}×)`).join(", ")}. These are the areas you reflect on most. Consider whether they're strengths to build on or weaknesses to address.`,
    });
  }

  // ── Match performance context ────────────────────────────────────────────
  if (matchCount > 3) {
    const winRate = wins / matchCount;
    if (winRate >= 0.6) {
      result.push({
        type: "positive", icon: Flame,
        title: "Strong Match Record",
        desc: `${Math.round(winRate * 100)}% win rate across ${matchCount} matches. Your off-court habits are clearly translating onto the court.`,
      });
    } else if (winRate < 0.4) {
      result.push({
        type: "neutral", icon: Lightbulb,
        title: "Match Results vs. Wellness",
        desc: `${Math.round(winRate * 100)}% win rate across ${matchCount} matches. Cross-reference days with low wellness scores against match dates — there may be a pattern worth addressing.`,
      });
    }
  }

  if (streak >= 4) {
    result.push({
      type: "positive", icon: Flame,
      title: `${streak}-Day Activity Streak`,
      desc: `You're on a ${streak}-day activity streak. Consistent engagement — on and off court — is a reliable predictor of long-term improvement.`,
    });
  }

  return result;
}

// ─── Insight Card ─────────────────────────────────────────────────────────────

const INSIGHT_STYLES: Record<InsightType, { container: string; icon: string }> = {
  positive: { container: "bg-primary/5  border-primary/20",   icon: "bg-primary/10  text-primary"    },
  warning:  { container: "bg-amber-500/5 border-amber-500/20", icon: "bg-amber-400/10 text-amber-400" },
  neutral:  { container: "bg-card border-border",              icon: "bg-secondary text-muted-foreground" },
  insight:  { container: "bg-card border-border",              icon: "bg-primary/10  text-primary"    },
};

function InsightCard({ insight, delay }: { insight: Insight; delay: number }) {
  const s = INSIGHT_STYLES[insight.type];
  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay }}
      className={`p-5 rounded-xl border ${s.container}`}
    >
      <div className="flex items-start gap-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${s.icon}`}>
          <insight.icon className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-display font-semibold text-foreground">{insight.title}</h3>
          <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{insight.desc}</p>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  trend,
  delay,
}: {
  label: string;
  value: string;
  sub: string;
  trend?: { dir: "up" | "down" | "stable"; label: string };
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="p-5 rounded-xl bg-card border border-border text-center"
    >
      <p className="text-3xl font-display font-bold text-primary">{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
      {trend && (
        <div className={`inline-flex items-center gap-1 mt-2 text-xs font-medium px-2 py-0.5 rounded ${
          trend.dir === "up"   ? "bg-primary/10 text-primary" :
          trend.dir === "down" ? "bg-destructive/10 text-destructive" :
          "bg-secondary text-muted-foreground"
        }`}>
          {trend.dir === "up"   && <TrendingUp   className="w-3 h-3" />}
          {trend.dir === "down" && <TrendingDown  className="w-3 h-3" />}
          {trend.dir === "stable" && <Minus       className="w-3 h-3" />}
          {trend.label}
        </div>
      )}
      {!trend && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </motion.div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Predictions() {
  const { currentUser, userProfile } = useAuth();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    getUserJournalEntries(currentUser.uid)
      .then(setEntries)
      .finally(() => setLoading(false));
  }, [currentUser]);

  const { insights, stats, hasData } = useMemo(() => {
    const sevenAgo     = daysAgoISO(7);
    const fourteenAgo  = daysAgoISO(14);

    const rated = entries.filter(
      (e) => e.sleep > 0 || e.diet > 0 || e.conditioning > 0 || e.mental > 0
    );
    const last7  = rated.filter((e) => e.date >= sevenAgo);
    const prev7  = rated.filter((e) => e.date >= fourteenAgo && e.date < sevenAgo);

    const sl7 = avgMetric(last7, "sleep");
    const di7 = avgMetric(last7, "diet");
    const co7 = avgMetric(last7, "conditioning");
    const me7 = avgMetric(last7, "mental");

    const slP = avgMetric(prev7, "sleep");
    const meP = avgMetric(prev7, "mental");

    // Overall readiness = average of all 4 (0–10 scale)
    const allVals = [sl7, di7, co7, me7].filter((v) => v > 0);
    const readiness = allVals.length ? allVals.reduce((a, b) => a + b, 0) / allVals.length : 0;

    const daysLogged = new Set(last7.map((e) => e.date)).size;

    const winRate = (userProfile?.matchCount ?? 0) > 0
      ? Math.round(((userProfile?.wins ?? 0) / (userProfile?.matchCount ?? 1)) * 100)
      : null;

    const stats = [
      {
        label: "Readiness Score",
        value: readiness > 0 ? `${readiness.toFixed(1)}/10` : "—",
        sub: "avg of all metrics",
        trend: readiness > 0
          ? trendLabel(readiness, (slP + meP) / Math.max(prev7.length > 0 ? 2 : 0, 1) || 0)
          : undefined,
      },
      {
        label: "Sleep Quality (7d avg)",
        value: sl7 > 0 ? `${sl7.toFixed(1)}/10` : "—",
        sub: "last 7 days",
        trend: sl7 > 0 ? trendLabel(sl7, slP) : undefined,
      },
      {
        label: "Mental Focus (7d avg)",
        value: me7 > 0 ? `${me7.toFixed(1)}/10` : "—",
        sub: "last 7 days",
        trend: me7 > 0 ? trendLabel(me7, meP) : undefined,
      },
      {
        label: winRate !== null ? "Match Win Rate" : "Days Logged (7d)",
        value: winRate !== null ? `${winRate}%` : `${daysLogged}/7`,
        sub: winRate !== null ? `${userProfile?.matchCount} confirmed matches` : "journal entries",
      },
    ];

    const insights = buildInsights(
      entries,
      userProfile?.wins ?? 0,
      userProfile?.losses ?? 0,
      userProfile?.matchCount ?? 0,
      userProfile?.streak ?? 0
    );

    return { insights, stats, hasData: rated.length > 0 };
  }, [entries, userProfile]);

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Predictions & Insights</h1>
          <p className="text-muted-foreground mt-1">
            Pattern analysis derived from your Performance Journal
          </p>
        </div>

        {loading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : !hasData ? (
          /* ── Empty state ──────────────────────────────────────────────── */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center justify-center py-24 text-center gap-4"
          >
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Activity className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h2 className="font-display font-semibold text-foreground text-lg">No data to analyse yet</h2>
              <p className="text-muted-foreground text-sm mt-1 max-w-sm">
                Head to the <span className="text-primary font-medium">Performance Journal</span> and
                start rating your daily sleep, diet, conditioning, and mental focus.
                Insights will appear here once you have a few entries.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 mt-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><Moon className="w-4 h-4 text-primary" /> Sleep quality</span>
              <span className="flex items-center gap-1.5"><Utensils className="w-4 h-4 text-primary" /> Nutrition</span>
              <span className="flex items-center gap-1.5"><Dumbbell className="w-4 h-4 text-primary" /> Physical readiness</span>
              <span className="flex items-center gap-1.5"><Brain className="w-4 h-4 text-primary" /> Mental focus</span>
            </div>
          </motion.div>
        ) : (
          <>
            {/* ── Stat cards ────────────────────────────────────────────── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {stats.map((s, i) => (
                <StatCard key={s.label} {...s} delay={i * 0.08} />
              ))}
            </div>

            {/* ── Pattern Insights ──────────────────────────────────────── */}
            <div>
              <h2 className="font-display font-semibold text-foreground mb-4 flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" /> Pattern Insights
                <span className="text-xs font-normal text-muted-foreground ml-1">
                  based on your last {Math.min(entries.length, 30)} journal entries
                </span>
              </h2>

              {insights.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  <p className="text-sm">Keep logging — more entries unlock more specific insights.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {insights.map((ins, i) => (
                    <InsightCard key={ins.title} insight={ins} delay={i * 0.06} />
                  ))}
                </div>
              )}
            </div>

            {/* ── Disclaimer ────────────────────────────────────────────── */}
            <p className="text-xs text-muted-foreground text-center pb-2">
              Insights are generated from your logged data only — no external AI calls.
              The more consistently you log, the more accurate the patterns become.
            </p>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
