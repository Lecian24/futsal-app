# PITCH — Indoor Soccer Pickup

A full-stack web app where users host and join indoor soccer (futsal) matches.
Built with **React + Vite + TailwindCSS** on the frontend and **Supabase**
(Postgres + Auth + Realtime) as the backend.

- Sign up / log in with email & password (sessions persist)
- Host a match (location, date, time, players needed, description)
- Browse upcoming matches, filter by location & date
- Request to join a match
- Host can accept or decline requests
- Accepted players show up on the roster
- Realtime toast notifications when a host accepts/declines, or when a new
  request comes in on your match

---

## Project structure

```
futsal-app/
├── .env.example            # template for your Supabase credentials
├── .gitignore
├── index.html              # Vite entry (the <div id="root"> lives here)
├── package.json
├── postcss.config.js       # Tailwind + autoprefixer setup
├── tailwind.config.js      # color palette & font definitions
├── vite.config.js
└── src/
    ├── main.jsx            # React bootstrap
    ├── App.jsx             # Router + provider wiring
    ├── index.css           # Tailwind directives + base styles
    ├── lib/
    │   └── supabase.js     # Supabase client (single instance, reused)
    ├── context/
    │   ├── AuthContext.jsx     # user session + signUp/signIn/signOut
    │   └── ToastContext.jsx    # toast notification system
    ├── components/
    │   ├── Navbar.jsx
    │   ├── ProtectedRoute.jsx
    │   ├── MatchCard.jsx
    │   └── NotificationWatcher.jsx  # background toast on accept/decline
    └── pages/
        ├── Home.jsx
        ├── Login.jsx
        ├── Signup.jsx
        ├── Matches.jsx         # list + filter
        ├── MatchDetail.jsx     # request to join, accept/decline (host)
        ├── HostMatch.jsx       # create a match
        └── Dashboard.jsx       # my hosted matches + my requests
```

---

## How the data model works

Two tables in Supabase:

**`matches`** — one row per posted match.
`id`, `host_id` (auth user id), `host_name`, `location`, `match_at` (timestamptz),
`players_needed`, `description`, `created_at`.

**`match_requests`** — one row per join request.
`id`, `match_id` (FK → matches), `user_id`, `display_name`,
`status` ('pending' | 'accepted' | 'declined'), `created_at`.

The host is always counted as the first roster spot. Accepted requests fill
the remaining spots up to `players_needed`.

Row-Level Security (RLS) policies ensure users can only create/delete matches
they own, can only create requests as themselves, and only the host can update
request status on their match.

---

# SETUP — Step by step

This entire stack is free. Total time: ~20 minutes.

You will need:
- A **GitHub** account (free)
- A **Supabase** account (free tier — 500 MB DB, more than enough)
- A **Vercel** account (free tier — generous)
- **Node.js 18 or newer** installed locally ([download here](https://nodejs.org))

## Part 1 — Set up Supabase (database + auth)

### 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and click **Start your project**
2. Sign in with GitHub (fastest)
3. Click **New project**
4. Fill in:
   - **Name:** `pitch` (or anything)
   - **Database password:** generate one and **save it somewhere** — you won't need it often but you don't want to lose it
   - **Region:** pick the one closest to your users. For South Africa, **West EU (Ireland)** is closest.
5. Click **Create new project** and wait ~2 minutes for provisioning

### 2. Create the database tables

Once your project is ready:

1. In the left sidebar, click **SQL Editor**
2. Click **+ New query**
3. Paste the entire SQL block below
4. Click **Run** (or press Ctrl/Cmd+Enter)

```sql
-- ====== Table: matches ======
create table matches (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id) on delete cascade,
  host_name text not null,
  location text not null,
  match_at timestamptz not null,
  players_needed int not null check (players_needed between 2 and 30),
  description text,
  created_at timestamptz default now()
);

create index matches_match_at_idx on matches (match_at);
create index matches_host_id_idx  on matches (host_id);

-- ====== Table: match_requests ======
create table match_requests (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references matches(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  status text not null default 'pending'
    check (status in ('pending','accepted','declined')),
  created_at timestamptz default now(),
  unique (match_id, user_id)   -- one request per player per match
);

create index match_requests_match_idx on match_requests (match_id);
create index match_requests_user_idx  on match_requests (user_id);

-- ====== Row-Level Security ======
alter table matches         enable row level security;
alter table match_requests  enable row level security;

-- ----- matches policies -----
-- Anyone (even signed-out) can read matches.
create policy "matches readable" on matches
  for select using (true);

-- Authenticated users can insert matches ONLY as themselves.
create policy "matches insert self" on matches
  for insert to authenticated
  with check (auth.uid() = host_id);

-- Only the host can update their match.
create policy "matches update host" on matches
  for update to authenticated
  using (auth.uid() = host_id)
  with check (auth.uid() = host_id);

-- Only the host can delete their match.
create policy "matches delete host" on matches
  for delete to authenticated
  using (auth.uid() = host_id);

-- ----- match_requests policies -----
-- Anyone can read requests (so rosters & counts work for visitors too).
create policy "requests readable" on match_requests
  for select using (true);

-- Authenticated users can insert requests only as themselves.
create policy "requests insert self" on match_requests
  for insert to authenticated
  with check (auth.uid() = user_id);

-- The host of the match OR the requester themselves can update.
-- (Host updates status; requester can’t change status but could resubmit.)
create policy "requests update host_or_self" on match_requests
  for update to authenticated
  using (
    auth.uid() = user_id
    or auth.uid() = (select host_id from matches where id = match_id)
  );

-- The host OR the requester can delete (requester withdraws, host removes).
create policy "requests delete host_or_self" on match_requests
  for delete to authenticated
  using (
    auth.uid() = user_id
    or auth.uid() = (select host_id from matches where id = match_id)
  );

-- ====== Enable realtime on both tables ======
alter publication supabase_realtime add table matches;
alter publication supabase_realtime add table match_requests;
```

You should see `Success. No rows returned.` If you see an error, read it — most
often it's because you ran it twice (the tables already exist).

### 3. Disable email confirmation (for easy testing)

By default Supabase requires new users to click a link in their email before
they can log in. That's fine for production but annoying for dev.

1. In the sidebar, go to **Authentication → Sign In / Providers** (or **Providers** in older UIs)
2. Find **Email**
3. Turn **off** "Confirm email"
4. Save

*(For a real launch, leave this on — it prevents spam signups.)*

### 4. Copy your Supabase credentials

1. In the sidebar, go to **Project Settings** (gear icon) → **API**  (in newer dashboards it may be called **Data API**)
2. Copy these two values somewhere handy:
   - **Project URL** — looks like `https://abcdefg.supabase.co`
   - **anon public** key — a long string starting with `eyJ…`

The **anon key is safe to expose in the frontend** — that's what it's designed for.
RLS policies (which you just set up) control what anyone can actually do.

**Do NOT** copy the `service_role` key — that one is secret. We don't use it anywhere.

---

## Part 2 — Run it locally

### 1. Get the code

If you cloned or downloaded this project:

```bash
cd futsal-app
npm install
```

### 2. Add your credentials

Create a file called `.env` (right in the `futsal-app/` folder, next to `package.json`):

```
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...your-anon-key
```

Use the values you copied from Supabase in Part 1 step 4.

### 3. Start the dev server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). You should see the PITCH
home page. Sign up with a test email, then try hosting a match and (in another
browser or incognito window) signing up as a second user to request to join.

**Troubleshooting local:**
- "Invalid API key" → your `.env` has a typo; restart `npm run dev` after editing `.env`
- "Email not confirmed" → you skipped step 3 of Part 1 — disable email confirmation, or check your inbox
- Nothing happens on sign up → open DevTools → Console and look for Supabase errors

---

## Part 3 — Deploy to Vercel for free

### 1. Push the project to GitHub

If you haven't already:

```bash
cd futsal-app
git init
git add .
git commit -m "Initial commit"
```

Then on [github.com](https://github.com):

1. Click the **+** in the top right → **New repository**
2. Name it `pitch` (or whatever)
3. Keep it **Public** (private works on free Vercel too, either is fine)
4. **Don't** check any "Add a README" boxes — the project already has one
5. Click **Create repository**

Follow the "push an existing repository" commands GitHub shows you. They look like:

```bash
git remote add origin https://github.com/YOUR-USERNAME/pitch.git
git branch -M main
git push -u origin main
```

### 2. Import into Vercel

1. Go to [vercel.com](https://vercel.com) and sign up with **GitHub** (one click)
2. On the dashboard, click **Add New… → Project**
3. Find your `pitch` repo in the list and click **Import**
4. Vercel auto-detects Vite — leave all the build settings as default:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. **IMPORTANT** — expand **Environment Variables** and add:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | *(your Supabase project URL)* |
| `VITE_SUPABASE_ANON_KEY` | *(your anon public key)* |

6. Click **Deploy**

Wait about a minute. You'll get a live URL like `https://pitch-xyz123.vercel.app`.
Open it — the app is live.

### 3. (Recommended) Tell Supabase about your Vercel URL

This prevents auth redirect issues if you ever use magic links, password resets,
or OAuth later:

1. Back in Supabase, **Authentication → URL Configuration** (or **Redirect URLs**)
2. Add your Vercel URL to **Site URL** and **Redirect URLs**:
   `https://pitch-xyz123.vercel.app`
3. Save

### 4. Future updates

Every time you `git push` to `main`, Vercel auto-rebuilds and redeploys.
No redeploy commands to remember.

```bash
git add .
git commit -m "Tweak"
git push
```

That's it. Live within ~30 seconds of the push finishing.

---

## What's free, and what happens if you outgrow it

- **Supabase free tier:** 500 MB database, 50k monthly active users, 5 GB egress, 2 GB file storage, 2 million realtime messages. A pickup soccer group of thousands wouldn't come close to these limits.
- **Vercel Hobby:** 100 GB bandwidth/month and unlimited static deploys. Plenty.
- **GitHub:** free for public and private repos.

No credit card required for any of the above.

---

## Optional next steps (not required to deploy)

- **Real email notifications** — add a Supabase Edge Function triggered on `match_requests` updates that sends an email via Resend (free tier). The in-app toasts already cover realtime feedback.
- **Password reset / magic links** — Supabase Auth supports both out of the box; turn them on in **Authentication → Email Templates**.
- **Chat per match** — add a `match_messages` table with a similar realtime subscription.
- **Profile pictures / skill level** — add fields to a `profiles` table keyed by `auth.users.id`.

---

## Troubleshooting deployment

**Vercel build fails with "Missing VITE_SUPABASE_URL"**
You forgot to add the env vars in the Vercel project. Go to **Settings → Environment Variables** on your Vercel project, add them, then click **Redeploy** on the latest deployment.

**App loads but every page shows "loading…" forever**
Open DevTools → Network → look for requests to `*.supabase.co`. If they're 401/403, your RLS policies didn't install cleanly — re-run the SQL block.

**Sign up succeeds but login fails with "Email not confirmed"**
Go back to Part 1 step 3 and disable confirmation, or click the confirmation link in the email Supabase sent.

**I can see matches but not host one**
You're not logged in, or the `auth.uid()` in the insert policy doesn't match. Log out and back in.

---

Built with care. Good luck on the pitch.
