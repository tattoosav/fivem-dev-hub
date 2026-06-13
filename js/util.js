// js/util.js — PURE functions only. No imports (Node loads this directly).

/** Derive up-to-2-character uppercase initials from a display name. */
export function initialsFrom(name) {
  if (!name || typeof name !== 'string') return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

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

/** Return a CSS-safe hex color, or a neutral fallback for anything else. */
export function safeColor(s) {
  return /^#[0-9a-f]{3,8}$/i.test(s) ? s : '#888888';
}

/** Escape the 4 HTML-significant characters for safe innerHTML interpolation. */
export function escapeHtml(s) {
  return (s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}
