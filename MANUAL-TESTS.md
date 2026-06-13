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
