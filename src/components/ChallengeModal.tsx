import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Swords, MapPin, Calendar, Clock, MessageSquare, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { sendChallenge, UserProfile } from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";

interface Props {
  opponent: UserProfile;
  onClose: () => void;
}

export default function ChallengeModal({ opponent, onClose }: Props) {
  const { currentUser, userProfile } = useAuth();
  const { toast } = useToast();

  const today = new Date().toISOString().split("T")[0];

  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [location, setLocation] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function validate() {
    const errs: Record<string, string> = {};
    if (!date) errs.date = "Please pick a date";
    else if (date < today) errs.date = "Date must be today or in the future";
    if (!time) errs.time = "Please set a time";
    if (!location.trim()) errs.location = "Location is required";
    return errs;
  }

  async function handleSend() {
    if (!currentUser || !userProfile) return;
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSending(true);
    try {
      await sendChallenge({
        fromId: currentUser.uid,
        fromName: userProfile.displayName,
        toId: opponent.uid,
        toName: opponent.displayName,
        scheduledDate: date,
        scheduledTime: time,
        location: location.trim(),
        message: message.trim(),
        status: "pending",
      });
      toast({ title: `Challenge sent to ${opponent.displayName}!` });
      onClose();
    } catch (err) {
      console.error(err);
      toast({ title: "Failed to send challenge", variant: "destructive" });
    } finally {
      setSending(false);
    }
  }

  return (
    <AnimatePresence>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ duration: 0.2 }}
          className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border">
            <div className="flex items-center gap-2">
              <Swords className="w-5 h-5 text-primary" />
              <h2 className="font-display font-bold text-foreground">Send Challenge</h2>
            </div>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Opponent info */}
          <div className="px-6 py-4 flex items-center gap-3 bg-secondary/30 border-b border-border">
            <div className="w-10 h-10 rounded-full bg-primary/10 overflow-hidden flex items-center justify-center flex-shrink-0">
              {opponent.photoURL ? (
                <img src={opponent.photoURL} referrerPolicy="no-referrer" className="w-10 h-10 object-cover" alt="" />
              ) : (
                <span className="text-primary font-display font-bold">{opponent.displayName.charAt(0)}</span>
              )}
            </div>
            <div>
              <p className="font-medium text-foreground text-sm">{opponent.displayName}</p>
              <p className="text-xs text-muted-foreground">{opponent.level} · {opponent.location ?? "Unknown location"}</p>
            </div>
          </div>

          {/* Form */}
          <div className="px-6 py-5 space-y-4">
            {/* Date & Time row */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Date <span className="text-destructive">*</span>
                </label>
                <input
                  type="date"
                  min={today}
                  value={date}
                  onChange={(e) => { setDate(e.target.value); setErrors((p) => ({ ...p, date: "" })); }}
                  className={`w-full px-3 py-2 rounded-lg bg-secondary border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary ${errors.date ? "border-destructive" : "border-border"}`}
                />
                {errors.date && <p className="text-xs text-destructive mt-1">{errors.date}</p>}
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Time <span className="text-destructive">*</span>
                </label>
                <input
                  type="time"
                  value={time}
                  onChange={(e) => { setTime(e.target.value); setErrors((p) => ({ ...p, time: "" })); }}
                  className={`w-full px-3 py-2 rounded-lg bg-secondary border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary ${errors.time ? "border-destructive" : "border-border"}`}
                />
                {errors.time && <p className="text-xs text-destructive mt-1">{errors.time}</p>}
              </div>
            </div>

            {/* Location */}
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1">
                <MapPin className="w-3 h-3" /> Location <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => { setLocation(e.target.value); setErrors((p) => ({ ...p, location: "" })); }}
                placeholder="e.g. Central Park Courts, Court 3"
                className={`w-full px-3 py-2 rounded-lg bg-secondary border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary ${errors.location ? "border-destructive" : "border-border"}`}
              />
              {errors.location && <p className="text-xs text-destructive mt-1">{errors.location}</p>}
            </div>

            {/* Message */}
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 flex items-center gap-1">
                <MessageSquare className="w-3 h-3" /> Message <span className="text-muted-foreground">(optional)</span>
              </label>
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Any message for your opponent..."
                className="w-full px-3 py-2 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
              />
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-border flex justify-end gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-border text-muted-foreground text-sm hover:text-foreground transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSend}
              disabled={sending}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Swords className="w-4 h-4" />}
              {sending ? "Sending..." : "Send Challenge"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
