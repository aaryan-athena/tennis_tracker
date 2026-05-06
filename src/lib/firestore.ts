import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  arrayUnion,
  increment,
} from "firebase/firestore";
import { db } from "./firebase";

// ─── Types ────────────────────────────────────────────────────────────────────

export type PlayerLevel = "Beginner" | "Intermediate" | "Advanced" | "Professional";
export type MatchStatus = "pending" | "confirmed" | "rejected";
export type TrainingType = "hitting" | "gym" | "cardio" | "serve" | "footwork" | "match-play" | "custom";

// ─── Detailed Sub-types ───────────────────────────────────────────────────────

export interface SleepDetails {
  quality?: number;      // 1-10
  duration?: number;     // hours
  timing?: string;       // bedtime e.g. "22:30"
}

export interface DietDetails {
  nutrition?: number;        // 1-10
  hydration?: number;        // 1-10
  timeBeforeMatch?: number;  // hours
  mealsBeforeMatch?: number;
  snacksBeforeMatch?: number;
}

export interface WarmUpDetails {
  stretchingDuration?: number;      // minutes
  physicalWarmUpDuration?: number;  // minutes
  recovery?: string;
}

export interface HittingDetails {
  forehand: { topspin?: boolean; slice?: boolean; baseline?: boolean; shortBall?: boolean };
  backhand: { topspin?: boolean; slice?: boolean; baseline?: boolean; shortBall?: boolean };
  serve: {
    flat?: { t?: boolean; wide?: boolean; body?: boolean };
    slice?: { adCourt?: boolean; deuceCourt?: boolean };
    kick?: { t?: boolean; wide?: boolean; body?: boolean };
  };
  volley: {
    forehand?: { dropVolley?: boolean; deepVolley?: boolean };
    backhand?: { dropVolley?: boolean; deepVolley?: boolean };
  };
  movement: {
    lateral?: boolean; crossover?: boolean; forwardSprint?: boolean;
    recovery?: boolean; atNet?: boolean; splitStep?: boolean;
  };
  mental: { happiness?: boolean; anger?: boolean; frustration?: boolean; pressurePoints?: boolean };
}

export interface GymDetails {
  cardioLength?: number;          // minutes
  weightTrainingLength?: number;  // minutes
  upperBody?: { biceps?: boolean; triceps?: boolean; chest?: boolean; shoulders?: boolean };
  lowerBody?: { calves?: boolean; quads?: boolean; glutes?: boolean; hamstrings?: boolean };
  fullBody?: boolean;
  cardioTypes?: { running?: boolean; cycling?: boolean; skiMachine?: boolean; rowing?: boolean };
  difficulty?: number;  // 1-10
}

export interface CustomActivityCategory {
  name: string;
  subCategories: string[];
}

export interface CustomActivityType {
  id?: string;
  userId: string;
  name: string;
  categories: CustomActivityCategory[];
  trackDifficulty: boolean;
  createdAt?: Timestamp;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  firstName?: string;
  lastName?: string;
  age?: number;
  country?: string;   // ISO 3166-1 alpha-2 code, e.g. "IN"
  state?: string;     // ISO 3166-2 state code, e.g. "MH"
  city?: string;      // city name
  location?: string;  // computed display: "City, State, Country name"
  level: PlayerLevel;
  yearsPlaying?: number;
  backhand: "two-handed" | "one-handed";
  dominantHand: "right" | "left" | "ambidextrous";
  preferredSurface: "hard" | "clay" | "grass" | "indoor";
  racketBrand?: string;
  bio?: string;
  tags: string[];
  matchCount: number;
  wins: number;
  losses: number;
  streak: number;
  lastPlayedDate?: string; // ISO date string "YYYY-MM-DD"
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Match {
  id?: string;
  player1Id: string;
  player2Id: string;
  player1Name: string;
  player2Name: string;
  score: string;
  winnerId?: string;
  status: MatchStatus;
  surface?: string;
  notes?: string;
  date: string; // ISO date string
  createdAt?: Timestamp;
  confirmedAt?: Timestamp;
}

export interface TrainingSession {
  id?: string;
  userId: string;
  type: TrainingType;
  duration: number;           // minutes
  notes?: string;
  date: string;               // ISO date string
  hittingDetails?: HittingDetails;
  gymDetails?: GymDetails;
  customTypeId?: string;
  customTypeName?: string;
  difficulty?: number;        // 1-10 (for custom types)
  linkedJournalEntryId?: string;
  createdAt?: Timestamp;
}

export interface JournalEntry {
  id?: string;
  userId: string;
  sleep: number;        // 1-10 summary
  diet: number;         // 1-10 summary
  conditioning: number; // 1-10
  mental: number;       // 1-10
  notes?: string;
  tags: string[];
  date: string;         // ISO date string
  sleepDetails?: SleepDetails;
  dietDetails?: DietDetails;
  warmUpDetails?: WarmUpDetails;
  linkedActivityIds?: string[];
  createdAt?: Timestamp;
}

export interface Message {
  id?: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp?: Timestamp;
  read: boolean;
}

export interface Conversation {
  id?: string;
  participants: string[]; // user UIDs
  participantNames: Record<string, string>; // uid -> displayName
  lastMessage?: string;
  lastMessageAt?: Timestamp;
  createdAt?: Timestamp;
}

// ─── User Profile ─────────────────────────────────────────────────────────────

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}

export async function createUserProfile(uid: string, data: Partial<UserProfile>): Promise<void> {
  await setDoc(doc(db, "users", uid), {
    uid,
    displayName: data.displayName ?? "",
    email: data.email ?? "",
    photoURL: data.photoURL ?? "",
    level: "Intermediate",
    backhand: "two-handed",
    dominantHand: "right",
    preferredSurface: "hard",
    tags: [],
    matchCount: 0,
    wins: 0,
    losses: 0,
    streak: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...data,
  });
}

export async function updateUserProfile(uid: string, data: Partial<UserProfile>): Promise<void> {
  // Use setDoc with merge:true so it works whether the doc exists or not
  // (handles Google sign-in users whose doc may not have been created yet)
  await setDoc(doc(db, "users", uid), { ...data, updatedAt: serverTimestamp() }, { merge: true });
}

/** Returns true only when all required profile fields are filled. */
export function isProfileComplete(profile: UserProfile | null): boolean {
  if (!profile) return false;
  return !!(
    profile.firstName?.trim() &&
    profile.lastName?.trim() &&
    profile.country?.trim() &&
    profile.yearsPlaying != null && profile.yearsPlaying >= 0 &&
    profile.age != null && profile.age > 0
  );
}

export async function getAllPlayers(excludeUid?: string): Promise<UserProfile[]> {
  const q = excludeUid
    ? query(collection(db, "users"), where("uid", "!=", excludeUid))
    : query(collection(db, "users"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => d.data() as UserProfile);
}

// ─── Streak Helpers ──────────────────────────────────────────────────────────

function getTodayISO(): string {
  return new Date().toISOString().split("T")[0];
}

function getYesterdayISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
}

export async function updateStreakAfterMatch(uid: string): Promise<void> {
  const profile = await getUserProfile(uid);
  if (!profile) return;

  const today = getTodayISO();
  const yesterday = getYesterdayISO();
  const last = profile.lastPlayedDate;

  let newStreak = profile.streak ?? 0;
  if (last === today) {
    // Already played today, no streak change
    return;
  } else if (last === yesterday) {
    newStreak += 1;
  } else {
    newStreak = 1;
  }

  await updateDoc(doc(db, "users", uid), {
    streak: newStreak,
    lastPlayedDate: today,
    updatedAt: serverTimestamp(),
  });
}

// ─── Matches ─────────────────────────────────────────────────────────────────

export async function createMatch(match: Omit<Match, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "matches"), {
    ...match,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function confirmMatch(matchId: string, winnerId: string): Promise<void> {
  const matchRef = doc(db, "matches", matchId);
  const snap = await getDoc(matchRef);
  if (!snap.exists()) return;
  const match = snap.data() as Match;

  await updateDoc(matchRef, {
    status: "confirmed",
    winnerId,
    confirmedAt: serverTimestamp(),
  });

  // Update both players' stats
  const loserId = winnerId === match.player1Id ? match.player2Id : match.player1Id;
  await updateDoc(doc(db, "users", winnerId), {
    matchCount: increment(1),
    wins: increment(1),
    updatedAt: serverTimestamp(),
  });
  await updateDoc(doc(db, "users", loserId), {
    matchCount: increment(1),
    losses: increment(1),
    updatedAt: serverTimestamp(),
  });

  // Update streaks
  await updateStreakAfterMatch(winnerId);
  await updateStreakAfterMatch(loserId);
}

export async function rejectMatch(matchId: string): Promise<void> {
  await updateDoc(doc(db, "matches", matchId), {
    status: "rejected",
  });
}

export async function updateMatchNotes(matchId: string, notes: string): Promise<void> {
  await updateDoc(doc(db, "matches", matchId), { notes });
}

export async function deleteMatch(matchId: string): Promise<void> {
  await deleteDoc(doc(db, "matches", matchId));
}

/** Reset a disputed match back to pending with corrected score/winner. */
export async function resubmitMatch(
  matchId: string,
  score: string,
  winnerId: string
): Promise<void> {
  await updateDoc(doc(db, "matches", matchId), {
    score,
    winnerId,
    status: "pending",
  });
}

export async function getUserMatches(uid: string): Promise<Match[]> {
  const q1 = query(
    collection(db, "matches"),
    where("player1Id", "==", uid),
    orderBy("createdAt", "desc"),
    limit(50)
  );
  const q2 = query(
    collection(db, "matches"),
    where("player2Id", "==", uid),
    orderBy("createdAt", "desc"),
    limit(50)
  );

  const [snap1, snap2] = await Promise.all([getDocs(q1), getDocs(q2)]);
  const matches: Match[] = [
    ...snap1.docs.map((d) => ({ id: d.id, ...d.data() } as Match)),
    ...snap2.docs.map((d) => ({ id: d.id, ...d.data() } as Match)),
  ];
  // Sort by date descending
  return matches.sort((a, b) => b.date.localeCompare(a.date));
}

export function subscribeToUserMatches(uid: string, callback: (matches: Match[]) => void) {
  const q = query(
    collection(db, "matches"),
    where("player1Id", "==", uid),
    orderBy("createdAt", "desc"),
    limit(20)
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Match)));
  });
}

// ─── Training Sessions ────────────────────────────────────────────────────────

export async function logTrainingSession(session: Omit<TrainingSession, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "training_sessions"), {
    ...session,
    createdAt: serverTimestamp(),
  });
  await updateStreakAfterMatch(session.userId);

  // Auto-link to journal entry for the same date if one exists
  const journalMatches = await getJournalEntriesForDate(session.userId, session.date);
  if (journalMatches.length > 0) {
    await linkActivityToJournal(ref.id, journalMatches[0].id!);
  }

  return ref.id;
}

export async function getUserTrainingSessions(uid: string): Promise<TrainingSession[]> {
  const q = query(
    collection(db, "training_sessions"),
    where("userId", "==", uid),
    orderBy("createdAt", "desc"),
    limit(50)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as TrainingSession));
}

// ─── Journal / Metrics ────────────────────────────────────────────────────────

export async function logJournalEntry(entry: Omit<JournalEntry, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "journal_entries"), {
    ...entry,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getUserJournalEntries(uid: string): Promise<JournalEntry[]> {
  const q = query(
    collection(db, "journal_entries"),
    where("userId", "==", uid),
    orderBy("createdAt", "desc"),
    limit(100)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as JournalEntry));
}

export async function updateJournalEntry(id: string, data: Partial<JournalEntry>): Promise<void> {
  await updateDoc(doc(db, "journal_entries", id), data);
}

export async function deleteJournalEntry(id: string): Promise<void> {
  await deleteDoc(doc(db, "journal_entries", id));
}

export async function updateTrainingSession(id: string, data: Partial<TrainingSession>): Promise<void> {
  await updateDoc(doc(db, "training_sessions", id), data);
}

export async function deleteTrainingSession(id: string): Promise<void> {
  await deleteDoc(doc(db, "training_sessions", id));
}

export async function getJournalEntriesForDate(userId: string, date: string): Promise<JournalEntry[]> {
  const q = query(
    collection(db, "journal_entries"),
    where("userId", "==", userId),
    where("date", "==", date)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as JournalEntry));
}

export async function linkActivityToJournal(
  activityId: string,
  journalEntryId: string
): Promise<void> {
  await Promise.all([
    updateDoc(doc(db, "training_sessions", activityId), { linkedJournalEntryId: journalEntryId }),
    updateDoc(doc(db, "journal_entries", journalEntryId), { linkedActivityIds: arrayUnion(activityId) }),
  ]);
}

export async function createCustomActivityType(data: Omit<CustomActivityType, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "custom_activity_types"), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getUserCustomActivityTypes(userId: string): Promise<CustomActivityType[]> {
  const q = query(
    collection(db, "custom_activity_types"),
    where("userId", "==", userId),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as CustomActivityType));
}

export async function deleteCustomActivityType(id: string): Promise<void> {
  await deleteDoc(doc(db, "custom_activity_types", id));
}

// ─── Chat / Messaging ─────────────────────────────────────────────────────────

export async function getOrCreateConversation(
  uid1: string,
  name1: string,
  uid2: string,
  name2: string
): Promise<string> {
  // Check if conversation already exists
  const q = query(
    collection(db, "conversations"),
    where("participants", "array-contains", uid1)
  );
  const snap = await getDocs(q);
  const existing = snap.docs.find((d) => {
    const data = d.data() as Conversation;
    return data.participants.includes(uid2);
  });
  if (existing) return existing.id;

  // Create new conversation
  const ref = await addDoc(collection(db, "conversations"), {
    participants: [uid1, uid2],
    participantNames: { [uid1]: name1, [uid2]: name2 },
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getUserConversations(uid: string): Promise<Conversation[]> {
  const q = query(
    collection(db, "conversations"),
    where("participants", "array-contains", uid),
    orderBy("lastMessageAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Conversation));
}

export async function sendMessage(
  conversationId: string,
  senderId: string,
  senderName: string,
  text: string
): Promise<void> {
  const msgRef = collection(db, "conversations", conversationId, "messages");
  await addDoc(msgRef, {
    senderId,
    senderName,
    text,
    timestamp: serverTimestamp(),
    read: false,
  });
  await updateDoc(doc(db, "conversations", conversationId), {
    lastMessage: text,
    lastMessageAt: serverTimestamp(),
  });
}

export function subscribeToMessages(
  conversationId: string,
  callback: (messages: Message[]) => void
) {
  const q = query(
    collection(db, "conversations", conversationId, "messages"),
    orderBy("timestamp", "asc")
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Message)));
  });
}

export function subscribeToConversations(
  uid: string,
  callback: (conversations: Conversation[]) => void
) {
  const q = query(
    collection(db, "conversations"),
    where("participants", "array-contains", uid)
  );
  return onSnapshot(q, (snap) => {
    const convs = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Conversation));
    convs.sort((a, b) => {
      const aTime = a.lastMessageAt?.toMillis() ?? 0;
      const bTime = b.lastMessageAt?.toMillis() ?? 0;
      return bTime - aTime;
    });
    callback(convs);
  });
}

// ─── Challenges ───────────────────────────────────────────────────────────────

export type ChallengeStatus = "pending" | "accepted" | "rejected";

export interface Challenge {
  id?: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  scheduledDate: string; // "YYYY-MM-DD"
  scheduledTime: string; // "HH:MM"
  location: string;
  message?: string;
  status: ChallengeStatus;
  createdAt?: Timestamp;
  respondedAt?: Timestamp;
  resultMatchId?: string; // set once the result is logged
}

export async function sendChallenge(challenge: Omit<Challenge, "id">): Promise<string> {
  const ref = await addDoc(collection(db, "challenges"), {
    ...challenge,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function respondToChallenge(
  challengeId: string,
  status: "accepted" | "rejected"
): Promise<void> {
  await updateDoc(doc(db, "challenges", challengeId), {
    status,
    respondedAt: serverTimestamp(),
  });
}

export async function linkChallengeToMatch(
  challengeId: string,
  matchId: string
): Promise<void> {
  await updateDoc(doc(db, "challenges", challengeId), { resultMatchId: matchId });
}

/** All challenges sent TO this user (for the incoming tab). */
export async function getIncomingChallenges(uid: string): Promise<Challenge[]> {
  const q = query(
    collection(db, "challenges"),
    where("toId", "==", uid),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Challenge));
}

/** All challenges sent BY this user (for the sent tab). */
export async function getSentChallenges(uid: string): Promise<Challenge[]> {
  const q = query(
    collection(db, "challenges"),
    where("fromId", "==", uid),
    orderBy("createdAt", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Challenge));
}

/**
 * Accepted challenges whose scheduled date has already passed and whose
 * result has not been logged yet — shown in Activity Log for result entry.
 */
export async function getPastAcceptedChallenges(uid: string): Promise<Challenge[]> {
  const today = new Date().toISOString().split("T")[0];
  const [s1, s2] = await Promise.all([
    getDocs(query(collection(db, "challenges"), where("fromId", "==", uid), where("status", "==", "accepted"))),
    getDocs(query(collection(db, "challenges"), where("toId",   "==", uid), where("status", "==", "accepted"))),
  ]);
  const all = [
    ...s1.docs.map((d) => ({ id: d.id, ...d.data() } as Challenge)),
    ...s2.docs.map((d) => ({ id: d.id, ...d.data() } as Challenge)),
  ];
  return all.filter((c) => c.scheduledDate <= today && !c.resultMatchId);
}

/** Real-time count of pending incoming challenges — used for nav badge. */
export function subscribeToPendingChallengeCount(
  uid: string,
  callback: (count: number) => void
) {
  const q = query(
    collection(db, "challenges"),
    where("toId", "==", uid),
    where("status", "==", "pending")
  );
  return onSnapshot(q, (snap) => callback(snap.size));
}
