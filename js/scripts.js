import { supabase } from './supabase.js';
import { toast } from './main.js';
import { validateUrl, escapeHtml } from './util.js';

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
    !q || (r.name + (r.category ?? '')).toLowerCase().includes(q));
  document.getElementById('refs-list').innerHTML = rows.map(r => `
    <div class="list-row">
      <div><strong>${escapeHtml(r.name)}</strong>
        ${r.category?`<span class="badge">${escapeHtml(r.category)}</span>`:''}
        ${r.url?`<a href="${escapeHtml(r.url)}" target="_blank" rel="noopener">link</a>`:''}
        ${r.notes?`<div class="muted">${escapeHtml(r.notes)}</div>`:''}</div>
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
  const btn = document.getElementById('r-add');
  btn.disabled = true;
  const { error } = await supabase.from('script_refs').insert({
    name: v('r-name'), url: url||null, category: v('r-cat')||null,
    notes: v('r-notes')||null, created_by: me.id });
  btn.disabled = false;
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
      <div><span class="badge">${escapeHtml(i.kind)}</span> ${escapeHtml(i.text)}</div>
      <span class="list-actions">
        <button data-promote="${i.id}" data-text="${escapeHtml(i.text)}">Promote to task</button>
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
  const btn = document.getElementById('w-add');
  btn.disabled = true;
  const { error } = await supabase.from('script_ideas').insert({ text, kind, created_by: me.id });
  btn.disabled = false;
  if (error) return toast(error.message, true);
  document.getElementById('w-text').value='';
  drawIdeas();
}

async function promote(id, text) {
  const { error } = await supabase.rpc('promote_idea', { p_idea_id: id, p_title: text });
  if (error) return toast(error.message, true);
  toast('Promoted to a Backlog task.');
  drawIdeas();
}
