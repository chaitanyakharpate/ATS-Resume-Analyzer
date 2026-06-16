if (!requireAuth()) throw new Error('auth');

const SUGGESTIONS = [
  'What skills are needed for Data Engineer?',
  'How to improve my resume?',
  'Interview preparation tips',
  'Career path for software engineer',
];

async function initApp() {
  try {
    const { user } = await AuthAPI.me();
    setUser(user);
    renderUser(user);
    if (user.role === 'admin') document.getElementById('navAdmin').classList.remove('hidden');
    loadDashboard();
    setupResumeUpload();
    setupChatSuggestions();
  } catch {
    logout();
  }
}

function renderUser(user) {
  document.getElementById('userName').textContent = user.name;
  document.getElementById('userEmail').textContent = user.email;
  document.getElementById('profileScore').textContent = user.profileScore ?? 0;
  document.getElementById('dashName').textContent = user.name?.split(' ')[0] || 'User';
}

async function loadDashboard() {
  try {
    const analytics = await AppAPI.analytics();
    document.getElementById('dashStats').innerHTML = `
      <div class="card stat-card"><p style="color:var(--muted);font-size:13px">Applications</p><p class="val">${analytics.total}</p></div>
      <div class="card stat-card"><p style="color:var(--muted);font-size:13px">Success rate</p><p class="val">${analytics.successRate}%</p></div>
      <div class="card stat-card"><p style="color:var(--muted);font-size:13px">Profile score</p><p class="val">${getUser()?.profileScore ?? 0}</p></div>
      <div class="card stat-card"><p style="color:var(--muted);font-size:13px">Stack</p><p class="val" style="font-size:1rem">Python ML</p></div>
    `;
    const statuses = analytics.byStatus || {};
    document.getElementById('statusChart').innerHTML = Object.entries(statuses)
      .map(([k, v]) => `<div style="margin:8px 0"><span style="width:100px;display:inline-block">${k}</span>
        <div class="progress-bar" style="display:inline-block;width:60%;vertical-align:middle">
          <div class="progress-fill" style="width:${analytics.total ? (v / analytics.total) * 100 : 0}%"></div>
        </div> <span style="margin-left:8px">${v}</span></div>`)
      .join('');
  } catch (e) {
    console.error(e);
  }
}

function setupResumeUpload() {
  const zone = document.getElementById('dropZone');
  const input = document.getElementById('pdfInput');
  zone.onclick = () => input.click();
  input.onchange = () => {
    if (input.files[0]) document.getElementById('fileName').textContent = input.files[0].name;
  };
  zone.ondragover = (e) => { e.preventDefault(); zone.classList.add('drag'); };
  zone.ondragleave = () => zone.classList.remove('drag');
  zone.ondrop = (e) => {
    e.preventDefault();
    zone.classList.remove('drag');
    if (e.dataTransfer.files[0]?.type === 'application/pdf') {
      input.files = e.dataTransfer.files;
      document.getElementById('fileName').textContent = e.dataTransfer.files[0].name;
    }
  };
  document.getElementById('analyzeBtn').onclick = analyzeResume;
}

async function analyzeResume() {
  const input = document.getElementById('pdfInput');
  const err = document.getElementById('resumeError');
  err.classList.add('hidden');
  if (!input.files[0]) {
    err.textContent = 'Select a PDF file';
    err.classList.remove('hidden');
    return;
  }
  const fd = new FormData();
  fd.append('resume', input.files[0]);
  fd.append('jobDescription', document.getElementById('jobDesc').value);
  document.getElementById('analyzeBtn').textContent = 'Analyzing with ML...';
  try {
    const r = await ResumeAPI.analyze(fd);
    const user = getUser();
    if (user) { user.profileScore = r.profileScore; setUser(user); renderUser(user); }
    document.getElementById('resumeResult').innerHTML = `
      <h2 style="color:var(--gold);font-size:3rem">${r.atsScore}<span style="font-size:1rem;color:var(--muted)">/100 ATS</span></h2>
      <p style="font-size:12px;color:var(--muted)">ML model score: ${r.mlScore ?? '—'} · ${r.mlSource || 'sklearn'}</p>
      ${r.comparisonScore != null ? `<p>Job match: ${r.comparisonScore}%</p>` : ''}
      <div class="progress-bar mt-2"><div class="progress-fill" style="width:${r.atsScore}%"></div></div>
      <h4 class="mt-3" style="color:var(--gold)">Matched keywords</h4>
      <div>${(r.matchedKeywords || []).map((k) => `<span class="tag tag-green">${escapeHtml(k)}</span>`).join('')}</div>
      <h4 class="mt-2" style="color:#f87171">Missing skills</h4>
      <div>${(r.missingSkills || []).slice(0, 12).map((k) => `<span class="tag tag-red">${escapeHtml(k)}</span>`).join('')}</div>
      <h4 class="mt-3">Section feedback</h4>
      ${['skills', 'experience', 'projects'].map((s) => `<p style="font-size:13px;margin-top:8px"><strong>${s}:</strong> ${escapeHtml(r.sectionFeedback?.[s] || '')}</p>`).join('')}
      <h4 class="mt-3">Suggestions</h4>
      <ul style="font-size:14px;color:var(--muted);padding-left:20px">
        ${(r.suggestions || []).map((s) => `<li>${escapeHtml(s)}</li>`).join('')}
      </ul>
      <button class="btn-outline mt-2" onclick="downloadImproved('${r.id}')">Download suggestions (.txt)</button>
    `;
  } catch (ex) {
    err.textContent = ex.message;
    err.classList.remove('hidden');
  }
  document.getElementById('analyzeBtn').textContent = 'Analyze with ML Model';
}

async function downloadImproved(id) {
  const res = await fetch(`/api/resumes/${id}/improved`, {
    headers: { Authorization: `Bearer ${getToken()}` },
  });
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `improved-resume-${id}.txt`;
  a.click();
}

function toggleJobForm() {
  document.getElementById('jobForm').classList.toggle('hidden');
}

async function loadJobs() {
  const apps = await AppAPI.list();
  const el = document.getElementById('jobsList');
  if (!apps.length) {
    el.innerHTML = '<div class="card"><p style="color:var(--muted)">No applications. Click Add Application.</p></div>';
    return;
  }
  el.innerHTML = apps.map((a) => `
    <div class="card" style="margin-bottom:12px">
      <div class="flex" style="justify-content:space-between;align-items:start">
        <div>
          <h3>${escapeHtml(a.companyName)}</h3>
          <p style="color:var(--muted)">${escapeHtml(a.role)}</p>
          ${a.notes ? `<p style="font-size:12px;margin-top:8px">${escapeHtml(a.notes)}</p>` : ''}
        </div>
        <div class="flex">
          <select class="input" style="width:auto" onchange="updateJobStatus('${a.id}', this.value)">
            ${['Applied', 'Interview', 'Rejected', 'Offer'].map((s) =>
              `<option ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
          <button class="btn-outline" onclick="deleteJob('${a.id}')">Delete</button>
        </div>
      </div>
    </div>
  `).join('');
}

async function saveJob() {
  const company = document.getElementById('jCompany').value.trim();
  const role = document.getElementById('jRole').value.trim();
  if (!company || !role) return alert('Company and role required');
  await AppAPI.create({
    companyName: company,
    role,
    status: document.getElementById('jStatus').value,
    notes: document.getElementById('jNotes').value,
    interviewDate: document.getElementById('jInterview').value || null,
    dateApplied: new Date().toISOString(),
  });
  document.getElementById('jobForm').classList.add('hidden');
  ['jCompany', 'jRole', 'jNotes', 'jInterview'].forEach((id) => { document.getElementById(id).value = ''; });
  loadJobs();
  loadDashboard();
}

async function updateJobStatus(id, status) {
  await AppAPI.update(id, { status });
  loadDashboard();
}

async function deleteJob(id) {
  if (!confirm('Delete?')) return;
  await AppAPI.delete(id);
  loadJobs();
}

function setupChatSuggestions() {
  document.getElementById('chatSuggestions').innerHTML = SUGGESTIONS.map((s) =>
    `<button class="btn-outline" style="font-size:11px;padding:6px 10px" onclick="document.getElementById('chatInput').value='${s.replace(/'/g, "\\'")}';sendChat()">${escapeHtml(s)}</button>`
  ).join('');
}

async function loadChat() {
  const msgs = await ChatAPI.history();
  const box = document.getElementById('chatBox');
  box.innerHTML = msgs.map((m) =>
    `<div class="chat-msg ${m.role === 'user' ? 'chat-user' : 'chat-bot'}">${escapeHtml(m.content).replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</div>`
  ).join('');
  box.scrollTop = box.scrollHeight;
}

async function sendChat() {
  const input = document.getElementById('chatInput');
  const msg = input.value.trim();
  if (!msg) return;
  input.value = '';
  const box = document.getElementById('chatBox');
  box.innerHTML += `<div class="chat-msg chat-user">${escapeHtml(msg)}</div>`;
  try {
    const { reply } = await ChatAPI.send(msg);
    box.innerHTML += `<div class="chat-msg chat-bot">${escapeHtml(reply).replace(/\n/g, '<br>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')}</div>`;
    box.scrollTop = box.scrollHeight;
  } catch (e) {
    box.innerHTML += `<div class="chat-msg chat-bot">Error: ${escapeHtml(e.message)}</div>`;
  }
}

document.getElementById('chatInput')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendChat();
});

async function clearChat() {
  await ChatAPI.clear();
  document.getElementById('chatBox').innerHTML = '';
}

async function loadAdmin() {
  const stats = await AdminAPI.stats();
  document.getElementById('adminStats').innerHTML = `
    <div class="card stat-card"><p>Users</p><p class="val">${stats.users}</p></div>
    <div class="card stat-card"><p>Resumes</p><p class="val">${stats.resumes}</p></div>
    <div class="card stat-card"><p>Applications</p><p class="val">${stats.applications}</p></div>
    <div class="card stat-card"><p>Avg ATS</p><p class="val">${stats.avgAtsScore}</p></div>
  `;
  const users = await AdminAPI.users();
  document.getElementById('adminUsers').innerHTML = users.map((u) =>
    `<tr><td>${escapeHtml(u.name)}</td><td>${escapeHtml(u.email)}</td><td>${u.role}</td><td>${u.profileScore ?? 0}</td></tr>`
  ).join('');
}

initApp();
