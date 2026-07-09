import { signUp, signIn, signOut, getMyProfile } from './auth.js';
import { renderDashboard } from './dashboard.js';
import { renderBoard } from './board.js';
import { renderScripts } from './scripts.js';
import { renderUsers } from './users.js';

const views = ['auth','gate','dashboard','board','scripts','users'];
function show(view) {
  views.forEach(v => document.getElementById('view-' + v).hidden = (v !== view));
  document.getElementById('topnav').hidden = ['auth','gate'].includes(view);
}
let toastTimer;
export function toast(msg, isError = false) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.toggle('error', isError); el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3500);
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
  let profile;
  try { profile = await getMyProfile(); }
  catch (e) { toast('Could not reach the server. Refresh to try again.', true); return; }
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
      if (v === 'dashboard') renderDashboard(profile);
      if (v === 'board') renderBoard(profile);
      if (v === 'scripts') renderScripts(profile);
      if (v === 'users') renderUsers(profile);
    };
  });

  show('dashboard');
  renderDashboard(profile);
}

boot();
