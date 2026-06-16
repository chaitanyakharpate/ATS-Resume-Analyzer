import { findLatestResume, findApplicationsByUser } from '../store/database.js';

export function computeProfileScore(userId) {
  const latestResume = findLatestResume(userId);
  const apps = findApplicationsByUser(userId);

  let score = 20;
  if (latestResume?.atsScore) score += Math.round(latestResume.atsScore * 0.4);
  if (apps.length >= 3) score += 15;
  if (apps.length >= 10) score += 10;
  const offers = apps.filter((a) => a.status === 'Offer').length;
  const interviews = apps.filter((a) => a.status === 'Interview').length;
  if (interviews > 0) score += Math.min(interviews * 5, 15);
  if (offers > 0) score += 10;
  return Math.min(score, 100);
}
