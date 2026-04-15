# CourtSync

A full-stack tennis community platform built with React, TypeScript, and Firebase. CourtSync lets players find opponents, schedule and confirm matches, track training, journal daily wellness metrics, and climb regional and global leaderboards — all from one app.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Pages & Functionality](#pages--functionality)
- [Data Model (Firestore)](#data-model-firestore)
- [Authentication Flow](#authentication-flow)
- [Points & Leaderboard Formula](#points--leaderboard-formula)
- [Predictions Engine](#predictions-engine)
- [Firestore Indexes](#firestore-indexes)
- [Environment Variables](#environment-variables)
- [Getting Started](#getting-started)

---

## Features

| Feature | Description |
|---|---|
| **Auth** | Email/password and Google sign-in via Firebase Auth |
| **Profile Gate** | All protected pages are locked until the user completes their profile |
| **Find Players** | Browse all players with level, location, streak, win rate, and play-style tags |
| **Challenge System** | Send a match challenge with date/time/location; opponent accepts or rejects |
| **Activity Log** | Log matches (platform or external); opponents confirm or dispute results; disputed matches can be corrected and resubmitted |
| **Training Log** | Log training sessions (hitting, serve, gym, cardio, footwork, match-play) |
| **Leaderboard** | Global / National / Local scopes; real-time points based on wins, win rate, and streak |
| **Performance Journal** | Daily 1–10 ratings for sleep, nutrition, physical readiness, and mental focus |
| **Predictions & Insights** | Rule-based pattern engine analyses journal data to surface trends and readiness insights |
| **In-App Chat** | Real-time direct messaging between any two players via Firestore `onSnapshot` |
| **Streak Tracking** | Automatic streak calculation on every match or training session logged |
| **Location Hierarchy** | Country → State/Province → City dropdowns (powered by `country-state-city`) for regional leaderboard filtering |

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS v3 + shadcn/ui (Radix UI primitives) |
| Animation | Framer Motion |
| Backend / DB | Firebase Firestore (NoSQL) |
| Auth | Firebase Authentication |
| State | React Context (`AuthContext`) + TanStack React Query |
| Routing | React Router v6 |
| Forms | Native controlled inputs (no form library needed) |
| Location Data | `country-state-city` npm package |
| Icons | Lucide React |
| Fonts | Space Grotesk (display) + Inter (body) via Google Fonts |

---

## Project Structure

```
src/
├── assets/
│   └── hero-tennis.jpg          # Landing page hero image
│
├── components/
│   ├── ChallengeModal.tsx        # Overlay modal for sending a challenge to a player
│   ├── DashboardLayout.tsx       # Sidebar + mobile nav shared by all protected pages
│   ├── NavLink.tsx               # Reusable nav link helper
│   └── ProtectedRoute.tsx        # Route guard: checks auth + profile completion
│
├── contexts/
│   └── AuthContext.tsx           # Global auth state: currentUser, userProfile, helpers
│
├── hooks/
│   ├── use-mobile.tsx            # Breakpoint hook
│   └── use-toast.ts              # Toast notification hook
│
├── lib/
│   ├── firebase.ts               # Firebase app init, exports auth/db/storage/googleProvider
│   ├── firestore.ts              # All Firestore types + service functions (single source of truth)
│   └── utils.ts                  # cn() Tailwind class merger
│
├── pages/
│   ├── Index.tsx                 # Public landing page
│   ├── Login.tsx                 # Email/password + Google sign-in
│   ├── Signup.tsx                # Account creation
│   ├── ForgotPassword.tsx        # Password reset email
│   ├── Dashboard.tsx             # Home dashboard with stats + recent matches
│   ├── Players.tsx               # Player browser + challenge trigger
│   ├── Challenges.tsx            # Incoming / Sent / Upcoming challenge tabs
│   ├── Matches.tsx               # Activity Log: matches + training tabs
│   ├── Leaderboard.tsx           # Ranked player table with scope filter
│   ├── Metrics.tsx               # Performance Journal (daily check-in + history)
│   ├── Predictions.tsx           # Insights engine output from journal data
│   ├── Chat.tsx                  # Real-time direct messaging
│   ├── Profile.tsx               # Profile editor with location dropdowns
│   └── NotFound.tsx              # 404 page
│
├── index.css                     # Tailwind directives + CSS custom properties + utilities
├── App.tsx                       # Route definitions (public + protected)
└── main.tsx                      # React root mount
```

---

## Pages & Functionality

### `Index.tsx` — Landing Page
Public marketing page. Sections: animated hero with floating orbs, stats counter bar, 8-feature grid, 3-step "How it works", leaderboard preview, journal/insights spotlight, final CTA. Uses Framer Motion `whileInView` for scroll-triggered animations and `useMotionValue` for number counters.

### `Login.tsx` / `Signup.tsx` / `ForgotPassword.tsx`
- Firebase Auth flows: email/password and Google OAuth (`signInWithPopup`)
- `friendlyError()` maps Firebase error codes to readable messages
- On first Google sign-in, a Firestore user document is auto-created
- After signup, user is redirected to `/profile` for setup

### `Dashboard.tsx`
Shows real data from `userProfile`: match count, win rate, current streak, play-style tags, and a recent match list from `getUserMatches()`.

### `Players.tsx`
Lists all platform users (excluding self). Cards display: level badge, location, W/L record, streak flame, and play-style tags. A **Challenge** button opens `ChallengeModal`.

### `ChallengeModal.tsx`
Overlay form collecting: scheduled date (min = today), time, location, optional message. Calls `sendChallenge()` to write to the `challenges` Firestore collection.

### `Challenges.tsx`
Three tabs:
- **Incoming** — challenges sent to the current user; pending ones show Accept/Reject buttons
- **Sent** — challenges the current user sent, with status badges
- **Upcoming** — accepted challenges where `scheduledDate > today`, sorted by date

Live badge in the sidebar nav is driven by `subscribeToPendingChallengeCount` (`onSnapshot`).

### `Matches.tsx` — Activity Log
Two tabs:

**Matches tab:**
- "Awaiting Your Result" section: past accepted challenges without a logged result appear here with an inline `PendingResultForm` (pre-filled opponent/date/location)
- Submitting a result calls `createMatch()` (status: `"pending"`) + `linkChallengeToMatch()`
- Opponent (player2) sees **Confirm / Dispute** buttons on pending matches
- Confirmed matches call `confirmMatch()` which increments wins/losses on both users and updates streaks
- Disputed matches (`status: "rejected"`) show a **Change Result & Resubmit** button to player1 — opens `ResubmitForm` which calls `resubmitMatch()` resetting status to `"pending"`

**Training tab:**
- Log sessions by type (hitting, serve, gym, cardio, footwork, match-play), duration, date, notes
- Each session also triggers `updateStreakAfterMatch()` to keep streaks alive

### `Leaderboard.tsx`
Fetches all users, calculates points client-side, filters by scope:
- **Global** — all players
- **National** — same `country` as current user
- **Local** — same `country` + `state`

Podium (top 3) shown above the full ranked table. "You" row is highlighted.

### `Metrics.tsx` — Performance Journal
**New entry form** with four interactive 1–10 sliders:
- Sleep Quality, Nutrition / Diet, Physical Readiness, Mental Focus
- Plus optional notes, tags, and date picker

**7-day summary bar** at the top shows averages for each metric when data exists.

**Entry list** shows all four ratings as coloured inline bars (green ≥7, amber 4–6, red <4) when expanded.

### `Predictions.tsx`
Loads journal entries via `getUserJournalEntries()`. Runs a pure client-side rule engine (`buildInsights()`) that generates insights when metric thresholds are crossed:

| Condition | Insight Type |
|---|---|
| Sleep avg < 5 | Warning: low sleep detected |
| Sleep avg ≥ 7 | Positive: strong sleep routine |
| Mental avg < 5 | Warning: focus dipping |
| Mental avg ≥ 7 | Positive: sharp focus |
| Diet avg < 5 | Warning: nutrition attention needed |
| Conditioning avg ≥ 8 | Positive: peak physical condition |
| Sleep < 5 AND Mental < 5 | Warning: sleep–focus spiral |
| Days logged ≥ 5 of 7 | Positive: excellent tracking |
| Top 3 tags by frequency | Insight: key focus areas |
| Win rate ≥ 60% | Positive: match record acknowledgement |
| Streak ≥ 4 days | Positive: streak recognition |

Four stat cards show Readiness Score, Sleep avg, Mental Focus avg, and Win Rate — each with a trend arrow vs the previous 7-day window.

### `Chat.tsx`
Real-time messaging using Firestore subcollections (`conversations/{id}/messages`). `subscribeToConversations` and `subscribeToMessages` use `onSnapshot` for live updates. Messages auto-scroll to bottom.

### `Profile.tsx`
Editable fields: first/last name, age, **country/state/city** (cascading dropdowns from `country-state-city`), years playing, backhand, level, preferred surface, dominant hand, racket brand, bio, play-style tags.

Required fields: first name, last name, country, age, years playing. Validation fires on save with inline per-field errors. Saves `country`, `state`, `city`, and a computed `location` string (e.g. `"Mumbai, Maharashtra, India"`).

Google profile photos rendered with `referrerPolicy="no-referrer"`.

### `ProtectedRoute.tsx`
```
if (!currentUser)           → redirect to /login
if (!isProfileComplete())   → redirect to /profile (except when already on /profile)
```

---

## Data Model (Firestore)

### `users/{uid}` — UserProfile
```typescript
{
  uid, displayName, email, photoURL?,
  firstName?, lastName?, age?,
  country?,   // ISO 3166-1 alpha-2, e.g. "IN"
  state?,     // ISO 3166-2 state code, e.g. "MH"
  city?,      // city name
  location?,  // computed: "City, State, Country"
  level: "Beginner" | "Intermediate" | "Advanced" | "Professional",
  yearsPlaying?, backhand, dominantHand, preferredSurface,
  racketBrand?, bio?, tags: string[],
  matchCount, wins, losses, streak,
  lastPlayedDate?,  // ISO "YYYY-MM-DD" for streak calculation
  createdAt, updatedAt
}
```

### `matches/{id}` — Match
```typescript
{
  player1Id, player1Name,   // submitter
  player2Id, player2Name,   // opponent
  score,                    // e.g. "6-4, 7-5"
  status: "pending" | "confirmed" | "rejected",
  winnerId?,
  surface?, notes?, date,
  createdAt, confirmedAt?
}
```

### `challenges/{id}` — Challenge
```typescript
{
  fromId, fromName,
  toId, toName,
  scheduledDate,   // "YYYY-MM-DD"
  scheduledTime,   // "HH:MM"
  location,
  message?,
  status: "pending" | "accepted" | "rejected",
  resultMatchId?,  // set once Activity Log result is submitted
  createdAt, respondedAt?
}
```

### `training_sessions/{id}` — TrainingSession
```typescript
{
  userId,
  type: "hitting" | "gym" | "cardio" | "serve" | "footwork" | "match-play",
  duration,   // minutes
  notes?, date, createdAt
}
```

### `journal_entries/{id}` — JournalEntry
```typescript
{
  userId,
  sleep: number,        // 1–10
  diet: number,         // 1–10
  conditioning: number, // 1–10
  mental: number,       // 1–10
  notes?, tags: string[], date, createdAt
}
```

### `conversations/{id}` — Conversation
```typescript
{
  participants: string[],           // [uid1, uid2]
  participantNames: Record<uid, displayName>,
  lastMessage?, lastMessageAt?, createdAt
}
```

### `conversations/{id}/messages/{id}` — Message
```typescript
{ senderId, senderName, text, timestamp, read }
```

---

## Authentication Flow

```
User visits app
  ├─ Not signed in  → public routes (/, /login, /signup, /forgot-password)
  └─ Signed in
       ├─ Profile incomplete (missing firstName/lastName/country/age/yearsPlaying)
       │    └─ Redirect to /profile with setup banner
       └─ Profile complete → full access to all protected routes
```

`AuthContext` provides:
- `currentUser` — Firebase `User` object
- `userProfile` — Firestore `UserProfile` document (null while loading)
- `loading` — true until `onAuthStateChanged` fires
- `signUp`, `signIn`, `signInWithGoogle`, `logOut`, `resetPassword`, `refreshProfile`

---

## Points & Leaderboard Formula

```
points = (wins × 100) + (win_rate × 500) + (streak × 25)
```

- **Win bonus** — each confirmed win = 100 pts
- **Win-rate bonus** — up to 500 pts; rewards consistency over raw match count
- **Streak bonus** — each active streak day = 25 pts; rewards regular activity

Only matches with `status: "confirmed"` count toward win/loss stats.

---

## Predictions Engine

The engine in `Predictions.tsx` is entirely client-side — no external API calls.

```
journal entries (last 30)
  ↓
filter to rated entries (sleep/diet/conditioning/mental > 0)
  ↓
split: last 7 days  vs  previous 7 days
  ↓
compute averages per metric
  ↓
compare windows → trend direction (up / down / stable)
  ↓
apply threshold rules → generate Insight[]
  ↓
render stat cards + insight cards
```

The more consistently a user logs, the more specific and accurate the insights become.

---

## Firestore Indexes

All required composite indexes are defined in `firestore.indexes.json`. Deploy with:

```bash
firebase deploy --only firestore:indexes
```

| Collection | Fields | Purpose |
|---|---|---|
| `matches` | `player1Id` ↑ + `createdAt` ↓ | getUserMatches (player1 side) |
| `matches` | `player2Id` ↑ + `createdAt` ↓ | getUserMatches (player2 side) |
| `training_sessions` | `userId` ↑ + `createdAt` ↓ | getUserTrainingSessions |
| `journal_entries` | `userId` ↑ + `createdAt` ↓ | getUserJournalEntries |
| `conversations` | `participants` CONTAINS + `lastMessageAt` ↓ | getUserConversations |
| `challenges` | `toId` ↑ + `createdAt` ↓ | getIncomingChallenges |
| `challenges` | `fromId` ↑ + `createdAt` ↓ | getSentChallenges |
| `challenges` | `toId` ↑ + `status` ↑ | getPastAcceptedChallenges + subscribeToPendingChallengeCount |
| `challenges` | `fromId` ↑ + `status` ↑ | getPastAcceptedChallenges (sender side) |

---

## Environment Variables

Create a `.env` file in the project root:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

All values come from your Firebase project's **Project Settings → Your apps → Firebase SDK snippet**.

---

## Getting Started

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Type-check without emitting
npx tsc --noEmit

# Build for production
npm run build

# Deploy Firestore indexes
firebase deploy --only firestore:indexes

# Deploy Firestore security rules (if rules file exists)
firebase deploy --only firestore:rules
```

### First-time Firebase setup checklist

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable **Authentication** → Email/Password + Google providers
3. Enable **Firestore Database** in production mode
4. Copy SDK config values into `.env`
5. Deploy composite indexes: `firebase deploy --only firestore:indexes`
6. *(Optional)* Set Firestore security rules to restrict reads/writes to authenticated users
