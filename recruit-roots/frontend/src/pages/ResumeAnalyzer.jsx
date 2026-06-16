import { useState, useRef } from 'react';
import { Upload, Download, FileText, CheckCircle, AlertCircle } from 'lucide-react';
import { resumeAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ScoreRing from '../components/ScoreRing';

export default function ResumeAnalyzer() {
  const { refreshUser } = useAuth();
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  const analyze = async () => {
    if (!file) {
      setError('Please select a PDF resume');
      return;
    }
    setLoading(true);
    setError('');
    const formData = new FormData();
    formData.append('resume', file);
    if (jobDescription.trim()) formData.append('jobDescription', jobDescription);
    try {
      const { data } = await resumeAPI.analyze(formData);
      setResult(data);
      refreshUser();
    } catch (err) {
      setError(err.response?.data?.message || 'Analysis failed');
    } finally {
      setLoading(false);
    }
  };

  const downloadImproved = async () => {
    if (!result?.id) return;
    const { data } = await resumeAPI.improved(result.id);
    const url = window.URL.createObjectURL(new Blob([data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `improved-resume-${result.id}.txt`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files[0];
    if (f?.type === 'application/pdf') setFile(f);
    else setError('Only PDF files are supported');
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Resume Analyzer</h1>
        <p className="mt-1 text-brand-muted">ATS scoring, keyword matching, and section-wise feedback</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-glass p-6 space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            onClick={() => inputRef.current?.click()}
            className={`cursor-pointer rounded-lg border-2 border-dashed p-12 text-center transition ${
              dragOver ? 'border-brand-gold bg-brand-gold/5' : 'border-brand-border hover:border-brand-gold/50'
            }`}
          >
            <Upload className="mx-auto text-brand-gold mb-4" size={40} />
            <p className="font-medium">{file ? file.name : 'Drop PDF here or click to upload'}</p>
            <p className="text-sm text-brand-muted mt-1">Max 5MB · PDF only</p>
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => setFile(e.target.files[0])}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-brand-muted">
              Job description (optional — for comparison)
            </label>
            <textarea
              className="input-field min-h-[120px]"
              placeholder="Paste job description to compare keywords..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
            />
          </div>

          {error && (
            <p className="text-sm text-red-400 flex items-center gap-2">
              <AlertCircle size={16} /> {error}
            </p>
          )}

          <button type="button" onClick={analyze} disabled={loading} className="btn-gold w-full">
            {loading ? 'Analyzing...' : 'Analyze Resume'}
          </button>
        </div>

        {result ? (
          <div className="card-glass p-6 space-y-6 animate-slide-up">
            <div className="flex flex-col items-center sm:flex-row sm:items-start gap-6">
              <ScoreRing score={result.atsScore} />
              <div className="flex-1">
                {result.comparisonScore != null && (
                  <p className="text-sm text-brand-gold mb-2">
                    Job match score: {result.comparisonScore}%
                  </p>
                )}
                <h3 className="font-semibold flex items-center gap-2">
                  <CheckCircle className="text-green-500" size={18} />
                  Analysis complete
                </h3>
                <p className="text-sm text-brand-muted mt-1">{result.fileName}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" onClick={downloadImproved} className="btn-outline text-sm py-2">
                    <Download size={16} /> Download suggestions
                  </button>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-brand-gold mb-2">Matched keywords</h4>
              <div className="flex flex-wrap gap-2">
                {(result.matchedKeywords || []).map((kw) => (
                  <span key={kw} className="rounded-sm bg-green-500/10 px-2 py-1 text-xs text-green-400 border border-green-500/20">
                    {kw}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-red-400 mb-2">Missing skills</h4>
              <div className="flex flex-wrap gap-2">
                {(result.missingSkills || []).slice(0, 12).map((kw) => (
                  <span key={kw} className="rounded-sm bg-red-500/10 px-2 py-1 text-xs text-red-300 border border-red-500/20">
                    {kw}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold">Section feedback</h4>
              {['skills', 'experience', 'projects'].map((section) => (
                <div key={section} className="rounded-sm bg-white/5 p-3 border border-brand-border">
                  <p className="text-xs uppercase text-brand-gold font-semibold">{section}</p>
                  <p className="text-sm text-brand-muted mt-1">{result.sectionFeedback?.[section]}</p>
                </div>
              ))}
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-2">
                <FileText size={16} /> Suggestions
              </h4>
              <ul className="space-y-2">
                {(result.suggestions || []).map((s, i) => (
                  <li key={i} className="text-sm text-brand-muted flex gap-2">
                    <span className="text-brand-gold">•</span> {s}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs text-brand-muted mb-2">ATS score breakdown</p>
              <div className="h-3 rounded-full bg-brand-border overflow-hidden">
                <div
                  className="h-full bg-brand-gold transition-all duration-1000"
                  style={{ width: `${result.atsScore}%` }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="card-glass p-12 flex items-center justify-center text-brand-muted text-center">
            Upload a resume to see ATS score, keywords, and personalized feedback
          </div>
        )}
      </div>
    </div>
  );
}
