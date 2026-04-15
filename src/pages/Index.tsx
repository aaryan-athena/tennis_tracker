import { Link } from "react-router-dom";
import { motion, useMotionValue, useTransform, animate, useInView } from "framer-motion";
import {
  Trophy, Users, Target, Activity, ArrowRight, Swords, MessageCircle,
  BarChart3, Flame, MapPin, Star, ChevronDown, CheckCircle, Globe,
  Brain, Moon, Dumbbell, Utensils, Zap, TrendingUp,
} from "lucide-react";
import heroImage from "@/assets/hero-tennis.jpg";
import { useEffect, useRef } from "react";
import { Logo } from "@/components/Logo";

// ─── Animated counter ─────────────────────────────────────────────────────────

function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const count = useMotionValue(0);
  const rounded = useTransform(count, (v) => Math.round(v).toLocaleString() + suffix);

  useEffect(() => {
    if (isInView) animate(count, to, { duration: 2, ease: "easeOut" });
  }, [isInView]);

  return <motion.span ref={ref}>{rounded}</motion.span>;
}

// ─── Section heading ──────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold uppercase tracking-wider mb-4">
      {children}
    </span>
  );
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const FEATURES = [
  {
    icon: Users,
    title: "Find Players",
    desc: "Discover nearby players filtered by level, location, and play style. Every profile shows win rate, streak, and tags.",
    color: "text-blue-400",
    bg: "bg-blue-400/10",
  },
  {
    icon: Swords,
    title: "Challenge System",
    desc: "Schedule a match with a date, time, and location. Opponents accept or decline — all tracked in real time.",
    color: "text-primary",
    bg: "bg-primary/10",
  },
  {
    icon: Target,
    title: "Activity Log",
    desc: "Log matches against platform or external players. Opponents confirm results — disputed matches can be corrected and resubmitted.",
    color: "text-amber-400",
    bg: "bg-amber-400/10",
  },
  {
    icon: Trophy,
    title: "Leaderboard",
    desc: "Compete for ranking across Global, National, and Local scopes. Points based on wins, win-rate, and active streak.",
    color: "text-yellow-400",
    bg: "bg-yellow-400/10",
  },
  {
    icon: BarChart3,
    title: "Performance Journal",
    desc: "Rate sleep, nutrition, physical readiness, and mental focus daily. The data feeds directly into your Predictions page.",
    color: "text-purple-400",
    bg: "bg-purple-400/10",
  },
  {
    icon: Activity,
    title: "Predictions & Insights",
    desc: "Pattern analysis from your journal entries. Spot correlations, trends, and readiness scores — no AI API, all your data.",
    color: "text-cyan-400",
    bg: "bg-cyan-400/10",
  },
  {
    icon: MessageCircle,
    title: "In-App Chat",
    desc: "Message any CourtSync player directly. Coordinate match times, share tips, or just talk tennis.",
    color: "text-pink-400",
    bg: "bg-pink-400/10",
  },
  {
    icon: Flame,
    title: "Streak Tracking",
    desc: "Daily activity streaks reward consistency. Every match logged or training session keeps your streak alive.",
    color: "text-orange-400",
    bg: "bg-orange-400/10",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Build Your Profile",
    desc: "Set your level, location (country, state, city), and play style tags. Your profile is your tennis identity.",
    icon: Users,
  },
  {
    num: "02",
    title: "Find & Challenge",
    desc: "Browse players near you. Send a challenge with your preferred date, time, and location — they accept or decline.",
    icon: Swords,
  },
  {
    num: "03",
    title: "Track, Analyse & Climb",
    desc: "Log every match and training session. Journal your wellness. Watch your insights evolve and your ranking climb.",
    icon: TrendingUp,
  },
];

const MOCK_LEADERBOARD = [
  { name: "Priya Sharma",   pts: 2840, wins: 24, losses: 4,  streak: 7,  country: "India" },
  { name: "Marcus Webb",    pts: 2510, wins: 19, losses: 6,  streak: 5,  country: "UK"    },
  { name: "Yuki Nakamura",  pts: 2280, wins: 16, losses: 7,  streak: 3,  country: "Japan" },
  { name: "Sofia Herrera",  pts: 2050, wins: 14, losses: 9,  streak: 2,  country: "Spain" },
];

const JOURNAL_METRICS = [
  { label: "Sleep Quality",      icon: Moon,     value: 8, color: "bg-primary" },
  { label: "Nutrition",          icon: Utensils, value: 7, color: "bg-primary" },
  { label: "Physical Readiness", icon: Dumbbell, value: 9, color: "bg-primary" },
  { label: "Mental Focus",       icon: Brain,    value: 6, color: "bg-amber-400" },
];

const STATS = [
  { value: 1200, suffix: "+", label: "Players" },
  { value: 580, suffix: "+", label: "Matches Logged" },
  { value: 22,   suffix: "+", label: "Cities" },
  { value: 94,    suffix: "%", label: "Active Users" },
];

// ─── Main component ───────────────────────────────────────────────────────────

export default function Index() {
  return (
    <div className="min-h-screen bg-background overflow-x-hidden">

      {/* ── Navbar ──────────────────────────────────────────────────────── */}
      <motion.nav
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="fixed top-0 w-full z-50 glass"
      >
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between py-4">
          <Logo size={30} />
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">How it works</a>
            <a href="#leaderboard" className="hover:text-foreground transition-colors">Leaderboard</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
              Sign In
            </Link>
            <Link
              to="/signup"
              className="px-5 py-2 text-sm font-bold rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
            >
              Get Started
            </Link>
          </div>
        </div>
      </motion.nav>

      {/* ── Hero ────────────────────────────────────────────────────────── */}
      <section className="relative min-h-screen flex items-center overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0">
          <img src={heroImage} alt="Tennis court" className="w-full h-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/75 to-background/30" />
        </div>

        {/* Floating background orbs */}
        <motion.div
          animate={{ y: [0, -30, 0], opacity: [0.15, 0.3, 0.15] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-1/3 right-1/4 w-96 h-96 rounded-full bg-primary/10 blur-3xl pointer-events-none"
        />
        <motion.div
          animate={{ y: [0, 25, 0], opacity: [0.1, 0.2, 0.1] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 2 }}
          className="absolute bottom-1/4 left-1/3 w-72 h-72 rounded-full bg-primary/8 blur-3xl pointer-events-none"
        />

        <div className="max-w-7xl mx-auto px-6 relative z-10 pt-24 pb-16 w-full">
          <div className="max-w-3xl">

            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <SectionLabel>
                <Star className="w-3 h-3" /> The complete tennis platform
              </SectionLabel>
            </motion.div>

            {/* Headline */}
            <motion.h1
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="text-5xl md:text-7xl font-display font-bold leading-[1.1] mb-6"
            >
              Serve.{" "}
              <span className="gradient-text text-glow">Track.</span>
              <br />
              Dominate.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
              className="text-lg md:text-xl text-muted-foreground max-w-xl mb-10 leading-relaxed"
            >
              Find players near you, schedule challenges, track every match, and unlock
              data-driven insights from your daily performance journal.
            </motion.p>

            {/* CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-wrap gap-4 mb-16"
            >
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-primary text-primary-foreground font-bold text-base hover:opacity-90 transition-all hover:shadow-[0_0_30px_-5px_hsl(142_71%_45%/0.5)] group"
              >
                Start for Free
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl border border-border text-foreground font-medium text-base hover:bg-secondary transition-colors"
              >
                See Features
                <ChevronDown className="w-4 h-4" />
              </a>
            </motion.div>

            {/* Quick feature pills */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.5 }}
              className="flex flex-wrap gap-2"
            >
              {["Challenge System", "Live Leaderboard", "Performance Journal", "Pattern Insights", "In-App Chat"].map((pill, i) => (
                <motion.span
                  key={pill}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5 + i * 0.07 }}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-card/80 border border-border text-xs text-muted-foreground"
                >
                  <CheckCircle className="w-3 h-3 text-primary" /> {pill}
                </motion.span>
              ))}
            </motion.div>
          </div>
        </div>

        {/* Scroll hint */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          >
            <ChevronDown className="w-6 h-6 text-muted-foreground" />
          </motion.div>
        </motion.div>
      </section>

      {/* ── Stats Bar ───────────────────────────────────────────────────── */}
      <section className="border-y border-border bg-card/50 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {STATS.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <p className="text-4xl font-display font-bold text-primary">
                  <CountUp to={s.value} suffix={s.suffix} />
                </p>
                <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────────────────── */}
      <section id="features" className="py-28">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <SectionLabel><Zap className="w-3 h-3" /> Everything in one place</SectionLabel>
            <h2 className="text-4xl md:text-5xl font-display font-bold mb-4">
              Built for Players Who Take{" "}
              <span className="gradient-text">Tennis Seriously</span>
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto text-lg">
              Every feature is designed around the way real tennis players train, compete, and improve.
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ delay: i * 0.07, type: "spring", stiffness: 100 }}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
                className="p-6 rounded-2xl bg-card border border-border hover:glow-border transition-all cursor-default group"
              >
                <div className={`w-11 h-11 rounded-xl ${f.bg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                  <f.icon className={`w-5 h-5 ${f.color}`} />
                </div>
                <h3 className="font-display font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it Works ────────────────────────────────────────────────── */}
      <section id="how-it-works" className="py-28 bg-card/30 border-y border-border">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <SectionLabel><CheckCircle className="w-3 h-3" /> Simple by design</SectionLabel>
            <h2 className="text-4xl md:text-5xl font-display font-bold mb-4">
              Up and Running in <span className="gradient-text">3 Steps</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Connecting line */}
            <div className="hidden md:block absolute top-14 left-[calc(33%+1rem)] right-[calc(33%+1rem)] h-px border-t border-dashed border-border" />

            {STEPS.map((step, i) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, type: "spring", stiffness: 80 }}
                className="relative text-center p-8 rounded-2xl bg-card border border-border"
              >
                <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-6">
                  <step.icon className="w-5 h-5 text-primary" />
                </div>
                <span className="font-display font-bold text-primary text-sm mb-2 block">{step.num}</span>
                <h3 className="font-display font-bold text-foreground text-xl mb-3">{step.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{step.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Leaderboard Spotlight ────────────────────────────────────────── */}
      <section id="leaderboard" className="py-28">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">

            {/* Copy */}
            <motion.div
              initial={{ opacity: 0, x: -40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 70 }}
            >
              <SectionLabel><Trophy className="w-3 h-3" /> Rankings</SectionLabel>
              <h2 className="text-4xl md:text-5xl font-display font-bold mb-6 leading-tight">
                Compete at Every{" "}
                <span className="gradient-text">Scale</span>
              </h2>
              <p className="text-muted-foreground text-lg leading-relaxed mb-8">
                Switch between Local, National, and Global views. Points are calculated
                from confirmed wins, win percentage, and active streak — so every match matters.
              </p>
              <div className="space-y-3">
                {[
                  { icon: MapPin, label: "Local",    sub: "Players in your state" },
                  { icon: Globe,  label: "National", sub: "Players from your country" },
                  { icon: Trophy, label: "Global",   sub: "Best players worldwide"  },
                ].map(({ icon: Icon, label, sub }) => (
                  <div key={label} className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground text-sm">{label}</p>
                      <p className="text-xs text-muted-foreground">{sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Mock leaderboard */}
            <motion.div
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 70, delay: 0.1 }}
              className="rounded-2xl bg-card border border-border overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-border bg-secondary/30">
                <span className="font-display font-semibold text-foreground">Top Players</span>
                <div className="flex gap-1">
                  {["Local", "National", "Global"].map((s, i) => (
                    <span key={s} className={`px-3 py-1 rounded-md text-xs font-medium ${i === 2 ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* Rows */}
              <div className="divide-y divide-border/50">
                {MOCK_LEADERBOARD.map((p, i) => (
                  <motion.div
                    key={p.name}
                    initial={{ opacity: 0, x: 20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 + i * 0.08 }}
                    className="flex items-center gap-4 px-5 py-4 hover:bg-secondary/20 transition-colors"
                  >
                    <span className={`w-6 text-center font-display font-bold text-sm ${i === 0 ? "text-amber-400" : "text-muted-foreground"}`}>
                      {i === 0 ? "🏆" : `#${i + 1}`}
                    </span>
                    <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-primary font-display font-bold text-sm">{p.name.charAt(0)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground text-sm">{p.name}</p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <MapPin className="w-3 h-3" />{p.country}
                        {p.streak >= 3 && (
                          <span className="flex items-center gap-0.5 text-primary">
                            <Flame className="w-3 h-3" />{p.streak}d
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-display font-bold text-primary text-sm">{p.pts.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">{p.wins}W–{p.losses}L</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="px-5 py-4 border-t border-border bg-secondary/10 text-center">
                <p className="text-xs text-muted-foreground">Sign up to see your rank</p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Journal + Insights Spotlight ─────────────────────────────────── */}
      <section className="py-28 bg-card/30 border-y border-border">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">

            {/* Mock journal card */}
            <motion.div
              initial={{ opacity: 0, x: -40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 70 }}
              className="rounded-2xl bg-card border border-border p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <span className="font-display font-semibold text-foreground">Today's Check-in</span>
                <span className="text-xs text-muted-foreground">Apr 15, 2026</span>
              </div>

              {JOURNAL_METRICS.map((m, i) => {
                const pct = ((m.value - 1) / 9) * 100;
                return (
                  <motion.div
                    key={m.label}
                    initial={{ opacity: 0, x: -20 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.1 + i * 0.1 }}
                    className="space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-muted-foreground">
                        <m.icon className="w-4 h-4" /> {m.label}
                      </span>
                      <span className={`font-bold ${m.value >= 7 ? "text-primary" : "text-amber-400"}`}>
                        {m.value}/10
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-secondary">
                      <motion.div
                        className={`h-full rounded-full ${m.color}`}
                        initial={{ width: 0 }}
                        whileInView={{ width: `${pct}%` }}
                        viewport={{ once: true }}
                        transition={{ delay: 0.3 + i * 0.1, duration: 0.8, ease: "easeOut" }}
                      />
                    </div>
                  </motion.div>
                );
              })}

              {/* Insight preview */}
              <div className="mt-2 p-4 rounded-xl bg-primary/5 border border-primary/20">
                <div className="flex items-start gap-3">
                  <TrendingUp className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    <span className="text-primary font-medium">Strong Physical Readiness.</span>{" "}
                    Conditioning at 9/10 — great time for a high-intensity session or competitive match.
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Copy */}
            <motion.div
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 70, delay: 0.1 }}
            >
              <SectionLabel><Activity className="w-3 h-3" /> Insights engine</SectionLabel>
              <h2 className="text-4xl md:text-5xl font-display font-bold mb-6 leading-tight">
                Your Journal Becomes Your{" "}
                <span className="gradient-text">Coach</span>
              </h2>
              <p className="text-muted-foreground text-lg leading-relaxed mb-8">
                Rate four daily metrics — sleep, nutrition, physical readiness, and mental focus.
                CourtSync analyses your patterns and surfaces insights specific to your data.
              </p>
              <div className="space-y-4">
                {[
                  { title: "Readiness Score",    sub: "Weighted average of all 4 metrics for today"        },
                  { title: "7-Day Trends",        sub: "Compare this week vs last — rising or declining?"   },
                  { title: "Pattern Alerts",      sub: "Low sleep + low focus? We'll flag the connection"   },
                  { title: "Match Correlation",   sub: "Do your wellness scores predict your win rate?"     },
                ].map((item, i) => (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    className="flex items-start gap-3"
                  >
                    <CheckCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-foreground text-sm">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.sub}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── Final CTA ───────────────────────────────────────────────────── */}
      <section className="py-32 relative overflow-hidden">
        {/* Glow background */}
        <motion.div
          animate={{ scale: [1, 1.1, 1], opacity: [0.15, 0.25, 0.15] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div className="w-[600px] h-[300px] rounded-full bg-primary/20 blur-3xl" />
        </motion.div>

        <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 80 }}
          >
            <SectionLabel><Flame className="w-3 h-3" /> Start today</SectionLabel>
            <h2 className="text-4xl md:text-6xl font-display font-bold mb-6 leading-tight">
              Ready to Level Up
              <br />
              <span className="gradient-text text-glow">Your Game?</span>
            </h2>
            <p className="text-muted-foreground text-xl mb-10 max-w-lg mx-auto">
              Join thousands of players already tracking, competing, and improving on CourtSync.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-primary text-primary-foreground font-bold text-base hover:opacity-90 transition-all hover:shadow-[0_0_40px_-8px_hsl(142_71%_45%/0.6)] group"
              >
                Create Free Account
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl border border-border text-foreground font-medium text-base hover:bg-secondary transition-colors"
              >
                Sign In
              </Link>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">Free to join · No credit card required</p>
          </motion.div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────────────────────── */}
      <footer className="border-t border-border py-10 bg-card/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <Logo size={26} />
            <div className="flex gap-6 text-sm text-muted-foreground">
              <a href="#features"      className="hover:text-foreground transition-colors">Features</a>
              <a href="#how-it-works"  className="hover:text-foreground transition-colors">How it works</a>
              <a href="#leaderboard"   className="hover:text-foreground transition-colors">Leaderboard</a>
              <Link to="/login"        className="hover:text-foreground transition-colors">Sign In</Link>
            </div>
            <p className="text-sm text-muted-foreground">© 2026 CourtSync. Built for tennis players.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
