const SKILL_KEYWORDS = [
  'python', 'javascript', 'typescript', 'java', 'c++', 'c#', 'go', 'rust', 'ruby', 'php',
  'react', 'angular', 'vue', 'next.js', 'node.js', 'express', 'django', 'flask', 'fastapi',
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'ci/cd', 'jenkins',
  'sql', 'postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch', 'dynamodb',
  'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'pandas', 'numpy',
  'data engineering', 'etl', 'spark', 'hadoop', 'kafka', 'airflow',
  'agile', 'scrum', 'git', 'github', 'gitlab', 'rest api', 'graphql',
  'html', 'css', 'tailwind', 'sass', 'figma', 'ui/ux',
  'leadership', 'communication', 'problem solving', 'teamwork',
  'tableau', 'power bi', 'excel', 'statistics',
  'cybersecurity', 'linux', 'bash', 'shell scripting',
];

const SECTION_PATTERNS = {
  skills: /skills|technical skills|core competencies|technologies/i,
  experience: /experience|work history|employment|professional experience/i,
  projects: /projects|portfolio|personal projects/i,
};

function extractKeywords(text) {
  const lower = text.toLowerCase();
  return SKILL_KEYWORDS.filter((kw) => lower.includes(kw));
}

function scoreFromKeywords(matched, totalPool = 25) {
  const ratio = Math.min(matched.length / totalPool, 1);
  return Math.round(ratio * 55);
}

function scoreStructure(text) {
  let score = 0;
  if (SECTION_PATTERNS.skills.test(text)) score += 10;
  if (SECTION_PATTERNS.experience.test(text)) score += 15;
  if (SECTION_PATTERNS.projects.test(text)) score += 10;
  if (text.length > 500) score += 5;
  if (/\b\d{4}\b/.test(text) || /\b(present|current)\b/i.test(text)) score += 5;
  return Math.min(score, 35);
}

function compareWithJobDescription(text, jobDescription) {
  if (!jobDescription?.trim()) return null;
  const jdLower = jobDescription.toLowerCase();
  const jdKeywords = SKILL_KEYWORDS.filter((kw) => jdLower.includes(kw));
  const resumeLower = text.toLowerCase();
  const matched = jdKeywords.filter((kw) => resumeLower.includes(kw));
  const missing = jdKeywords.filter((kw) => !resumeLower.includes(kw));
  const comparisonScore = jdKeywords.length
    ? Math.round((matched.length / jdKeywords.length) * 100)
    : 0;
  return { matched, missing, comparisonScore };
}

function buildSectionFeedback(text, matched, missing) {
  const hasSkills = SECTION_PATTERNS.skills.test(text);
  const hasExp = SECTION_PATTERNS.experience.test(text);
  const hasProjects = SECTION_PATTERNS.projects.test(text);

  return {
    skills: hasSkills
      ? matched.length >= 5
        ? 'Strong skills section with relevant technical keywords.'
        : 'Skills section present but could include more industry-standard keywords.'
      : 'Add a dedicated Skills section with bullet-listed technologies.',
    experience: hasExp
      ? 'Experience section detected. Use quantified achievements (metrics, %).'
      : 'Missing clear Experience section. Add role, company, dates, and impact bullets.',
    projects: hasProjects
      ? 'Projects section found. Highlight tech stack and outcomes per project.'
      : 'Consider adding a Projects section to showcase hands-on work.',
  };
}

function buildSuggestions(matched, missing, text, comparison) {
  const suggestions = [];
  if (missing.length > 0) {
    suggestions.push(`Add or emphasize these skills: ${missing.slice(0, 8).join(', ')}.`);
  }
  if (!SECTION_PATTERNS.skills.test(text)) {
    suggestions.push('Create a clear "Skills" heading with 8–12 relevant keywords.');
  }
  if (!/\d+%|\$\d+|\d+\+/.test(text)) {
    suggestions.push('Include quantified results (e.g., "improved performance by 30%").');
  }
  if (text.length < 400) {
    suggestions.push('Resume text seems short; expand experience and project details.');
  }
  if (comparison && comparison.comparisonScore < 60) {
    suggestions.push('Tailor resume keywords to better match the job description.');
  }
  if (matched.length < 5) {
    suggestions.push('Increase technical keyword density for ATS parsers.');
  }
  suggestions.push('Use standard section headings: Summary, Skills, Experience, Education, Projects.');
  suggestions.push('Export as a text-selectable PDF (avoid image-only scans).');
  return [...new Set(suggestions)].slice(0, 8);
}

export function analyzeResume(text, jobDescription = '') {
  const trimmed = (text || '').trim();
  if (!trimmed) {
    return {
      atsScore: 0,
      matchedKeywords: [],
      missingSkills: SKILL_KEYWORDS.slice(0, 15),
      suggestions: ['Could not extract text from PDF. Try a text-based PDF.'],
      sectionFeedback: {
        skills: 'N/A',
        experience: 'N/A',
        projects: 'N/A',
      },
      comparison: null,
    };
  }

  const matchedKeywords = extractKeywords(trimmed);
  const keywordScore = scoreFromKeywords(matchedKeywords);
  const structureScore = scoreStructure(trimmed);
  let atsScore = Math.min(keywordScore + structureScore, 100);

  const comparison = compareWithJobDescription(trimmed, jobDescription);
  let missingSkills = SKILL_KEYWORDS.filter((kw) => !trimmed.toLowerCase().includes(kw)).slice(0, 20);

  if (comparison) {
    missingSkills = comparison.missing.slice(0, 20);
    atsScore = Math.round(atsScore * 0.6 + comparison.comparisonScore * 0.4);
  }

  const sectionFeedback = buildSectionFeedback(trimmed, matchedKeywords, missingSkills);
  const suggestions = buildSuggestions(matchedKeywords, missingSkills, trimmed, comparison);

  return {
    atsScore,
    matchedKeywords,
    missingSkills: missingSkills.slice(0, 15),
    suggestions,
    sectionFeedback,
    comparison,
  };
}

export { SKILL_KEYWORDS };
