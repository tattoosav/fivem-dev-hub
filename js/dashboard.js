import { supabase } from './supabase.js';
import { toast } from './main.js';
import { colorFor, escapeHtml, initialsFrom } from './util.js';

const STAGES = [
  ['backlog', 'Backlog'], ['todo', 'To Do'], ['in_progress', 'In Progress'],
  ['testing', 'Testing'], ['done', 'Done'],
];

function dueDays(t) {
  if (!t.due_date || t.status === 'done') return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [y, mo, da] = t.due_date.split('-').map(Number);
  return Math.round((new Date(y, mo - 1, da) - today) / 86400000);
}
function fmtDue(d) {
  const [y, mo, da] = d.split('-').map(Number);
  return new Date(y, mo - 1, da).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export async function renderDashboard(profile) {
  const root = document.getElementById('view-dashboard');
  root.innerHTML = '<h2 class="dash-h">Dashboard</h2><div id="dash-body" class="muted">Loading…</div>';

  const [tasksRes, memRes, refsRes, ideasRes] = await Promise.all([
    supabase.from('tasks').select('*'),
    supabase.from('profiles').select('id,display_name').eq('status', 'approved'),
    supabase.from('script_refs').select('id'),
    supabase.from('script_ideas').select('id').eq('status', 'open'),
  ]);
  if (tasksRes.error) { toast(tasksRes.error.message, true); return; }

  const tasks = tasksRes.data;
  const members = memRes.data || [];
  const refs = (refsRes.data || []).length;
  const ideas = (ideasRes.data || []).length;

  const byStage = Object.fromEntries(STAGES.map(([k]) => [k, tasks.filter(t => t.status === k).length]));
  const total = tasks.length;
  const open = tasks.filter(t => t.status !== 'done').length;
  const overdue = tasks.filter(t => dueDays(t) !== null && dueDays(t) < 0)
    .sort((a, b) => (a.due_date < b.due_date ? -1 : 1));
  const dueSoon = tasks.filter(t => { const d = dueDays(t); return d !== null && d >= 0 && d <= 7; })
    .sort((a, b) => (a.due_date < b.due_date ? -1 : 1));
  const maxStage = Math.max(1, ...STAGES.map(([k]) => byStage[k]));

  const memStats = members.map(m => ({
    m,
    open: tasks.filter(t => t.assignee_id === m.id && t.status !== 'done').length,
    done: tasks.filter(t => t.assignee_id === m.id && t.status === 'done').length,
  })).sort((a, b) => b.open - a.open);
  const maxMem = Math.max(1, ...memStats.map(s => s.open));

  const tile = (n, label, cls = '') =>
    `<div class="tile ${cls}"><div class="tile-n">${n}</div><div class="tile-l">${label}</div></div>`;

  const stageBars = STAGES.map(([k, label]) => `
    <div class="bar-row">
      <span class="bar-label">${label}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${byStage[k] / maxStage * 100}%;background:var(--accent)"></span></span>
      <span class="bar-val">${byStage[k]}</span>
    </div>`).join('');

  const memBars = memStats.length ? memStats.map(s => {
    const c = colorFor(s.m.id);
    return `<div class="bar-row">
      <span class="bar-label"><span class="avatar avatar-sm" style="background:${c}">${escapeHtml(initialsFrom(s.m.display_name))}</span> ${escapeHtml(s.m.display_name)}</span>
      <span class="bar-track"><span class="bar-fill" style="width:${s.open / maxMem * 100}%;background:${c}"></span></span>
      <span class="bar-val">${s.open}${s.done ? ` <span class="muted">· ${s.done} done</span>` : ''}</span>
    </div>`;
  }).join('') : '<p class="muted">No members yet.</p>';

  const dueList = (arr, isLate) => arr.length ? arr.map(t => {
    const m = members.find(x => x.id === t.assignee_id);
    return `<div class="due-row">
      <span class="due ${isLate ? 'overdue' : ''}">📅 ${fmtDue(t.due_date)}</span>
      <span class="due-title">${escapeHtml(t.title)}</span>
      ${m ? `<span class="avatar avatar-sm" style="background:${colorFor(m.id)}" title="${escapeHtml(m.display_name)}">${escapeHtml(initialsFrom(m.display_name))}</span>` : ''}
    </div>`;
  }).join('') : '<p class="muted">Nothing here — nice.</p>';

  document.getElementById('dash-body').innerHTML = `
    <div class="tiles">
      ${tile(total, 'Total tasks')}
      ${tile(open, 'Open')}
      ${tile(byStage.in_progress, 'In progress')}
      ${tile(byStage.testing, 'Testing')}
      ${tile(overdue.length, 'Overdue', overdue.length ? 'tile-alert' : '')}
      ${tile(byStage.done, 'Done')}
    </div>
    <div class="dash-grid">
      <section class="panel"><h3>Tasks by stage</h3>${stageBars}</section>
      <section class="panel"><h3>Workload by member <span class="muted">(open tasks)</span></h3>${memBars}</section>
    </div>
    <div class="dash-grid">
      <section class="panel"><h3>Overdue${overdue.length ? ` <span class="badge-alert">${overdue.length}</span>` : ''}</h3>${dueList(overdue, true)}</section>
      <section class="panel"><h3>Due within 7 days</h3>${dueList(dueSoon, false)}</section>
    </div>
    <section class="panel">
      <h3>Scripts &amp; resources</h3>
      <span class="muted">${refs} reference${refs === 1 ? '' : 's'} · ${ideas} open wishlist item${ideas === 1 ? '' : 's'}</span>
    </section>`;
}
