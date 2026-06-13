import { supabase } from './supabase.js';
import { toast } from './main.js';
import { safeColor } from './util.js';

function esc(s) {
  return (s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
}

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
      <span class="user-dot" style="background:${safeColor(p.color)}"></span>
      <strong>${esc(p.display_name)}</strong>
      <span class="badge">${esc(p.status)}</span>
      <span class="badge">${esc(p.role)}</span>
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
      if (ok) { toast('Updated.'); await renderUsers(me); }
    };
  });
}
