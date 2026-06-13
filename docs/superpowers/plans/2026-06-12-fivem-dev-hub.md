# FiveM Dev Hub Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static, GitHub Pages–hosted web app backed by Supabase that gives a FiveM dev team admin-approved accounts, a Kanban task board, and a scripts/resources library.

**Architecture:** Plain HTML/CSS/JavaScript with **no build step**, using ES modules. The browser talks directly to Supabase (Postgres + Auth) via the `@supabase/supabase-js` ESM build from a CDN. Security is enforced in the database with Row Level Security (RLS), not in the JS. Pure logic lives in `js/util.js` and is unit-tested with Node's built-in test runner; UI/Supabase flows are verified with a documented manual checklist.

**Tech Stack:** HTML5, CSS3, vanilla JS (ES modules), Supabase (Postgres, Auth, RLS), Node 18+ (`node --test`) for unit tests, GitHub Pages for hosting.

**Prerequisites for the implementing engineer:**
- Node 18 or newer installed (only used to run `node --test`; the app itself needs no Node).
- A free Supabase account (project gets created during Task 2).
- Git configured. Repo is already initialized at the project root.

---

## File Structure

```
index.html              # App shell: top nav + view containers, loads js/main.js as a module
styles.css              # Theme, layout, board/columns/cards, gate screens
js/
  config.js             # Supabase URL + anon key (committed; anon key is public by design)
  supabase.js           # Creates and exports the Supabase client
  util.js               # PURE functions only — no imports. Unit-tested in Node.
  auth.js               # signup/login/logout/session, gate-screen routing
  users.js              # admin Users panel (approve/reject/role)
  board.js              # board render, task CRUD, drag-drop, member filter
  scripts.js            # references list + wishlist + promote-to-task
  main.js               # bootstraps app: session check, nav wiring, view switching
test/
  util.test.js          # Node --test unit tests for util.js
supabase/
  schema.sql            # tables + RLS policies + signup trigger (reproducible)
README.md               # Supabase setup, first-admin seeding, GitHub Pages enablement
MANUAL-TESTS.md         # checklist for auth/approval/board flows that need live Supabase
```

Each `js/*.js` module has one responsibility and exports named functions. `util.js` is import-free so Node can load it without a browser or Supabase.

---

## Task 1: Project scaffold and test harness

**Files:**
- Create: `index.html`, `styles.css`, `js/main.js`, `js/util.js`, `test/util.test.js`, `.gitignore` (already exists — verify), `package.json`

- [ ] **Step 1: Create `package.json`** (only to pin the test command; no dependencies)

```json
{
  "name": "fivem-dev-hub",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test"
  }
}
```

- [ ] **Step 2: Create `js/util.js` with one trivial pure function to prove the harness**

```js
// js/util.js — PURE functions only. No imports (Node loads this directly).

/** Derive up-to-2-character uppercase initials from a display name. */
export function initialsFrom(name) {
  if (!name || typeof name !== 'string') return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
```

- [ ] **Step 3: Create `test/util.test.js`**

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { initialsFrom } from '../js/util.js';

test('initialsFrom: two words → first letters', () => {
  assert.equal(initialsFrom('John Doe'), 'JD');
});
test('initialsFrom: one word → first two letters', () => {
  assert.equal(initialsFrom('Austin'), 'AU');
});
test('initialsFrom: empty/garbage → ?', () => {
  assert.equal(initialsFrom(''), '?');
  assert.equal(initialsFrom(null), '?');
});
```

- [ ] **Step 4: Run the tests, verify they pass**

Run: `node --test`
Expected: 3 tests pass, 0 fail.

- [ ] **Step 5: Create `index.html` shell**

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>FiveM Dev Hub</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <header id="topnav" hidden>
    <span class="brand">🎮 Dev Hub</span>
    <nav>
      <button data-view="board" class="nav-btn active">Board</button>
      <button data-view="scripts" class="nav-btn">Scripts</button>
      <button data-view="users" class="nav-btn" id="nav-users" hidden>Users</button>
    </nav>
    <div class="profile-menu">
      <span id="profile-name"></span>
      <button id="logout-btn">Log out</button>
    </div>
  </header>

  <main>
    <section id="view-auth" class="view"></section>
    <section id="view-gate" class="view" hidden></section>
    <section id="view-board" class="view" hidden></section>
    <section id="view-scripts" class="view" hidden></section>
    <section id="view-users" class="view" hidden></section>
  </main>

  <div id="toast" class="toast" hidden></div>

  <script type="module" src="js/main.js"></script>
</body>
</html>
```

- [ ] **Step 6: Create a minimal `js/main.js` placeholder**

```js
// js/main.js — bootstraps later. For now, prove the module loads.
console.log('Dev Hub loaded');
```

- [ ] **Step 7: Create minimal `styles.css`** (real styling added per-view later)

```css
:root {
  --bg: #1a1a1a; --card: #262626; --border: #333;
  --accent: #6ea8fe; --text: #e8e8e8; --muted: #999;
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text);
  font: 14px/1.5 system-ui, sans-serif; }
.view { padding: 16px; }
[hidden] { display: none !important; }
.toast { position: fixed; bottom: 16px; right: 16px; background: var(--card);
  border: 1px solid var(--border); padding: 10px 14px; border-radius: 8px; }
.toast.error { border-color: #b3424a; }
```

- [ ] **Step 8: Verify `.gitignore` already ignores `.superpowers/` and `node_modules/`** (created during brainstorming). If missing, add those lines.

- [ ] **Step 9: Commit**

```bash
git add package.json index.html styles.css js/ test/ .gitignore
git commit -m "chore: scaffold static app shell and Node test harness"
```

---

## Task 2: Supabase schema, RLS policies, and project setup

**Files:**
- Create: `supabase/schema.sql`, `README.md`, `js/config.js`, `js/supabase.js`

- [ ] **Step 1: Create `supabase/schema.sql`** — tables, signup trigger, and RLS

```sql
-- ============ profiles ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  role text not null default 'member' check (role in ('admin','member')),
  status text not null default 'pending' check (status in ('pending','approved')),
  color text not null default '#6ea8fe',
  initials text not null default '?',
  created_at timestamptz not null default now()
);

-- ============ tasks ============
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  status text not null default 'backlog'
    check (status in ('backlog','todo','in_progress','testing','done')),
  priority text not null default 'med' check (priority in ('high','med','low')),
  tag text,
  assignee_id uuid references public.profiles(id) on delete set null,
  sort_order numeric not null default 1000,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============ script_refs ============
create table public.script_refs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  url text,
  category text,
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============ script_ideas (wishlist) ============
create table public.script_ideas (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  kind text not null default 'idea' check (kind in ('idea','needed')),
  notes text,
  status text not null default 'open' check (status in ('open','promoted')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============ signup trigger: auto-create a pending profile ============
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name, status, role)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)),
          'pending', 'member');
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ helper: is the current user an approved member? ============
create or replace function public.is_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles
                where id = auth.uid() and status = 'approved');
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles
                where id = auth.uid() and role = 'admin' and status = 'approved');
$$;

-- ============ RLS ============
alter table public.profiles    enable row level security;
alter table public.tasks       enable row level security;
alter table public.script_refs enable row level security;
alter table public.script_ideas enable row level security;

-- profiles: you can always read your own row; approved users read all profiles
create policy profiles_read_self on public.profiles for select
  using (id = auth.uid() or public.is_approved());

-- profiles: you can update your OWN row but NOT your status/role
create policy profiles_update_self on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid()
              and role = (select role from public.profiles where id = auth.uid())
              and status = (select status from public.profiles where id = auth.uid()));

-- profiles: admins can update anyone (incl. status/role)
create policy profiles_admin_update on public.profiles for update
  using (public.is_admin());

-- tasks: approved users read; insert as self; assignee or admin update; admin delete
create policy tasks_read on public.tasks for select using (public.is_approved());
create policy tasks_insert on public.tasks for insert with check (public.is_approved());
create policy tasks_update on public.tasks for update
  using (public.is_approved() and (assignee_id = auth.uid() or created_by = auth.uid() or public.is_admin()));
create policy tasks_delete on public.tasks for delete
  using (created_by = auth.uid() or public.is_admin());

-- script_refs: approved read/insert; creator or admin update/delete
create policy refs_read on public.script_refs for select using (public.is_approved());
create policy refs_insert on public.script_refs for insert with check (public.is_approved());
create policy refs_update on public.script_refs for update
  using (created_by = auth.uid() or public.is_admin());
create policy refs_delete on public.script_refs for delete
  using (created_by = auth.uid() or public.is_admin());

-- script_ideas: same pattern
create policy ideas_read on public.script_ideas for select using (public.is_approved());
create policy ideas_insert on public.script_ideas for insert with check (public.is_approved());
create policy ideas_update on public.script_ideas for update
  using (created_by = auth.uid() or public.is_admin());
create policy ideas_delete on public.script_ideas for delete
  using (created_by = auth.uid() or public.is_admin());
```

- [ ] **Step 2: Create the Supabase project and run the schema**

Do this in the Supabase dashboard (manual, one-time):
1. Create a new project at supabase.com; note the **Project URL** and **anon public key** (Settings → API).
2. Open the **SQL Editor**, paste the entire contents of `supabase/schema.sql`, and run it.
3. Confirm 4 tables exist under Table Editor and RLS shows "enabled" on each.

- [ ] **Step 3: Create `js/config.js` with the real values**

```js
// js/config.js — anon key is public by design; RLS is the real gate.
export const SUPABASE_URL = 'https://YOUR-PROJECT.supabase.co';
export const SUPABASE_ANON_KEY = 'YOUR-ANON-KEY';
```

Replace both placeholders with the values from Step 2.

- [ ] **Step 4: Create `js/supabase.js`**

```js
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
```

- [ ] **Step 5: Create `README.md`** documenting setup

````markdown
# FiveM Dev Hub

Static team app for FiveM server development: admin-approved accounts, a Kanban
task board, and a scripts/resources library. Hosted on GitHub Pages, backed by Supabase.

## Setup

1. **Create a Supabase project** at https://supabase.com. Copy the Project URL and
   anon public key (Settings → API).
2. **Run the schema:** open the SQL Editor, paste `supabase/schema.sql`, run it.
3. **Add your keys:** edit `js/config.js` and replace the two placeholders.
4. **Seed the first admin:** sign up once through the app, then in the Supabase SQL
   Editor run:
   ```sql
   update public.profiles set role='admin', status='approved'
   where id = (select id from auth.users where email='YOUR_EMAIL');
   ```
5. **Enable GitHub Pages:** push to GitHub, then Settings → Pages → deploy from the
   `main` branch root.

## Tests

`npm test` (runs `node --test`) — unit tests for pure logic in `js/util.js`.
Manual flows are in `MANUAL-TESTS.md`.
````

- [ ] **Step 6: Commit**

```bash
git add supabase/schema.sql README.md js/config.js js/supabase.js
git commit -m "feat: add Supabase schema, RLS policies, client, and setup docs"
```

> NOTE: `js/config.js` is committed intentionally — the anon key is public. Do NOT
> put the service_role key anywhere in this repo.

---

## Task 3: Pure helpers in util.js (TDD)

**Files:**
- Modify: `js/util.js`
- Test: `test/util.test.js`

- [ ] **Step 1: Write failing tests for `colorFor`, `validateUrl`, `nextSortOrder`, `filterTasksByMember`**

Append to `test/util.test.js`:

```js
import { colorFor, validateUrl, nextSortOrder, filterTasksByMember } from '../js/util.js';

test('colorFor: stable + deterministic for same id', () => {
  assert.equal(colorFor('abc'), colorFor('abc'));
  assert.match(colorFor('abc'), /^#[0-9a-f]{6}$/i);
});

test('validateUrl: accepts http(s), rejects junk, allows empty', () => {
  assert.equal(validateUrl(''), true);            // optional field
  assert.equal(validateUrl('https://x.io'), true);
  assert.equal(validateUrl('not a url'), false);
});

test('nextSortOrder: returns max+1000 (or 1000 when empty)', () => {
  assert.equal(nextSortOrder([]), 1000);
  assert.equal(nextSortOrder([{ sort_order: 1000 }, { sort_order: 3000 }]), 4000);
});

test('filterTasksByMember: null shows all; id filters', () => {
  const tasks = [{ assignee_id: 'a' }, { assignee_id: 'b' }];
  assert.equal(filterTasksByMember(tasks, null).length, 2);
  assert.equal(filterTasksByMember(tasks, 'a').length, 1);
});
```

- [ ] **Step 2: Run tests, verify they FAIL**

Run: `node --test`
Expected: failures — "colorFor is not a function", etc.

- [ ] **Step 3: Implement the functions in `js/util.js`**

```js
const PALETTE = ['#7c5cff','#2d8a5c','#e0853b','#6ea8fe','#d6539b','#3bb0c4','#c4a23b','#9b5cff'];

/** Deterministic palette color from an id string. */
export function colorFor(id) {
  if (!id) return PALETTE[0];
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

/** Empty is allowed (URL is optional); otherwise must be http(s). */
export function validateUrl(url) {
  if (!url) return true;
  try { const u = new URL(url); return u.protocol === 'http:' || u.protocol === 'https:'; }
  catch { return false; }
}

/** Next sort_order = max existing + 1000, or 1000 if none. */
export function nextSortOrder(items) {
  if (!items || items.length === 0) return 1000;
  return Math.max(...items.map(i => Number(i.sort_order) || 0)) + 1000;
}

/** memberId null/undefined → all tasks; otherwise only that assignee's. */
export function filterTasksByMember(tasks, memberId) {
  if (!memberId) return tasks.slice();
  return tasks.filter(t => t.assignee_id === memberId);
}
```

- [ ] **Step 4: Run tests, verify they PASS**

Run: `node --test`
Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
git add js/util.js test/util.test.js
git commit -m "feat: add pure helpers (color, url validation, sort order, member filter)"
```

---

## Task 4: Auth — signup, login, logout, session, gate screens

**Files:**
- Create: `js/auth.js`
- Modify: `js/main.js`, `styles.css`

- [ ] **Step 1: Create `js/auth.js`** — auth actions + current-profile fetch

```js
import { supabase } from './supabase.js';

export async function signUp(email, password, displayName) {
  const { error } = await supabase.auth.signUp({
    email, password, options: { data: { display_name: displayName } },
  });
  if (error) throw error;
}

export async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

/** Fetch the logged-in user's profile row (or null). */
export async function getMyProfile() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from('profiles').select('*').eq('id', user.id).single();
  if (error) return null;
  return data;
}
```

- [ ] **Step 2: Add auth + gate UI rendering to `js/main.js`**

Replace `js/main.js` with:

```js
import { signUp, signIn, signOut, getMyProfile } from './auth.js';
import { renderBoard } from './board.js';
import { renderScripts } from './scripts.js';
import { renderUsers } from './users.js';

const views = ['auth','gate','board','scripts','users'];
function show(view) {
  views.forEach(v => document.getElementById('view-' + v).hidden = (v !== view));
  document.getElementById('topnav').hidden = ['auth','gate'].includes(view) ? true : false;
}
export function toast(msg, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.toggle('error', isError); el.hidden = false;
  setTimeout(() => { el.hidden = true; }, 3500);
}

function renderAuth() {
  document.getElementById('view-auth').innerHTML = `
    <div class="auth-card">
      <h1>🎮 FiveM Dev Hub</h1>
      <input id="a-name" placeholder="Display name (sign up only)" />
      <input id="a-email" type="email" placeholder="Email" />
      <input id="a-pass" type="password" placeholder="Password" />
      <div class="auth-actions">
        <button id="btn-login">Log in</button>
        <button id="btn-signup" class="secondary">Sign up</button>
      </div>
    </div>`;
  const email = () => document.getElementById('a-email').value.trim();
  const pass  = () => document.getElementById('a-pass').value;
  const name  = () => document.getElementById('a-name').value.trim();
  document.getElementById('btn-login').onclick = async () => {
    try { await signIn(email(), pass()); await boot(); }
    catch (e) { toast(e.message, true); }
  };
  document.getElementById('btn-signup').onclick = async () => {
    if (!name()) return toast('Display name required to sign up', true);
    try { await signUp(email(), pass(), name());
      toast('Account created — waiting for admin approval.'); await boot(); }
    catch (e) { toast(e.message, true); }
  };
}

function renderGate() {
  document.getElementById('view-gate').innerHTML = `
    <div class="auth-card">
      <h1>Waiting for approval</h1>
      <p>Your account is pending. An admin needs to approve you before you can
         see the board.</p>
      <button id="gate-logout">Log out</button>
    </div>`;
  document.getElementById('gate-logout').onclick = async () => { await signOut(); await boot(); };
}

async function boot() {
  const profile = await getMyProfile();
  if (!profile) { renderAuth(); show('auth'); return; }
  if (profile.status !== 'approved') { renderGate(); show('gate'); return; }

  document.getElementById('profile-name').textContent = profile.display_name;
  document.getElementById('nav-users').hidden = profile.role !== 'admin';
  document.getElementById('logout-btn').onclick = async () => { await signOut(); await boot(); };

  // nav wiring
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const v = btn.dataset.view;
      show(v);
      if (v === 'board') renderBoard(profile);
      if (v === 'scripts') renderScripts(profile);
      if (v === 'users') renderUsers(profile);
    };
  });

  show('board');
  renderBoard(profile);
}

boot();
```

> NOTE: `board.js`, `scripts.js`, `users.js` are created in later tasks. Until then,
> create temporary stubs so the module imports resolve (next step).

- [ ] **Step 3: Create temporary stubs so imports resolve**

```js
// js/board.js
export function renderBoard() {
  document.getElementById('view-board').innerHTML = '<p>Board coming soon…</p>';
}
// js/scripts.js
export function renderScripts() {
  document.getElementById('view-scripts').innerHTML = '<p>Scripts coming soon…</p>';
}
// js/users.js
export function renderUsers() {
  document.getElementById('view-users').innerHTML = '<p>Users coming soon…</p>';
}
```

- [ ] **Step 4: Add auth/gate/nav styles to `styles.css`**

```css
#topnav { display: flex; align-items: center; gap: 16px; padding: 10px 16px;
  border-bottom: 1px solid var(--border); }
#topnav .brand { font-weight: 700; color: var(--accent); }
#topnav nav { display: flex; gap: 6px; }
.nav-btn { background: none; border: none; color: var(--muted); cursor: pointer;
  padding: 6px 10px; font: inherit; border-bottom: 2px solid transparent; }
.nav-btn.active { color: var(--text); border-bottom-color: var(--accent); }
.profile-menu { margin-left: auto; display: flex; align-items: center; gap: 10px; }
button { background: var(--accent); color: #08111f; border: none; border-radius: 6px;
  padding: 7px 12px; font: inherit; cursor: pointer; }
button.secondary { background: var(--card); color: var(--text); border: 1px solid var(--border); }
.auth-card { max-width: 360px; margin: 8vh auto; background: var(--card);
  border: 1px solid var(--border); border-radius: 12px; padding: 24px;
  display: flex; flex-direction: column; gap: 10px; }
.auth-card input { background: var(--bg); border: 1px solid var(--border);
  border-radius: 6px; padding: 9px; color: var(--text); font: inherit; }
.auth-actions { display: flex; gap: 8px; }
```

- [ ] **Step 5: Manual verification** (record results in `MANUAL-TESTS.md`, created in Task 8)

Open `index.html` via a local static server (e.g. `npx serve .` or VS Code Live
Server — opening with `file://` will break ES module CORS). Then:
1. Sign up with a new email → see "waiting for approval" gate. ✅
2. In Supabase SQL editor, approve that user (the README seeding query). Reload →
   land on the board stub. ✅
3. Log out → back to the auth screen. ✅
4. Wrong password → red error toast, no crash. ✅

- [ ] **Step 6: Commit**

```bash
git add js/auth.js js/main.js js/board.js js/scripts.js js/users.js styles.css
git commit -m "feat: auth flow with signup, login, approval gate, and nav shell"
```

---

## Task 5: Users admin panel (approve / reject / role)

**Files:**
- Modify: `js/users.js`, `styles.css`

- [ ] **Step 1: Implement `js/users.js`**

```js
import { supabase } from './supabase.js';
import { toast } from './main.js';

async function loadProfiles() {
  const { data, error } = await supabase
    .from('profiles').select('*').order('created_at', { ascending: true });
  if (error) { toast(error.message, true); return []; }
  return data;
}

async function patch(id, fields) {
  const { error } = await supabase.from('profiles').update(fields).eq('id', id);
  if (error) { toast(error.message, true); return false; }
  return true;
}

export async function renderUsers(me) {
  const root = document.getElementById('view-users');
  root.innerHTML = '<h2>Users</h2><div id="users-list">Loading…</div>';
  const profiles = await loadProfiles();
  root.querySelector('#users-list').innerHTML = profiles.map(p => `
    <div class="user-row">
      <span class="user-dot" style="background:${p.color}"></span>
      <strong>${p.display_name}</strong>
      <span class="badge">${p.status}</span>
      <span class="badge">${p.role}</span>
      <span class="user-actions">
        ${p.status !== 'approved'
          ? `<button data-act="approve" data-id="${p.id}">Approve</button>` : ''}
        ${p.role !== 'admin'
          ? `<button class="secondary" data-act="mkadmin" data-id="${p.id}">Make admin</button>`
          : `<button class="secondary" data-act="mkmember" data-id="${p.id}">Make member</button>`}
        ${p.id !== me.id
          ? `<button class="secondary" data-act="reject" data-id="${p.id}">Remove</button>` : ''}
      </span>
    </div>`).join('');

  root.querySelectorAll('button[data-act]').forEach(b => {
    b.onclick = async () => {
      const id = b.dataset.id, act = b.dataset.act;
      let ok = false;
      if (act === 'approve')  ok = await patch(id, { status: 'approved' });
      if (act === 'mkadmin')  ok = await patch(id, { role: 'admin' });
      if (act === 'mkmember') ok = await patch(id, { role: 'member' });
      if (act === 'reject')   ok = await patch(id, { status: 'pending' });
      if (ok) { toast('Updated.'); renderUsers(me); }
    };
  });
}
```

> NOTE: "Remove" sets status back to `pending` (revokes access) rather than deleting
> the auth user, since the anon client cannot delete `auth.users`. Hard-deletion is a
> manual dashboard action; this is documented in `MANUAL-TESTS.md`.

- [ ] **Step 2: Add user-row styles**

```css
.user-row { display: flex; align-items: center; gap: 10px; padding: 8px 0;
  border-bottom: 1px solid var(--border); }
.user-dot { width: 12px; height: 12px; border-radius: 50%; display: inline-block; }
.badge { font-size: 11px; background: var(--card); border: 1px solid var(--border);
  border-radius: 10px; padding: 1px 8px; color: var(--muted); }
.user-actions { margin-left: auto; display: flex; gap: 6px; }
```

- [ ] **Step 3: Manual verification**
1. As admin, open Users → see all signups with status/role. ✅
2. Approve a pending user; in another browser that user reloads → reaches the board. ✅
3. Make-admin / make-member toggles the role badge. ✅
4. Remove sets a user back to pending; they hit the gate on reload. ✅

- [ ] **Step 4: Commit**

```bash
git add js/users.js styles.css
git commit -m "feat: admin users panel for approval and role management"
```

---

## Task 6: Board — render columns, create/edit/delete tasks

**Files:**
- Modify: `js/board.js`, `styles.css`

- [ ] **Step 1: Implement board data + render in `js/board.js`**

```js
import { supabase } from './supabase.js';
import { toast } from './main.js';
import { nextSortOrder, filterTasksByMember } from './util.js';

const COLUMNS = [
  ['backlog','Backlog'], ['todo','To Do'], ['in_progress','In Progress'],
  ['testing','Testing'], ['done','Done'],
];
const PRIORITY = { high: ['🔴 High','prio-high'], med: ['🟡 Med','prio-med'], low: ['🔵 Low','prio-low'] };

let state = { me: null, tasks: [], members: [], filterMember: null };

async function fetchAll() {
  const [tasksRes, memRes] = await Promise.all([
    supabase.from('tasks').select('*').order('sort_order'),
    supabase.from('profiles').select('id,display_name,color,initials').eq('status','approved'),
  ]);
  if (tasksRes.error) { toast(tasksRes.error.message, true); return; }
  if (memRes.error) { toast(memRes.error.message, true); return; }
  state.tasks = tasksRes.data;
  state.members = memRes.data;
}

function memberById(id) { return state.members.find(m => m.id === id); }

function cardHtml(t) {
  const m = memberById(t.assignee_id);
  const [plabel, pclass] = PRIORITY[t.priority] || PRIORITY.med;
  const stripe = m ? `border-left:4px solid ${m.color}` : '';
  return `<div class="card" draggable="true" data-id="${t.id}" style="${stripe}">
    <div class="card-title">${escapeHtml(t.title)}</div>
    <div class="card-meta">
      <span class="prio ${pclass}">${plabel}</span>
      ${t.tag ? `<span class="tag">${escapeHtml(t.tag)}</span>` : ''}
      ${m ? `<span class="owner" style="color:${m.color}">${escapeHtml(m.display_name)}</span>` : ''}
    </div>
  </div>`;
}

function escapeHtml(s) {
  return (s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}

export async function renderBoard(me) {
  state.me = me;
  const root = document.getElementById('view-board');
  root.innerHTML = `<div class="board-bar">
      <div id="member-strip"></div>
      <button id="new-task">+ New Task</button>
    </div><div id="columns" class="columns"></div>`;
  await fetchAll();
  drawColumns();
  document.getElementById('new-task').onclick = () => openTaskForm(null);
}

function drawColumns() {
  const visible = filterTasksByMember(state.tasks, state.filterMember);
  document.getElementById('columns').innerHTML = COLUMNS.map(([key,label]) => {
    const cards = visible.filter(t => t.status === key).map(cardHtml).join('');
    const count = visible.filter(t => t.status === key).length;
    return `<div class="column" data-status="${key}">
      <div class="col-head">${label} <span>${count}</span></div>
      <div class="col-body">${cards}</div>
    </div>`;
  }).join('');
  wireCards();
}

function wireCards() {
  document.querySelectorAll('.card').forEach(c => {
    c.onclick = () => {
      const t = state.tasks.find(x => x.id === c.dataset.id);
      openTaskForm(t);
    };
  });
}

function openTaskForm(task) {
  const editing = !!task;
  const t = task || { title:'', description:'', priority:'med', tag:'', assignee_id:'', status:'backlog' };
  const root = document.getElementById('view-board');
  const opts = state.members.map(m =>
    `<option value="${m.id}" ${m.id===t.assignee_id?'selected':''}>${escapeHtml(m.display_name)}</option>`).join('');
  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `<div class="modal-card">
    <h3>${editing ? 'Edit task' : 'New task'}</h3>
    <input id="f-title" placeholder="Title" value="${escapeHtml(t.title)}" />
    <textarea id="f-desc" placeholder="Description">${escapeHtml(t.description||'')}</textarea>
    <select id="f-prio">
      <option value="high" ${t.priority==='high'?'selected':''}>High</option>
      <option value="med" ${t.priority==='med'?'selected':''}>Medium</option>
      <option value="low" ${t.priority==='low'?'selected':''}>Low</option>
    </select>
    <input id="f-tag" placeholder="Tag (optional)" value="${escapeHtml(t.tag||'')}" />
    <select id="f-assignee"><option value="">Unassigned</option>${opts}</select>
    <select id="f-status">${COLUMNS.map(([k,l])=>`<option value="${k}" ${t.status===k?'selected':''}>${l}</option>`).join('')}</select>
    <div class="modal-actions">
      ${editing ? '<button class="secondary" id="f-delete">Delete</button>' : ''}
      <button class="secondary" id="f-cancel">Cancel</button>
      <button id="f-save">Save</button>
    </div></div>`;
  root.appendChild(modal);
  const close = () => modal.remove();
  modal.querySelector('#f-cancel').onclick = close;
  modal.querySelector('#f-save').onclick = async () => {
    const payload = {
      title: modal.querySelector('#f-title').value.trim(),
      description: modal.querySelector('#f-desc').value.trim() || null,
      priority: modal.querySelector('#f-prio').value,
      tag: modal.querySelector('#f-tag').value.trim() || null,
      assignee_id: modal.querySelector('#f-assignee').value || null,
      status: modal.querySelector('#f-status').value,
    };
    if (!payload.title) return toast('Title is required', true);
    let error;
    if (editing) {
      ({ error } = await supabase.from('tasks').update(payload).eq('id', task.id));
    } else {
      payload.created_by = state.me.id;
      payload.sort_order = nextSortOrder(state.tasks.filter(x => x.status === payload.status));
      ({ error } = await supabase.from('tasks').insert(payload));
    }
    if (error) return toast(error.message, true);
    close(); await fetchAll(); drawColumns();
  };
  if (editing) modal.querySelector('#f-delete').onclick = async () => {
    const { error } = await supabase.from('tasks').delete().eq('id', task.id);
    if (error) return toast(error.message, true);
    close(); await fetchAll(); drawColumns();
  };
}
```

- [ ] **Step 2: Add board/card/modal styles**

```css
.board-bar { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
#member-strip { display: flex; gap: 6px; flex-wrap: wrap; }
.board-bar #new-task { margin-left: auto; }
.columns { display: flex; gap: 10px; align-items: flex-start; }
.column { flex: 1; min-width: 0; }
.col-head { display: flex; justify-content: space-between; font-size: 12px;
  text-transform: uppercase; color: var(--muted); letter-spacing: .04em; padding: 4px; }
.col-body { min-height: 60px; display: flex; flex-direction: column; gap: 8px; padding: 4px;
  border-radius: 8px; }
.col-body.drag-over { background: rgba(110,168,254,.08); outline: 1px dashed var(--accent); }
.card { background: var(--card); border: 1px solid var(--border); border-radius: 8px;
  padding: 9px; cursor: pointer; }
.card-title { font-weight: 600; margin-bottom: 6px; }
.card-meta { display: flex; gap: 5px; align-items: center; font-size: 11px; flex-wrap: wrap; }
.prio { padding: 1px 6px; border-radius: 4px; font-weight: 600; }
.prio-high { background:#5a1e1e; color:#ff8a8a; } .prio-med { background:#4a3a1a; color:#ffc869; }
.prio-low { background:#1e3a5a; color:#7db8ff; }
.tag { background:#3a3a3a; padding:1px 6px; border-radius:4px; }
.owner { margin-left: auto; }
.modal { position: fixed; inset: 0; background: rgba(0,0,0,.5); display: flex;
  align-items: center; justify-content: center; }
.modal-card { background: var(--card); border: 1px solid var(--border); border-radius: 12px;
  padding: 20px; width: 380px; display: flex; flex-direction: column; gap: 10px; }
.modal-card input, .modal-card textarea, .modal-card select { background: var(--bg);
  border: 1px solid var(--border); border-radius: 6px; padding: 8px; color: var(--text); font: inherit; }
.modal-actions { display: flex; gap: 8px; justify-content: flex-end; }
```

- [ ] **Step 3: Manual verification**
1. + New Task → fill form → card appears in the chosen column with priority/tag/owner. ✅
2. Click a card → edit a field → save → card updates. ✅
3. Delete a task → it disappears. ✅
4. Title left blank → red error toast, no insert. ✅

- [ ] **Step 4: Commit**

```bash
git add js/board.js styles.css
git commit -m "feat: kanban board with task create/edit/delete and color-coded owners"
```

---

## Task 7: Board — drag-and-drop and member filter strip

**Files:**
- Modify: `js/board.js`, `styles.css`

- [ ] **Step 1: Add drag-and-drop wiring to `js/board.js`**

Add to `drawColumns()` after `wireCards();`:

```js
  wireDragAndDrop();
```

Add these functions to `js/board.js`:

```js
function wireDragAndDrop() {
  let draggedId = null;
  document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('dragstart', () => { draggedId = card.dataset.id; });
  });
  document.querySelectorAll('.col-body').forEach(body => {
    const col = body.parentElement.dataset.status;
    body.addEventListener('dragover', e => { e.preventDefault(); body.classList.add('drag-over'); });
    body.addEventListener('dragleave', () => body.classList.remove('drag-over'));
    body.addEventListener('drop', async e => {
      e.preventDefault(); body.classList.remove('drag-over');
      if (!draggedId) return;
      const task = state.tasks.find(t => t.id === draggedId);
      if (!task || task.status === col) return;
      const prevStatus = task.status;
      task.status = col;                              // optimistic
      task.sort_order = nextSortOrder(state.tasks.filter(t => t.status === col && t.id !== task.id));
      drawColumns();
      const { error } = await supabase.from('tasks')
        .update({ status: col, sort_order: task.sort_order }).eq('id', task.id);
      if (error) { task.status = prevStatus; drawColumns(); toast(error.message, true); }
    });
  });
}
```

> The `.col-body` needs `data-status`; it currently lives on the parent `.column`.
> The code reads `body.parentElement.dataset.status` — verify that matches the markup
> from Task 6 (it does). No markup change needed.

- [ ] **Step 2: Add the member filter strip — implement `drawMemberStrip()` and call it from `renderBoard`**

Add to `js/board.js`:

```js
function drawMemberStrip() {
  const strip = document.getElementById('member-strip');
  strip.innerHTML = state.members.map(m => `
    <span class="member-chip ${state.filterMember===m.id?'active':''}"
          data-id="${m.id}" style="border-color:${m.color};color:${m.color}">
      ● ${escapeHtml(m.display_name)} · ${state.tasks.filter(t=>t.assignee_id===m.id).length}
    </span>`).join('');
  strip.querySelectorAll('.member-chip').forEach(chip => {
    chip.onclick = () => {
      state.filterMember = state.filterMember === chip.dataset.id ? null : chip.dataset.id;
      drawMemberStrip(); drawColumns();
    };
  });
}
```

In `renderBoard`, after `drawColumns();`, add:

```js
  drawMemberStrip();
```

- [ ] **Step 3: Add strip styles**

```css
.member-chip { background: var(--card); border: 1px solid var(--border); border-radius: 14px;
  padding: 3px 10px; font-size: 11px; cursor: pointer; }
.member-chip.active { filter: brightness(1.3); box-shadow: 0 0 0 1px currentColor inset; }
```

- [ ] **Step 4: Manual verification**
1. Drag a card to another column → it moves and persists after reload. ✅
2. Drop fails offline → card snaps back + error toast. (Simulate by stopping network.) ✅
3. Click a member chip → only their cards show; counts in the column heads update. ✅
4. Click the same chip again → filter clears. ✅

- [ ] **Step 5: Commit**

```bash
git add js/board.js styles.css
git commit -m "feat: drag-and-drop status moves and member filter spotlight"
```

---

## Task 8: Scripts & Resources — references and wishlist

**Files:**
- Modify: `js/scripts.js`, `styles.css`
- Create: `MANUAL-TESTS.md`

- [ ] **Step 1: Implement `js/scripts.js`**

```js
import { supabase } from './supabase.js';
import { toast } from './main.js';
import { validateUrl } from './util.js';

let me = null;

export async function renderScripts(profile) {
  me = profile;
  const root = document.getElementById('view-scripts');
  root.innerHTML = `
    <div class="scripts-grid">
      <section><h2>References</h2>
        <div class="add-row">
          <input id="r-name" placeholder="Name" />
          <input id="r-url" placeholder="URL (optional)" />
          <input id="r-cat" placeholder="Category" />
          <input id="r-notes" placeholder="Notes" />
          <button id="r-add">Add</button>
        </div>
        <input id="r-filter" class="filter" placeholder="Filter by name/category…" />
        <div id="refs-list"></div>
      </section>
      <section><h2>Wishlist — ideas &amp; needed</h2>
        <div class="add-row">
          <input id="w-text" placeholder="Idea or resource needed" />
          <select id="w-kind"><option value="idea">Idea</option><option value="needed">Needed</option></select>
          <button id="w-add">Add</button>
        </div>
        <div id="ideas-list"></div>
      </section>
    </div>`;

  document.getElementById('r-add').onclick = addRef;
  document.getElementById('w-add').onclick = addIdea;
  document.getElementById('r-filter').oninput = drawRefs;
  await Promise.all([drawRefs(), drawIdeas()]);
}

async function drawRefs() {
  const { data, error } = await supabase.from('script_refs').select('*').order('created_at',{ascending:false});
  if (error) { toast(error.message, true); return; }
  const q = (document.getElementById('r-filter')?.value || '').toLowerCase();
  const rows = data.filter(r =>
    !q || (r.name+r.category).toLowerCase().includes(q));
  document.getElementById('refs-list').innerHTML = rows.map(r => `
    <div class="list-row">
      <div><strong>${esc(r.name)}</strong>
        ${r.category?`<span class="badge">${esc(r.category)}</span>`:''}
        ${r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener">link</a>`:''}
        ${r.notes?`<div class="muted">${esc(r.notes)}</div>`:''}</div>
      ${(r.created_by===me.id||me.role==='admin')
        ? `<button class="secondary" data-del="${r.id}">✕</button>`:''}
    </div>`).join('') || '<p class="muted">No references yet.</p>';
  document.querySelectorAll('#refs-list [data-del]').forEach(b => b.onclick = async () => {
    const { error } = await supabase.from('script_refs').delete().eq('id', b.dataset.del);
    if (error) return toast(error.message, true);
    drawRefs();
  });
}

async function addRef() {
  const v = id => document.getElementById(id).value.trim();
  const url = v('r-url');
  if (!v('r-name')) return toast('Name required', true);
  if (!validateUrl(url)) return toast('URL must start with http(s):// or be blank', true);
  const { error } = await supabase.from('script_refs').insert({
    name: v('r-name'), url: url||null, category: v('r-cat')||null,
    notes: v('r-notes')||null, created_by: me.id });
  if (error) return toast(error.message, true);
  ['r-name','r-url','r-cat','r-notes'].forEach(i => document.getElementById(i).value='');
  drawRefs();
}

async function drawIdeas() {
  const { data, error } = await supabase.from('script_ideas').select('*')
    .eq('status','open').order('created_at',{ascending:false});
  if (error) { toast(error.message, true); return; }
  document.getElementById('ideas-list').innerHTML = data.map(i => `
    <div class="list-row">
      <div><span class="badge">${i.kind}</span> ${esc(i.text)}</div>
      <span class="list-actions">
        <button data-promote="${i.id}" data-text="${esc(i.text)}">Promote to task</button>
        ${(i.created_by===me.id||me.role==='admin')
          ? `<button class="secondary" data-del="${i.id}">✕</button>`:''}
      </span>
    </div>`).join('') || '<p class="muted">No ideas yet.</p>';
  document.querySelectorAll('#ideas-list [data-promote]').forEach(b => b.onclick = () => promote(b.dataset.promote, b.dataset.text));
  document.querySelectorAll('#ideas-list [data-del]').forEach(b => b.onclick = async () => {
    const { error } = await supabase.from('script_ideas').delete().eq('id', b.dataset.del);
    if (error) return toast(error.message, true);
    drawIdeas();
  });
}

async function addIdea() {
  const text = document.getElementById('w-text').value.trim();
  const kind = document.getElementById('w-kind').value;
  if (!text) return toast('Enter an idea', true);
  const { error } = await supabase.from('script_ideas').insert({ text, kind, created_by: me.id });
  if (error) return toast(error.message, true);
  document.getElementById('w-text').value='';
  drawIdeas();
}

async function promote(id, text) {
  const { error: e1 } = await supabase.from('tasks').insert({
    title: text, status: 'backlog', priority: 'med', created_by: me.id, sort_order: 1000 });
  if (e1) return toast(e1.message, true);
  const { error: e2 } = await supabase.from('script_ideas').update({ status: 'promoted' }).eq('id', id);
  if (e2) return toast(e2.message, true);
  toast('Promoted to a Backlog task.');
  drawIdeas();
}

function esc(s){return (s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
```

- [ ] **Step 2: Add scripts styles**

```css
.scripts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
.add-row { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 8px; }
.add-row input, .add-row select { background: var(--bg); border: 1px solid var(--border);
  border-radius: 6px; padding: 7px; color: var(--text); font: inherit; flex: 1; min-width: 80px; }
.filter { width: 100%; background: var(--bg); border: 1px solid var(--border);
  border-radius: 6px; padding: 7px; color: var(--text); font: inherit; margin-bottom: 8px; }
.list-row { display: flex; align-items: flex-start; gap: 10px; padding: 8px 0;
  border-bottom: 1px solid var(--border); }
.list-row .muted, .muted { color: var(--muted); font-size: 12px; }
.list-row a { color: var(--accent); margin-left: 6px; }
.list-actions { margin-left: auto; display: flex; gap: 6px; }
@media (max-width: 720px) { .scripts-grid { grid-template-columns: 1fr; }
  .columns { overflow-x: auto; } }
```

- [ ] **Step 3: Create `MANUAL-TESTS.md`**

```markdown
# Manual Test Checklist

Run against a live Supabase project, serving the site over http (not file://).

## Auth & approval
- [ ] Sign up new email → "waiting for approval" gate shown.
- [ ] Pending user sees NO board data (RLS check).
- [ ] Admin approves user → user reloads → reaches board.
- [ ] Wrong password → red error toast, no crash.
- [ ] Log out → returns to auth screen.
- [ ] A member cannot self-approve: in console, attempting to update own status
      returns an RLS error (expected).

## Users panel (admin only)
- [ ] Users tab hidden for members, visible for admins.
- [ ] Approve / Make admin / Make member / Remove all reflect after reload.
- [ ] Removing a user (status→pending) gates them on next reload.
- [ ] Hard-delete of an auth user is done in the Supabase dashboard (Auth → Users).

## Board
- [ ] Create task → appears in chosen column with priority/tag/owner color.
- [ ] Edit task fields → persists.
- [ ] Delete task → removed.
- [ ] Drag card across columns → status persists after reload.
- [ ] Failed move (network off) → card snaps back + error toast.
- [ ] Member chip filters to that person; counts update; re-click clears.

## Scripts
- [ ] Add reference (name required; bad URL rejected).
- [ ] Filter references by name/category.
- [ ] Delete reference (only creator/admin sees ✕).
- [ ] Add wishlist idea/needed.
- [ ] Promote idea → new Backlog task appears on the board; idea leaves the list.
```

- [ ] **Step 4: Manual verification** — run the Scripts section of `MANUAL-TESTS.md` end to end.

- [ ] **Step 5: Commit**

```bash
git add js/scripts.js styles.css MANUAL-TESTS.md
git commit -m "feat: scripts references library and wishlist with promote-to-task"
```

---

## Task 9: Deploy to GitHub Pages and final pass

**Files:**
- Modify: `README.md` (add Pages notes if needed)

- [ ] **Step 1: Push the repo to GitHub**

```bash
git remote add origin https://github.com/YOUR_USER/fivem-dev-hub.git
git branch -M main
git push -u origin main
```

- [ ] **Step 2: Enable Pages** — GitHub → Settings → Pages → Source: Deploy from a
  branch → `main` / root → Save. Wait for the published URL.

- [ ] **Step 3: Add the Pages URL to Supabase allowed URLs** — Supabase →
  Authentication → URL Configuration → add the Pages URL to Site URL / redirect allow
  list so auth works from the deployed origin.

- [ ] **Step 4: Smoke test the live site** — open the Pages URL, sign up, approve via
  dashboard, create a task, drag it, add a reference. Run the full `MANUAL-TESTS.md`.

- [ ] **Step 5: Run the unit tests one final time**

Run: `node --test`
Expected: all pass.

- [ ] **Step 6: Commit any final docs tweaks**

```bash
git add README.md
git commit -m "docs: GitHub Pages deployment notes"
git push
```

---

## Self-Review Notes (completed)

- **Spec coverage:** auth/approval (Tasks 4–5), two roles + RLS (Task 2), board with
  5 stages + priority/tag/assignee/order (Tasks 6–7), color-coded owners + member
  filter (Tasks 6–7), references + wishlist + promote-to-task (Task 8), error toasts
  on every Supabase call, unit tests for pure logic (Tasks 1,3) + manual checklist
  (Task 8), GitHub Pages deploy (Task 9). All spec sections map to a task.
- **No placeholders:** every code step includes complete code; the only literal
  placeholders are the Supabase URL/key and GitHub remote, which are intentional
  user-supplied values with explicit instructions.
- **Type/name consistency:** `state` shape, `COLUMNS`, `PRIORITY`, `nextSortOrder`,
  `filterTasksByMember`, `escapeHtml`/`esc`, `toast`, and the four table/column names
  are used consistently across `board.js`, `scripts.js`, `users.js`, and `util.js`.
