import express from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdf = require('pdf-parse');
import { protect } from '../middleware/auth.js';
import { createResume, findResumesByUser, findResumeById, updateUser } from '../store/database.js';
import { analyzeResume } from '../services/atsAnalyzer.js';
import { computeProfileScore } from '../services/profileScore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files allowed'));
  },
});

const router = express.Router();
router.use(protect);

router.get('/', (req, res) => {
  res.json(findResumesByUser(req.user.id));
});

router.post('/analyze', upload.single('resume'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'PDF file required' });
    const buffer = fs.readFileSync(req.file.path);
    const pdfData = await pdf(buffer);
    const extractedText = pdfData.text || '';
    const jobDescription = req.body.jobDescription || '';

    const analysis = analyzeResume(extractedText, jobDescription);

    const resume = createResume({
      userId: req.user.id,
      fileName: req.file.originalname,
      filePath: req.file.path,
      extractedText: extractedText.slice(0, 50000),
      atsScore: analysis.atsScore,
      matchedKeywords: analysis.matchedKeywords,
      missingSkills: analysis.missingSkills,
      suggestions: analysis.suggestions,
      sectionFeedback: analysis.sectionFeedback,
      jobDescription: jobDescription || undefined,
      comparisonScore: analysis.comparison?.comparisonScore,
    });

    const profileScore = computeProfileScore(req.user.id);
    updateUser(req.user.id, { profileScore });

    res.json({
      id: resume.id,
      fileName: resume.fileName,
      atsScore: resume.atsScore,
      matchedKeywords: resume.matchedKeywords,
      missingSkills: resume.missingSkills,
      suggestions: resume.suggestions,
      sectionFeedback: resume.sectionFeedback,
      comparisonScore: resume.comparisonScore,
      profileScore,
    });
  } catch (err) {
    res.status(500).json({ message: err.message || 'Failed to analyze resume' });
  }
});

router.get('/:id/download', (req, res) => {
  const resume = findResumeById(req.params.id, req.user.id);
  if (!resume?.filePath || !fs.existsSync(resume.filePath)) {
    return res.status(404).json({ message: 'File not found' });
  }
  res.download(resume.filePath, resume.fileName);
});

router.get('/:id/improved', (req, res) => {
  const resume = findResumeById(req.params.id, req.user.id);
  if (!resume) return res.status(404).json({ message: 'Not found' });

  const improved = [
    '# Improved Resume Outline (Recruit Roots)',
    '',
    '## Suggested Skills to Add',
    ...(resume.missingSkills || []).slice(0, 10).map((s) => `- ${s}`),
    '',
    '## Recommendations',
    ...(resume.suggestions || []).map((s) => `- ${s}`),
    '',
    '## Section Notes',
    `- Skills: ${resume.sectionFeedback?.skills || ''}`,
    `- Experience: ${resume.sectionFeedback?.experience || ''}`,
    `- Projects: ${resume.sectionFeedback?.projects || ''}`,
    '',
    `ATS Score: ${resume.atsScore}/100`,
  ].join('\n');

  res.setHeader('Content-Type', 'text/plain');
  res.setHeader('Content-Disposition', `attachment; filename="improved-resume-${resume.id}.txt"`);
  res.send(improved);
});

export default router;
