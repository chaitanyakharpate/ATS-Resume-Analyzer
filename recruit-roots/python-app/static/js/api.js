const API = '/api';

function getToken() {
  return localStorage.getItem('token');
}

function setToken(t) {
  localStorage.setItem('token', t);
}

function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(API + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

const AuthAPI = {
  register: (body) => api('/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  login: (body) => api('/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  me: () => api('/auth/me'),
};

const ResumeAPI = {
  analyze: (formData) => fetch(API + '/resumes/analyze', {
    method: 'POST',
    headers: { Authorization: `Bearer ${getToken()}` },
    body: formData,
  }).then(async (r) => {
    const d = await r.json();
    if (!r.ok) throw new Error(d.message);
    return d;
  }),
  improved: (id) => window.open(`${API}/resumes/${id}/improved?token=${getToken()}`, '_blank'),
};

const AppAPI = {
  list: () => api('/applications'),
  analytics: () => api('/applications/analytics'),
  create: (body) => api('/applications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  update: (id, body) => api(`/applications/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  delete: (id) => api(`/applications/${id}`, { method: 'DELETE' }),
};

const ChatAPI = {
  history: () => api('/chat/history'),
  send: (message) => api('/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message }) }),
  clear: () => api('/chat/history', { method: 'DELETE' }),
};

const AdminAPI = {
  stats: () => api('/admin/stats'),
  users: () => api('/admin/users'),
};

function requireAuth() {
  if (!getToken()) {
    window.location.href = '/login';
    return false;
  }
  return true;
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null');
  } catch {
    return null;
  }
}

function setUser(u) {
  localStorage.setItem('user', JSON.stringify(u));
}

function logout() {
  clearAuth();
  window.location.href = '/';
}

function showPage(id) {
  document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
  const page = document.getElementById('page-' + id);
  const nav = document.querySelector(`[data-page="${id}"]`);
  if (page) page.classList.add('active');
  if (nav) nav.classList.add('active');
}

function escapeHtml(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}
