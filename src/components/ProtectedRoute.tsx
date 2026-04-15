import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { isProfileComplete } from "@/lib/firestore";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentUser, userProfile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center animate-pulse">
            <span className="text-primary-foreground font-display font-bold text-sm">CS</span>
          </div>
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Profile page is always accessible so the user can actually complete it.
  // All other dashboard routes require a complete profile first.
  const onProfilePage = location.pathname === "/profile";
  if (!onProfilePage && !isProfileComplete(userProfile)) {
    return <Navigate to="/profile" state={{ requiresSetup: true }} replace />;
  }

  return <>{children}</>;
}
