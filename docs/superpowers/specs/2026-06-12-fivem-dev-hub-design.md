# FiveM Dev Hub — Design Spec

**Date:** 2026-06-12
**Status:** Approved (design phase)

## Purpose

A web app for a FiveM server development team to track work and share script
resources. It provides gated team accounts (admin-approved signup), a Kanban
task board, and a scripts/resources library. The front-end is static and hosted
on **GitHub Pages**; all data and auth live in **Supabase**.

## Goals

- Real user accounts with an **admin approval gate** before anyone sees team data.
- A shared, live task board the whole team sees, with assignable, prioritized tasks.
- A scripts area: a reference library plus an ideas/needed wishlist.
- No server to self-host; free-tier friendly; maintainable without a build step.

## Non-Goals (v1)

- Task comment threads (the description field covers notes).
- Due dates, time estimates, or subtasks on cards (easy to add later).
- Multiple admin tiers (single admin role; any admin can approve/manage).
- Mobile-native app (the site should be usable on mobile browsers, but is not a goal to optimize heavily).

## Architecture

### Front-end
- Static site: plain HTML + CSS + vanilla JavaScript, **no build step**, hosted on GitHub Pages.
- File layout (focused modules, each one job):
  - `index.html` — shell, top nav, view containers.
  - `styles.css` — theme and layout.
  - `js/supabase.js` — initializes the Supabase client from the CDN; exports it.
  - `js/auth.js` — signup, login, logout, session, gate-screen routing.
  - `js/board.js` — board render, drag-and-drop, task CRUD, member filter.
  - `js/scripts.js` — references list + wishlist, promote-to-task.
  - `js/users.js` — admin Users panel (approve/reject/role).
  - `js/util.js` — pure helpers (sorting, filtering, validation, initials/color).
- Supabase JS client loaded via CDN `<script>` (e.g. `@supabase/supabase-js@2`).
- Supabase project URL and anon key are embedded in the front-end (this is expected
  and safe — the anon key is public by design; security is enforced by RLS, below).

### Backend
- **Supabase**: hosted Postgres + Supabase Auth (email/password).
- The page calls Supabase directly from the browser. No custom server.

### Security — Row Level Security (RLS)
The front-end is public, so the database is the real gatekeeper. RLS policies:
- A user may read team data (`tasks`, `script_refs`, `script_ideas`, other
  `profiles`) **only if** their own profile has `status = 'approved'`.
- A user may read and update **their own** `profiles` row, but **cannot** change
  their own `status` or `role`.
- Only users with `role = 'admin'` may update another profile's `status` or `role`.
- Approved users may insert tasks/refs/ideas; an assignee or any admin may update a
  task; the creator or any admin may delete refs/ideas; admins may delete any task.
- These rules are expressed as SQL policies and are the source of truth, not the JS.

## Auth & Approval Flow

1. **Sign up** (email + password). A trigger (or post-signup insert) creates a
   `profiles` row with `status = 'pending'`, `role = 'member'`, a generated
   `color` and `initials` from the display name.
2. **Pending** users see a "waiting for approval" gate screen; RLS blocks all team data.
3. **Admin** opens the **Users** tab: lists pending and approved users with actions —
   Approve, Reject (delete/disable), Make admin / Make member, Remove.
4. **Approved members**: full Board + Scripts access.
5. **Admins**: additionally see the Users tab and can edit/delete/reassign anything.
6. **Rejected** users land back on a gate screen (no team data).

## Data Model (Postgres)

### `profiles`
| column | type | notes |
|---|---|---|
| id | uuid (PK) | references `auth.users.id` |
| display_name | text | |
| role | text | `admin` \| `member`, default `member` |
| status | text | `pending` \| `approved`, default `pending` |
| color | text | hex color for card stripe/avatar |
| initials | text | derived from display_name |
| created_at | timestamptz | default now() |

### `tasks`
| column | type | notes |
|---|---|---|
| id | uuid (PK) | |
| title | text | required |
| description | text | optional |
| status | text | `backlog` \| `todo` \| `in_progress` \| `testing` \| `done` |
| priority | text | `high` \| `med` \| `low` |
| tag | text | optional free/short tag (bug, map, script…) |
| assignee_id | uuid | → `profiles.id`, nullable |
| sort_order | numeric | ordering within a column |
| created_by | uuid | → `profiles.id` |
| created_at | timestamptz | default now() |

### `script_refs`
| column | type | notes |
|---|---|---|
| id | uuid (PK) | |
| name | text | required |
| url | text | optional |
| category | text | optional, used for filtering |
| notes | text | optional |
| created_by | uuid | → `profiles.id` |
| created_at | timestamptz | default now() |

### `script_ideas` (wishlist)
| column | type | notes |
|---|---|---|
| id | uuid (PK) | |
| text | text | required |
| kind | text | `idea` \| `needed` |
| notes | text | optional |
| status | text | `open` \| `promoted`, default `open` |
| created_by | uuid | → `profiles.id` |
| created_at | timestamptz | default now() |

## Features & UI

### Layout
- Top navigation: **Board · Scripts · Users (admin only) · [profile menu: name, logout]**.
- Single-page feel: nav swaps the visible view container; no full reloads.

### Board (chosen design: status-first, color-coded)
- 5 columns: **Backlog → To Do → In Progress → Testing → Done**, each showing a count.
- Cards show: **title, priority badge** (🔴 High / 🟡 Med / 🔵 Low), **tag**, and the
  assignee's **color stripe + name**.
- **Drag-and-drop**: dragging a card to another column updates `status`; reordering
  within a column updates `sort_order`.
- **Member filter strip** above the board: clicking a teammate spotlights (dims others)
  their cards; click again to clear.
- **+ New Task** → form: title, description, priority, tag, assignee, starting column.
- Click a card → detail panel to edit all fields, reassign, or delete.

### Scripts & Resources
- **References** list: searchable and filterable by `category`; each row shows name,
  clickable `url`, notes; approved users can add/edit; creator or admin can delete.
- **Wishlist** list: quick-add a line, choose `idea` or `needed`, optional notes.
  **Promote to task** inserts a `tasks` row into Backlog (carrying the text as title)
  and sets the idea's `status = 'promoted'`.

### Users (admin only)
- Table of all profiles with status/role and action buttons (Approve, Reject,
  Make admin/member, Remove).

## Error Handling
- Every Supabase call checks the returned `error` and surfaces it via a visible
  toast/inline message — **no silent failures**.
- Auth/session errors route the user to the correct gate screen (login / pending / rejected).
- Form validation (required fields, URL shape) happens in `util.js` before the call,
  with clear inline messages.
- A failed drag/move reverts the card to its prior column and shows the error.

## Testing
- **Unit tests** for pure functions in `js/util.js` (sort_order computation, member
  filtering, validation, initials/color derivation) using a small, dependency-free
  test runner runnable in the browser or via Node — no build step required.
- **Manual test checklist** (documented in the repo) for flows that need live Supabase:
  signup → pending gate, admin approve → access granted, reject → gated, create/assign
  task, drag across columns, promote wishlist item to a Backlog task, RLS spot-checks
  (a pending user sees no data; a member cannot self-approve).

## Deployment
- Repo published via **GitHub Pages** (root or `/docs`, decided at implementation).
- Supabase project created manually; SQL for tables + RLS policies kept in
  `supabase/schema.sql` in the repo so it's reproducible.
- A short `README.md` documents: creating the Supabase project, running `schema.sql`,
  pasting URL + anon key into `js/supabase.js`, seeding the first admin, and enabling Pages.

## Open Items / Future
- Optional later: task comments, due dates, estimates, subtasks, activity log,
  email notifications on assignment, multiple admin tiers.
