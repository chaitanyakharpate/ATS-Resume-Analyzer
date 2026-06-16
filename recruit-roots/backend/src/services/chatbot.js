import OpenAI from 'openai';

const ROADMAPS = {
  'data engineer': {
    skills: ['Python', 'SQL', 'Apache Spark', 'Airflow', 'AWS/GCP', 'ETL pipelines', 'Kafka'],
    resources: [
      { title: 'Data Engineering with Python', url: 'https://www.coursera.org' },
      { title: 'AWS Data Analytics', url: 'https://aws.amazon.com/training' },
      { title: 'Apache Airflow Docs', url: 'https://airflow.apache.org/docs' },
    ],
    path: '1) Master SQL & Python → 2) Learn cloud storage (S3, BigQuery) → 3) Build ETL with Airflow → 4) Practice Spark for scale.',
  },
  'software engineer': {
    skills: ['DSA', 'JavaScript/Python', 'Git', 'System design', 'Testing', 'CI/CD'],
    resources: [
      { title: 'freeCodeCamp', url: 'https://www.freecodecamp.org' },
      { title: 'LeetCode', url: 'https://leetcode.com' },
    ],
    path: 'Fundamentals → Projects on GitHub → Internships/Junior roles → System design for senior track.',
  },
  'data scientist': {
    skills: ['Python', 'Statistics', 'ML', 'Pandas', 'Scikit-learn', 'SQL', 'Visualization'],
    resources: [
      { title: 'Kaggle Learn', url: 'https://www.kaggle.com/learn' },
      { title: 'fast.ai', url: 'https://www.fast.ai' },
    ],
    path: 'Stats + Python → Kaggle competitions → Portfolio projects → ML engineering overlap.',
  },
  'product manager': {
    skills: ['Roadmapping', 'User research', 'Analytics', 'Agile', 'Stakeholder communication'],
    resources: [{ title: 'Product School', url: 'https://productschool.com' }],
    path: 'Domain expertise → Side projects or APM programs → Metrics-driven case studies.',
  },
};

function detectRole(message) {
  const lower = message.toLowerCase();
  for (const role of Object.keys(ROADMAPS)) {
    if (lower.includes(role)) return role;
  }
  if (lower.includes('data eng')) return 'data engineer';
  if (lower.includes('developer') || lower.includes('swe')) return 'software engineer';
  return null;
}

function ruleBasedReply(message) {
  const lower = message.toLowerCase();
  const role = detectRole(message);

  if (role && ROADMAPS[role]) {
    const r = ROADMAPS[role];
    return `**Career path: ${role.charAt(0).toUpperCase() + role.slice(1)}**\n\n**Skill roadmap:** ${r.skills.join(' → ')}\n\n**Learning path:** ${r.path}\n\n**Resources:**\n${r.resources.map((x) => `• [${x.title}](${x.url})`).join('\n')}\n\n*Tip: Align your resume keywords with these skills for better ATS scores.*`;
  }

  if (lower.includes('resume') || lower.includes('ats')) {
    return `**Resume improvement guide**\n\n1. Use standard headings (Experience, Skills, Education).\n2. Mirror keywords from the job description.\n3. Quantify impact (%, $, time saved).\n4. Keep PDF text-selectable.\n5. Run your resume through our **Resume Analyzer** for an ATS score.\n\n*Upload your PDF in the Resume Analyzer module for personalized feedback.*`;
  }

  if (lower.includes('interview')) {
    return `**Interview prep**\n\n• Research the company and role\n• Prepare STAR stories (Situation, Task, Action, Result)\n• Practice technical + behavioral rounds\n• Track applications in **Job Tracker** and add interview dates to the calendar\n\nGood luck — you've got this!`;
  }

  if (lower.includes('salary') || lower.includes('negotiat')) {
    return `**Salary & negotiation**\n\nResearch levels on Glassdoor/Levels.fyi, anchor with market data, and negotiate total comp (base, bonus, equity). Always get the offer in writing before accepting.`;
  }

  return `I'm your **Recruit Roots Career Guide**. Ask me about:\n\n• Skills for roles (e.g., "What skills are needed for Data Engineer?")\n• Resume & ATS tips\n• Interview preparation\n• Career roadmaps\n\nTry: *"How do I become a software engineer?"* or *"How to improve my resume?"*`;
}

export async function getChatReply(message, history = []) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey.startsWith('sk-your')) {
    return { content: ruleBasedReply(message), source: 'rules' };
  }

  try {
    const openai = new OpenAI({ apiKey });
    const messages = [
      {
        role: 'system',
        content:
          'You are Recruit Roots AI Career Coach. Give concise, professional career advice: skill roadmaps, learning resources, resume tips. Use markdown bullets. Be encouraging and formal.',
      },
      ...history.slice(-8).map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: message },
    ];
    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      max_tokens: 600,
      temperature: 0.7,
    });
    const content = completion.choices[0]?.message?.content || ruleBasedReply(message);
    return { content, source: 'openai' };
  } catch {
    return { content: ruleBasedReply(message), source: 'rules' };
  }
}
