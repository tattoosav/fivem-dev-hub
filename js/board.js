import { supabase } from './supabase.js';
import { toast } from './main.js';
import { nextSortOrder, filterTasksByMember, colorFor, escapeHtml, initialsFrom } from './util.js';

const COLUMNS = [
  ['backlog','Backlog'], ['todo','To Do'], ['in_progress','In Progress'],
  ['testing','Testing'], ['done','Done'],
];
const PRIORITY = { high: ['🔴 High','prio-high'], med: ['🟡 Med','prio-med'], low: ['🔵 Low','prio-low'] };

let state = { me: null, tasks: [], members: [], filterMember: null };
let draggedId = null;   // shared so columns AND member chips can be drop targets

function fmtDue(d) {
  const [y, mo, da] = d.split('-').map(Number);
  return new Date(y, mo - 1, da).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
function isOverdue(t) {
  if (!t.due_date || t.status === 'done') return false;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [y, mo, da] = t.due_date.split('-').map(Number);
  return new Date(y, mo - 1, da) < today;
}

async function fetchAll() {
  const [tasksRes, memRes] = await Promise.all([
    supabase.from('tasks').select('*').order('sort_order'),
    supabase.from('profiles').select('id,display_name,color,initials').eq('status','approved'),
  ]);
  if (tasksRes.error) { toast(tasksRes.error.message, true); return false; }
  if (memRes.error) { toast(memRes.error.message, true); return false; }
  state.tasks = tasksRes.data;
  state.members = memRes.data;
  return true;
}

function memberById(id) { return state.members.find(m => m.id === id); }

function cardHtml(t) {
  const m = memberById(t.assignee_id);
  const [plabel, pclass] = PRIORITY[t.priority] || PRIORITY.med;
  const accent = m ? colorFor(m.id) : '#555';
  const avatar = m
    ? `<span class="avatar" style="background:${accent}" title="${escapeHtml(m.display_name)}">${escapeHtml(initialsFrom(m.display_name))}</span>`
    : `<span class="avatar avatar-none" title="Unassigned">?</span>`;
  const opts = `<option value="">+ Assign…</option>` + state.members.map(mm =>
    `<option value="${mm.id}" ${mm.id === t.assignee_id ? 'selected' : ''}>${escapeHtml(mm.display_name)}</option>`).join('');
  const due = t.due_date
    ? `<span class="due ${isOverdue(t) ? 'overdue' : ''}">📅 ${fmtDue(t.due_date)}</span>` : '';
  return `<div class="card" draggable="true" data-id="${t.id}" style="border-left:4px solid ${m ? accent : 'transparent'}">
    <div class="card-title">${escapeHtml(t.title)}</div>
    ${t.description ? `<div class="card-desc">${escapeHtml(t.description)}</div>` : ''}
    <div class="card-meta">
      <span class="prio ${pclass}">${plabel}</span>
      ${t.tag ? `<span class="tag">${escapeHtml(t.tag)}</span>` : ''}
      ${due}
    </div>
    <div class="card-foot">
      ${avatar}
      <select class="card-assignee" data-id="${t.id}" title="Assign to" style="color:${m ? accent : 'var(--muted)'}">${opts}</select>
    </div>
  </div>`;
}

export async function renderBoard(me) {
  state.me = me;
  const root = document.getElementById('view-board');
  root.innerHTML = `<div class="board-bar">
      <button id="my-tasks" class="filter-btn">★ My tasks</button>
      <div id="member-strip"></div>
      <button id="new-task">+ New Task</button>
    </div><div id="columns" class="columns"></div>`;
  document.getElementById('new-task').onclick = () => openTaskForm(null);
  document.getElementById('my-tasks').onclick = () => {
    state.filterMember = state.filterMember === state.me.id ? null : state.me.id;
    drawColumns(); drawMemberStrip();
  };
  if (!(await fetchAll())) return;
  drawColumns();
  drawMemberStrip();
}

function updateMyTasksBtn() {
  const btn = document.getElementById('my-tasks');
  if (btn) btn.classList.toggle('active', state.filterMember === state.me.id);
}

function drawColumns() {
  const visible = filterTasksByMember(state.tasks, state.filterMember);
  document.getElementById('columns').innerHTML = COLUMNS.map(([key,label]) => {
    const col = visible.filter(t => t.status === key);
    const cards = col.map(cardHtml).join('');
    const count = col.length;
    return `<div class="column" data-status="${key}">
      <div class="col-head">${label} <span>${count}</span></div>
      <div class="col-body">${cards}</div>
    </div>`;
  }).join('');
  wireCards();
  wireDragAndDrop();
  wireAssignSelects();
  updateMyTasksBtn();
}

function wireCards() {
  document.getElementById('columns').querySelectorAll('.card').forEach(c => {
    c.onclick = () => {
      const t = state.tasks.find(x => x.id === c.dataset.id);
      openTaskForm(t);
    };
  });
}

function wireAssignSelects() {
  document.getElementById('columns').querySelectorAll('.card-assignee').forEach(sel => {
    sel.onclick = e => e.stopPropagation();      // don't open the edit modal
    sel.onmousedown = e => e.stopPropagation();  // don't start a card drag
    sel.onchange = () => assignTask(sel.dataset.id, sel.value || null);
  });
}

function wireDragAndDrop() {
  const columns = document.getElementById('columns');
  columns.querySelectorAll('.card').forEach(card => {
    card.addEventListener('dragstart', () => { draggedId = card.dataset.id; });
  });
  columns.querySelectorAll('.col-body').forEach(body => {
    const col = body.parentElement.dataset.status;
    body.addEventListener('dragover', e => { e.preventDefault(); body.classList.add('drag-over'); });
    body.addEventListener('dragleave', () => body.classList.remove('drag-over'));
    body.addEventListener('drop', async e => {
      e.preventDefault(); body.classList.remove('drag-over');
      if (!draggedId) return;
      const task = state.tasks.find(t => t.id === draggedId);
      if (!task || task.status === col) return;
      const prevStatus = task.status;
      const prevSortOrder = task.sort_order;
      task.status = col;                              // optimistic
      task.sort_order = nextSortOrder(state.tasks.filter(t => t.status === col && t.id !== task.id));
      drawColumns();
      const { error } = await supabase.from('tasks')
        .update({ status: col, sort_order: task.sort_order }).eq('id', task.id);
      if (error) { task.status = prevStatus; task.sort_order = prevSortOrder; drawColumns(); toast(error.message, true); }
    });
  });
}

async function assignTask(taskId, memberId) {
  const task = state.tasks.find(t => t.id === taskId);
  if (!task || task.assignee_id === memberId) return;
  const prev = task.assignee_id;
  task.assignee_id = memberId;                    // optimistic
  drawColumns(); drawMemberStrip();
  const { error } = await supabase.from('tasks').update({ assignee_id: memberId }).eq('id', taskId);
  if (error) { task.assignee_id = prev; drawColumns(); drawMemberStrip(); toast(error.message, true); }
}

function drawMemberStrip() {
  const strip = document.getElementById('member-strip');
  strip.innerHTML = state.members.map(m => {
    const c = colorFor(m.id);
    return `<span class="member-chip ${state.filterMember===m.id?'active':''}" data-id="${m.id}"
          style="border-color:${c};color:${c}" title="Click to filter · drag a card here to assign">
      <span class="avatar avatar-sm" style="background:${c}">${escapeHtml(initialsFrom(m.display_name))}</span>
      ${escapeHtml(m.display_name)} · ${state.tasks.filter(t=>t.assignee_id===m.id).length}
    </span>`;
  }).join('');
  strip.querySelectorAll('.member-chip').forEach(chip => {
    chip.onclick = () => {
      state.filterMember = state.filterMember === chip.dataset.id ? null : chip.dataset.id;
      drawMemberStrip(); drawColumns();
    };
    chip.addEventListener('dragover', e => { e.preventDefault(); chip.classList.add('chip-drop'); });
    chip.addEventListener('dragleave', () => chip.classList.remove('chip-drop'));
    chip.addEventListener('drop', e => {
      e.preventDefault(); chip.classList.remove('chip-drop');
      if (draggedId) assignTask(draggedId, chip.dataset.id);
    });
  });
}

function openTaskForm(task) {
  if (document.querySelector('#view-board .modal')) return; // one modal at a time
  const editing = !!task;
  const t = task || { title:'', description:'', priority:'med', tag:'', assignee_id:'', status:'backlog', due_date:'' };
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
    <label class="f-label">Due date<input id="f-due" type="date" value="${t.due_date || ''}" /></label>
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
  modal.querySelector('#f-save').onclick = async (e) => {
    const payload = {
      title: modal.querySelector('#f-title').value.trim(),
      description: modal.querySelector('#f-desc').value.trim() || null,
      priority: modal.querySelector('#f-prio').value,
      tag: modal.querySelector('#f-tag').value.trim() || null,
      assignee_id: modal.querySelector('#f-assignee').value || null,
      status: modal.querySelector('#f-status').value,
      due_date: modal.querySelector('#f-due').value || null,
    };
    if (!payload.title) return toast('Title is required', true);
    e.currentTarget.disabled = true;
    let error;
    if (editing) {
      ({ error } = await supabase.from('tasks').update(payload).eq('id', task.id));
    } else {
      payload.created_by = state.me.id;
      payload.sort_order = nextSortOrder(state.tasks.filter(x => x.status === payload.status));
      ({ error } = await supabase.from('tasks').insert(payload));
    }
    if (error) { e.currentTarget.disabled = false; return toast(error.message, true); }
    close(); await fetchAll(); drawColumns();
  };
  if (editing) modal.querySelector('#f-delete').onclick = async (e) => {
    e.currentTarget.disabled = true;
    const { error } = await supabase.from('tasks').delete().eq('id', task.id);
    if (error) { e.currentTarget.disabled = false; return toast(error.message, true); }
    close(); await fetchAll(); drawColumns();
  };
}
