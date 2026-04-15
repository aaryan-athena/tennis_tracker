import DashboardLayout from "@/components/DashboardLayout";
import { motion } from "framer-motion";
import { Camera, Save, Plus, X, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { useState, useEffect, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { Country, State, City } from "country-state-city";
import { useAuth } from "@/contexts/AuthContext";
import { updateUserProfile, isProfileComplete, UserProfile } from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";

const AVAILABLE_TAGS = [
  "Big Serve", "Net Player", "Baseline", "Clay Specialist", "Grass Court",
  "Aggressive", "Counter-Puncher", "All-Court", "Lefty", "Heavy Topspin",
  "Serve & Volley", "Defensive", "Flat Hitter", "Slice Master",
];

// ─── Field components at module scope (never inside the parent component) ─────

function InputField({
  label,
  name,
  type = "text",
  placeholder,
  value,
  onChange,
  error,
  required,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (name: string, value: string) => void;
  error?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="text-sm text-muted-foreground mb-1 block">
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(name, e.target.value)}
        placeholder={placeholder}
        className={`w-full px-3 py-2.5 rounded-lg bg-secondary border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary transition-colors ${
          error ? "border-destructive focus:ring-destructive" : "border-border"
        }`}
      />
      {error && (
        <p className="flex items-center gap-1 mt-1 text-xs text-destructive">
          <AlertCircle className="w-3 h-3 flex-shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}

function SelectField({
  label,
  name,
  value,
  options,
  onChange,
  error,
  required,
  disabled,
  placeholder,
}: {
  label: string;
  name: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (name: string, value: string) => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="text-sm text-muted-foreground mb-1 block">
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </label>
      <select
        value={value}
        onChange={(e) => onChange(name, e.target.value)}
        disabled={disabled}
        className={`w-full px-3 py-2.5 rounded-lg bg-secondary border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary appearance-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
          error ? "border-destructive focus:ring-destructive" : "border-border"
        }`}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && (
        <p className="flex items-center gap-1 mt-1 text-xs text-destructive">
          <AlertCircle className="w-3 h-3 flex-shrink-0" /> {error}
        </p>
      )}
    </div>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function splitDisplayName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);
  return {
    firstName: parts[0] ?? "",
    lastName: parts.slice(1).join(" "),
  };
}

// ─── Main Page ────────────────────────────────────────────────────────────────

type FormErrors = Partial<Record<"firstName" | "lastName" | "country" | "yearsPlaying" | "age", string>>;

export default function Profile() {
  const { currentUser, userProfile, refreshProfile } = useAuth();
  const { toast } = useToast();
  const location = useLocation();

  const requiresSetup = (location.state as any)?.requiresSetup === true;

  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    age: "",
    country: "",
    state: "",
    city: "",
    yearsPlaying: "",
    backhand: "two-handed" as "two-handed" | "one-handed",
    level: "Intermediate" as UserProfile["level"],
    preferredSurface: "hard" as UserProfile["preferredSurface"],
    dominantHand: "right" as UserProfile["dominantHand"],
    racketBrand: "",
    bio: "",
    tags: [] as string[],
  });

  // ── Location data derived from selections ──────────────────────────────────

  const allCountries = useMemo(
    () =>
      Country.getAllCountries().map((c) => ({
        label: `${c.flag ?? ""} ${c.name}`.trim(),
        value: c.isoCode,
      })),
    []
  );

  const statesForCountry = useMemo(() => {
    if (!form.country) return [];
    return State.getStatesOfCountry(form.country).map((s) => ({
      label: s.name,
      value: s.isoCode,
    }));
  }, [form.country]);

  const citiesForState = useMemo(() => {
    if (!form.country || !form.state) return [];
    return City.getCitiesOfState(form.country, form.state).map((c) => ({
      label: c.name,
      value: c.name,
    }));
  }, [form.country, form.state]);

  // ── Populate form when profile loads ──────────────────────────────────────

  useEffect(() => {
    if (!userProfile) return;

    let { firstName, lastName } = {
      firstName: userProfile.firstName ?? "",
      lastName: userProfile.lastName ?? "",
    };

    if (!firstName && !lastName) {
      const source = currentUser?.displayName || userProfile.displayName || "";
      if (source) {
        const split = splitDisplayName(source);
        firstName = split.firstName;
        lastName = split.lastName;
      }
    }

    setForm({
      firstName,
      lastName,
      age: userProfile.age?.toString() ?? "",
      country: userProfile.country ?? "",
      state: userProfile.state ?? "",
      city: userProfile.city ?? "",
      yearsPlaying: userProfile.yearsPlaying?.toString() ?? "",
      backhand: userProfile.backhand ?? "two-handed",
      level: userProfile.level ?? "Intermediate",
      preferredSurface: userProfile.preferredSurface ?? "hard",
      dominantHand: userProfile.dominantHand ?? "right",
      racketBrand: userProfile.racketBrand ?? "",
      bio: userProfile.bio ?? "",
      tags: userProfile.tags ?? [],
    });
  }, [userProfile, currentUser?.displayName]);

  function update(key: string, value: string) {
    setForm((f) => {
      const next = { ...f, [key]: value };
      // Reset dependent fields when parent changes
      if (key === "country") { next.state = ""; next.city = ""; }
      if (key === "state")   { next.city = ""; }
      return next;
    });
    if (submitted) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function toggleTag(tag: string) {
    setForm((f) => ({
      ...f,
      tags: f.tags.includes(tag) ? f.tags.filter((t) => t !== tag) : [...f.tags, tag],
    }));
  }

  function validate(): FormErrors {
    const errs: FormErrors = {};
    if (!form.firstName.trim())  errs.firstName   = "First name is required";
    if (!form.lastName.trim())   errs.lastName    = "Last name is required";
    if (!form.country)           errs.country     = "Country is required";
    if (!form.yearsPlaying.trim() || Number(form.yearsPlaying) < 0)
      errs.yearsPlaying = "Years playing is required";
    if (!form.age.trim() || Number(form.age) <= 0)
      errs.age = "Age is required";
    return errs;
  }

  async function handleSave() {
    if (!currentUser) return;

    setSubmitted(true);
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      toast({
        title: "Please fill in required fields",
        description: "Fields marked with * must be completed.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const derivedName = `${form.firstName.trim()} ${form.lastName.trim()}`.trim();

      // Build human-readable location string for display
      const countryName = Country.getCountryByCode(form.country)?.name ?? form.country;
      const stateName   = form.state
        ? State.getStateByCodeAndCountry(form.state, form.country)?.name ?? form.state
        : "";
      const locationParts = [form.city, stateName, countryName].filter(Boolean);
      const locationStr = locationParts.join(", ");

      await updateUserProfile(currentUser.uid, {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        displayName: derivedName,
        age: form.age ? Number(form.age) : undefined,
        country: form.country,
        state: form.state || undefined,
        city: form.city || undefined,
        location: locationStr,
        yearsPlaying: form.yearsPlaying ? Number(form.yearsPlaying) : undefined,
        backhand: form.backhand,
        level: form.level,
        preferredSurface: form.preferredSurface,
        dominantHand: form.dominantHand,
        racketBrand: form.racketBrand,
        bio: form.bio,
        tags: form.tags,
      });
      await refreshProfile();
      toast({ title: "Profile saved!" });
    } catch (err) {
      console.error("Save profile error:", err);
      toast({ title: "Failed to save profile", description: "Check console for details.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  const displayName = userProfile?.displayName || currentUser?.displayName || "?";
  const initial = displayName.charAt(0).toUpperCase();
  const photoURL = currentUser?.photoURL ?? userProfile?.photoURL;
  const profileComplete = isProfileComplete(userProfile);

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">

        {/* Setup required banner */}
        {(requiresSetup || (!profileComplete && userProfile !== null)) && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-3 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium">Complete your profile to continue</p>
              <p className="text-xs mt-0.5 text-amber-400/80">
                Fill in your name, age, country and tennis details to unlock all features.
              </p>
            </div>
          </motion.div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h1 className="text-3xl font-display font-bold text-foreground">Profile Settings</h1>
          {userProfile && (
            <div className="flex gap-4 text-center">
              <div>
                <p className="text-lg font-bold text-foreground">{userProfile.matchCount ?? 0}</p>
                <p className="text-xs text-muted-foreground">Matches</p>
              </div>
              <div>
                <p className="text-lg font-bold text-primary">{userProfile.streak ?? 0}</p>
                <p className="text-xs text-muted-foreground">Day Streak</p>
              </div>
              <div>
                <p className="text-lg font-bold text-foreground">
                  {userProfile.matchCount
                    ? Math.round((userProfile.wins / userProfile.matchCount) * 100)
                    : 0}%
                </p>
                <p className="text-xs text-muted-foreground">Win Rate</p>
              </div>
            </div>
          )}
        </div>

        {/* Avatar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-6 p-6 rounded-xl bg-card border border-border"
        >
          <div className="relative flex-shrink-0">
            <div className="w-20 h-20 rounded-full bg-primary/10 overflow-hidden flex items-center justify-center">
              {photoURL ? (
                <img
                  src={photoURL}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 object-cover"
                  alt={displayName}
                />
              ) : (
                <span className="text-primary font-display font-bold text-2xl">{initial}</span>
              )}
            </div>
            <button
              type="button"
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>
          <div>
            <h2 className="font-display font-semibold text-foreground">{displayName}</h2>
            <p className="text-sm text-muted-foreground">{currentUser?.email}</p>
            {userProfile?.location && (
              <p className="text-xs text-muted-foreground mt-0.5">{userProfile.location}</p>
            )}
            {profileComplete && (
              <p className="flex items-center gap-1 text-xs text-primary mt-1">
                <CheckCircle2 className="w-3 h-3" /> Profile complete
              </p>
            )}
          </div>
        </motion.div>

        {/* Personal Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-6 rounded-xl bg-card border border-border space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-foreground">Personal Information</h2>
            <span className="text-xs text-muted-foreground">
              <span className="text-destructive">*</span> required
            </span>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <InputField
              label="First Name" name="firstName" placeholder="John"
              value={form.firstName} onChange={update}
              error={errors.firstName} required
            />
            <InputField
              label="Last Name" name="lastName" placeholder="Doe"
              value={form.lastName} onChange={update}
              error={errors.lastName} required
            />
            <InputField
              label="Age" name="age" type="number" placeholder="25"
              value={form.age} onChange={update}
              error={errors.age} required
            />
          </div>

          {/* Location — Country / State / City */}
          <div>
            <h3 className="text-sm font-medium text-foreground mb-3">
              Location
              <span className="text-xs text-muted-foreground font-normal ml-2">
                Used to filter leaderboard by region
              </span>
            </h3>
            <div className="grid md:grid-cols-3 gap-4">
              <SelectField
                label="Country" name="country"
                value={form.country}
                options={allCountries}
                onChange={update}
                error={errors.country}
                required
                placeholder="Select country..."
              />
              <SelectField
                label="State / Province" name="state"
                value={form.state}
                options={statesForCountry}
                onChange={update}
                disabled={!form.country || statesForCountry.length === 0}
                placeholder={
                  !form.country
                    ? "Select country first"
                    : statesForCountry.length === 0
                    ? "No states available"
                    : "Select state..."
                }
              />
              <SelectField
                label="City" name="city"
                value={form.city}
                options={citiesForState}
                onChange={update}
                disabled={!form.state || citiesForState.length === 0}
                placeholder={
                  !form.state
                    ? "Select state first"
                    : citiesForState.length === 0
                    ? "No cities available"
                    : "Select city..."
                }
              />
            </div>
          </div>
        </motion.div>

        {/* Tennis Details */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="p-6 rounded-xl bg-card border border-border space-y-4"
        >
          <h2 className="font-display font-semibold text-foreground">Tennis Details</h2>
          <div className="grid md:grid-cols-2 gap-4">
            <InputField
              label="Years Playing" name="yearsPlaying" type="number" placeholder="5"
              value={form.yearsPlaying} onChange={update}
              error={errors.yearsPlaying} required
            />
            <SelectField
              label="Backhand Style" name="backhand" value={form.backhand} onChange={update}
              options={[
                { label: "Two-handed", value: "two-handed" },
                { label: "One-handed", value: "one-handed" },
              ]}
            />
            <SelectField
              label="Play Level" name="level" value={form.level} onChange={update}
              options={[
                { label: "Beginner",     value: "Beginner" },
                { label: "Intermediate", value: "Intermediate" },
                { label: "Advanced",     value: "Advanced" },
                { label: "Professional", value: "Professional" },
              ]}
            />
            <SelectField
              label="Preferred Surface" name="preferredSurface" value={form.preferredSurface} onChange={update}
              options={[
                { label: "Hard",   value: "hard" },
                { label: "Clay",   value: "clay" },
                { label: "Grass",  value: "grass" },
                { label: "Indoor", value: "indoor" },
              ]}
            />
            <SelectField
              label="Dominant Hand" name="dominantHand" value={form.dominantHand} onChange={update}
              options={[
                { label: "Right",        value: "right" },
                { label: "Left",         value: "left" },
                { label: "Ambidextrous", value: "ambidextrous" },
              ]}
            />
            <InputField
              label="Racket Brand/Model" name="racketBrand" placeholder="Wilson Pro Staff"
              value={form.racketBrand} onChange={update}
            />
          </div>
        </motion.div>

        {/* Tags */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="p-6 rounded-xl bg-card border border-border space-y-4"
        >
          <h2 className="font-display font-semibold text-foreground">Play Style Tags</h2>
          <p className="text-sm text-muted-foreground">
            Select tags that describe your playing style. These appear on your player card.
          </p>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_TAGS.map((tag) => {
              const selected = form.tags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                  }`}
                >
                  {selected ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
                  {tag}
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Bio */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="p-6 rounded-xl bg-card border border-border space-y-4"
        >
          <h2 className="font-display font-semibold text-foreground">About You</h2>
          <textarea
            value={form.bio}
            onChange={(e) => update("bio", e.target.value)}
            rows={4}
            placeholder="Tell other players about yourself..."
            className="w-full px-3 py-2.5 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-none"
          />
        </motion.div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-3 rounded-lg bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </div>
    </DashboardLayout>
  );
}
