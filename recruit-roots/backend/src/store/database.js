import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { randomUUID } from 'crypto';
import bcrypt from 'bcryptjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const defaultDb = () => ({
  users: [],
  resumes: [],
  applications: [],
  chatMessages: [],
});

function readDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultDb(), null, 2));
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
}

function writeDb(db) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function withDb(mutator) {
  const db = readDb();
  const result = mutator(db);
  writeDb(db);
  return result;
}

export function initStore() {
  readDb();
  console.log('JSON store ready (no MongoDB needed)');
}

// ——— Users ———
export async function createUser({ name, email, password, role = 'user' }) {
  const hashed = await bcrypt.hash(password, 12);
  const now = new Date().toISOString();
  const user = {
    id: randomUUID(),
    name,
    email: email.toLowerCase().trim(),
    password: hashed,
    role,
    profileScore: 0,
    createdAt: now,
    updatedAt: now,
  };
  withDb((db) => {
    db.users.push(user);
  });
  return sanitizeUser(user);
}

export function findUserByEmail(email) {
  const db = readDb();
  return db.users.find((u) => u.email === email.toLowerCase().trim()) || null;
}

export function findUserById(id) {
  const db = readDb();
  const user = db.users.find((u) => u.id === id);
  return user ? sanitizeUser(user) : null;
}

export function getUserWithPassword(id) {
  const db = readDb();
  return db.users.find((u) => u.id === id) || null;
}

export async function comparePassword(user, candidate) {
  return bcrypt.compare(candidate, user.password);
}

export function updateUser(id, updates) {
  return withDb((db) => {
    const i = db.users.findIndex((u) => u.id === id);
    if (i === -1) return null;
    db.users[i] = { ...db.users[i], ...updates, updatedAt: new Date().toISOString() };
    return sanitizeUser(db.users[i]);
  });
}

export function getAllUsers() {
  return readDb().users.map(sanitizeUser);
}

export function countUsers() {
  return readDb().users.length;
}

function sanitizeUser(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return { ...safe, _id: safe.id };
}

// ——— Resumes ———
export function createResume(data) {
  const now = new Date().toISOString();
  const resume = { id: randomUUID(), ...data, createdAt: now, updatedAt: now };
  withDb((db) => db.resumes.push(resume));
  return { ...resume, _id: resume.id };
}

export function findResumesByUser(userId, limit = 20) {
  return readDb()
    .resumes.filter((r) => r.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, limit)
    .map((r) => ({ ...r, _id: r.id }));
}

export function findResumeById(id, userId) {
  const r = readDb().resumes.find((x) => x.id === id && x.userId === userId);
  return r ? { ...r, _id: r.id } : null;
}

export function findLatestResume(userId) {
  const list = findResumesByUser(userId, 1);
  return list[0] || null;
}

export function countResumes() {
  return readDb().resumes.length;
}

export function avgAtsScore() {
  const resumes = readDb().resumes;
  if (!resumes.length) return 0;
  const sum = resumes.reduce((a, r) => a + (r.atsScore || 0), 0);
  return Math.round(sum / resumes.length);
}

// ——— Applications ———
export function createApplication(data) {
  const now = new Date().toISOString();
  const app = {
    id: randomUUID(),
    status: 'Applied',
    notes: '',
    dateApplied: now,
    reminderSent: false,
    ...data,
    createdAt: now,
    updatedAt: now,
  };
  withDb((db) => db.applications.push(app));
  return { ...app, _id: app.id };
}

export function findApplicationsByUser(userId) {
  return readDb()
    .applications.filter((a) => a.userId === userId)
    .sort((a, b) => new Date(b.dateApplied) - new Date(a.dateApplied))
    .map((a) => ({ ...a, _id: a.id }));
}

export function updateApplication(id, userId, updates) {
  return withDb((db) => {
    const i = db.applications.findIndex((a) => a.id === id && a.userId === userId);
    if (i === -1) return null;
    db.applications[i] = {
      ...db.applications[i],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    return { ...db.applications[i], _id: db.applications[i].id };
  });
}

export function deleteApplication(id, userId) {
  return withDb((db) => {
    const i = db.applications.findIndex((a) => a.id === id && a.userId === userId);
    if (i === -1) return null;
    const [removed] = db.applications.splice(i, 1);
    return { ...removed, _id: removed.id };
  });
}

export function countApplications() {
  return readDb().applications.length;
}

// ——— Chat ———
export function createChatMessage(data) {
  const msg = {
    id: randomUUID(),
    ...data,
    createdAt: new Date().toISOString(),
  };
  withDb((db) => db.chatMessages.push(msg));
  return msg;
}

export function findChatByUser(userId, limit = 50) {
  return readDb()
    .chatMessages.filter((m) => m.userId === userId)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(-limit);
}

export function deleteChatByUser(userId) {
  withDb((db) => {
    db.chatMessages = db.chatMessages.filter((m) => m.userId !== userId);
  });
}
