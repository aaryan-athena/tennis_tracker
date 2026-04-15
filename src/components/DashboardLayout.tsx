import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Home, Users, Trophy, BarChart3, Target, MessageCircle,
  User, LogOut, Menu, X, Activity, Swords,
} from "lucide-react";
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { subscribeToPendingChallengeCount } from "@/lib/firestore";
import { Logo } from "@/components/Logo";

const navItems = [
  { path: "/dashboard",  label: "Dashboard",   icon: Home },
  { path: "/players",    label: "Find Players", icon: Users },
  { path: "/challenges", label: "Challenges",   icon: Swords },
  { path: "/matches",    label: "Activity Log", icon: Target },
  { path: "/leaderboard",label: "Leaderboard",  icon: Trophy },
  { path: "/metrics",    label: "Journal",      icon: BarChart3 },
  { path: "/predictions",label: "Predictions",  icon: Activity },
  { path: "/chat",       label: "Chat",         icon: MessageCircle },
  { path: "/profile",    label: "Profile",      icon: User },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const { currentUser, userProfile, logOut } = useAuth();

  // Live badge for pending challenges
  useEffect(() => {
    if (!currentUser) return;
    const unsub = subscribeToPendingChallengeCount(currentUser.uid, setPendingCount);
    return unsub;
  }, [currentUser]);

  async function handleSignOut() {
    await logOut();
    navigate("/login");
  }

  const displayName = userProfile?.displayName || currentUser?.displayName || "Player";
  const initial = displayName.charAt(0).toUpperCase();

  function NavItem({ item, onClick }: { item: typeof navItems[0]; onClick?: () => void }) {
    const isActive = location.pathname === item.path;
    const showBadge = item.path === "/challenges" && pendingCount > 0;
    return (
      <Link
        to={item.path}
        onClick={onClick}
        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
          isActive
            ? "bg-primary/10 text-primary glow-border"
            : "text-muted-foreground hover:bg-secondary hover:text-foreground"
        }`}
      >
        <item.icon className="w-4 h-4 flex-shrink-0" />
        <span className="flex-1">{item.label}</span>
        {showBadge && (
          <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
            {pendingCount > 9 ? "9+" : pendingCount}
          </span>
        )}
      </Link>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 border-r border-border bg-card p-4">
        <Link to="/" className="mb-8 px-3 block">
          <Logo size={30} />
        </Link>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => <NavItem key={item.path} item={item} />)}
        </nav>

        {/* User info + sign out */}
        <div className="mt-auto pt-4 border-t border-border space-y-2">
          <Link
            to="/profile"
            className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-secondary transition-colors"
          >
            <div className="w-8 h-8 rounded-full bg-primary/10 overflow-hidden flex items-center justify-center flex-shrink-0">
              {currentUser?.photoURL ? (
                <img src={currentUser.photoURL} referrerPolicy="no-referrer" className="w-8 h-8 object-cover" alt="" />
              ) : (
                <span className="text-primary font-display font-bold text-sm">{initial}</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{displayName}</p>
              <p className="text-xs text-muted-foreground truncate">{currentUser?.email}</p>
            </div>
          </Link>
          <button
            onClick={handleSignOut}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-all"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 glass px-4 py-3 flex items-center justify-between">
        <Link to="/">
          <Logo size={26} />
        </Link>
        <div className="flex items-center gap-2">
          {pendingCount > 0 && (
            <Link to="/challenges" className="relative">
              <Swords className="w-5 h-5 text-muted-foreground" />
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
                {pendingCount > 9 ? "9+" : pendingCount}
              </span>
            </Link>
          )}
          <button onClick={() => setMobileOpen(!mobileOpen)} className="text-foreground">
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, x: -300 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -300 }}
            className="fixed inset-0 z-40 lg:hidden"
          >
            <div className="absolute inset-0 bg-background/80" onClick={() => setMobileOpen(false)} />
            <div className="relative w-64 h-full bg-card border-r border-border p-4 pt-16 flex flex-col">
              <nav className="space-y-1 flex-1">
                {navItems.map((item) => (
                  <NavItem key={item.path} item={item} onClick={() => setMobileOpen(false)} />
                ))}
              </nav>
              <div className="pt-4 border-t border-border space-y-2">
                <div className="flex items-center gap-3 px-3 py-2">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-primary font-display font-bold text-sm">{initial}</span>
                  </div>
                  <p className="text-sm font-medium text-foreground truncate">{displayName}</p>
                </div>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 lg:p-8 p-4 pt-16 lg:pt-8 overflow-auto">
        {children}
      </main>
    </div>
  );
}
