import React, { useState, useRef, useEffect, ChangeEvent, DragEvent, FormEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Upload, FileText, CheckCircle2, XCircle, Loader2, AlertCircle, Sparkles, ArrowRight, FileUp } from "lucide-react";

interface MatchResult {
  match_percentage: number;
  matched_keywords: string[];
  missing_keywords: string[];
  error: string | null;
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [typedTitle, setTypedTitle] = useState("");
  const fullTitle = "This is 26 Resume Analyzer";
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      setTypedTitle(fullTitle.slice(0, i + 1));
      i++;
      if (i >= fullTitle.length) clearInterval(timer);
    }, 100);
    return () => clearInterval(timer);
  }, []);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
      setError(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please upload a resume file.");
      return;
    }
    if (!jobDescription.trim()) {
      setError("Please provide a job description.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("jobDescription", jobDescription);

    try {
      const response = await fetch("/match", {
        method: "POST",
        body: formData,
      });

      // Debug log for response
      console.log("Response Status:", response.status);
      const contentType = response.headers.get("content-type");
      console.log("Content-Type:", contentType);
      
      if (!contentType || !contentType.includes("application/json")) {
        const rawText = await response.text();
        console.error("Non-JSON response received:", rawText);
        // Print raw text as requested
        alert("Server returned non-JSON response. Check console for details.\n\nRaw Response: " + rawText.substring(0, 200));
        throw new Error("Server returned an invalid response format (HTML instead of JSON).");
      }

      const data = await response.json();
      console.log("Response Data:", data);

      if (!response.ok || data.error) {
        throw new Error(data.error || "Failed to process resume.");
      }

      setResult(data);
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-emerald-600";
    if (score >= 50) return "text-amber-600";
    return "text-rose-600";
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return "bg-emerald-600";
    if (score >= 50) return "bg-amber-600";
    return "bg-rose-600";
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans selection:bg-emerald-500/30">
      <main className="max-w-4xl mx-auto px-6 py-12 md:py-20">
        {/* Header Section */}
        <header className="mb-16 text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 text-xs font-semibold mb-6 shadow-sm"
          >
            <Sparkles size={14} className="animate-pulse" />
            <span>AI-Powered Analysis</span>
          </motion.div>
          
          <div className="relative inline-block mb-4">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="text-4xl md:text-6xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-teal-600 pb-2"
            >
              {typedTitle}
              <span className="inline-block w-1 h-8 md:h-12 bg-emerald-500 ml-1 align-middle animate-pulse" />
            </motion.h1>
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: "100%" }}
              transition={{ duration: 1, delay: 0.5 }}
              className="h-1.5 bg-emerald-500/20 rounded-full mt-2 mx-auto"
            />
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="text-slate-500 text-lg max-w-xl mx-auto mt-4"
          >
           Analyze your resume. Match your skills . Get hired smarter.
          </motion.p>
        </header>

        {/* Main Card Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="bg-white rounded-[2rem] shadow-2xl shadow-slate-200/60 border border-slate-100 p-8 md:p-12"
        >
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* File Upload Section */}
              <div className="space-y-4">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 ml-1">
                  <FileUp size={18} className="text-emerald-500" />
                  Upload Resume
                </label>
                <div
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`
                    group relative cursor-pointer rounded-2xl border-2 border-dashed p-8 transition-all duration-300 h-64 flex flex-col items-center justify-center
                    ${file ? 'border-emerald-500 bg-emerald-50/30' : 'border-slate-200 hover:border-emerald-400 bg-slate-50/50 hover:bg-white'}
                  `}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept=".pdf,.docx,.txt"
                    className="hidden"
                  />
                  <div className="flex flex-col items-center gap-4 text-center">
                    <motion.div 
                      whileHover={{ scale: 1.1 }}
                      className={`p-4 rounded-2xl transition-colors ${file ? 'bg-emerald-500 text-white' : 'bg-white text-slate-400 shadow-sm group-hover:text-emerald-500'}`}
                    >
                      {file ? <CheckCircle2 size={32} /> : <Upload size={32} />}
                    </motion.div>
                    <div>
                      <p className="font-semibold text-slate-800">
                        {file ? file.name : "Drop resume here"}
                      </p>
                      <p className="text-xs text-slate-400 mt-2">
                        {file ? `${(file.size / 1024).toFixed(1)} KB` : "PDF, DOCX, or TXT (Max 5MB)"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Job Description Section */}
              <div className="space-y-4">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 ml-1">
                  <FileText size={18} className="text-emerald-500" />
                  Job Description
                </label>
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the job requirements here..."
                  className="w-full h-64 bg-slate-50/50 border border-slate-200 rounded-2xl p-5 text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 focus:bg-white transition-all resize-none"
                />
              </div>
            </div>

            {/* Error Message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-center gap-3 text-rose-600 bg-rose-50 border border-rose-100 p-4 rounded-xl text-sm font-medium"
                >
                  <AlertCircle size={18} />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={loading}
              className={`
                w-full py-5 rounded-2xl font-bold text-lg transition-all duration-300 flex items-center justify-center gap-3 shadow-lg
                ${loading 
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none' 
                  : 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-emerald-200'}
              `}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={24} />
                  <span>Analyzing Resume...</span>
                </>
              ) : (
                <>
                  <span>Start Analysis</span>
                  <ArrowRight size={22} />
                </>
              )}
            </motion.button>
          </form>
        </motion.div>

        {/* Results Section */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 40 }}
              className="mt-12 space-y-8"
            >
              <div className="bg-black rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-100 p-8 md:p-12">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-12 items-center">
                  {/* Score Display */}
                  <div className="md:col-span-5 text-center space-y-6">
                    <div className="relative inline-flex items-center justify-center">
                      <svg className="w-48 h-48 transform -rotate-90">
                        <circle
                          cx="96"
                          cy="96"
                          r="86"
                          stroke="currentColor"
                          strokeWidth="12"
                          fill="transparent"
                          className="text-slate-100"
                        />
                        <motion.circle
                          cx="96"
                          cy="96"
                          r="86"
                          stroke="currentColor"
                          strokeWidth="12"
                          fill="transparent"
                          strokeDasharray={540}
                          initial={{ strokeDashoffset: 540 }}
                          animate={{ strokeDashoffset: 540 - (540 * result.match_percentage) / 100 }}
                          transition={{ duration: 2, ease: "easeOut" }}
                          className={getScoreColor(result.match_percentage)}
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <motion.span 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 1 }}
                          className={`text-6xl font-black ${getScoreColor(result.match_percentage)}`}
                        >
                          {Math.round(result.match_percentage)}%
                        </motion.span>
                        <span className="text-xs text-slate-400 uppercase tracking-[0.2em] font-bold mt-1">Match Score</span>
                      </div>
                    </div>
                  </div>

                  {/* Skills Analysis */}
                  <div className="md:col-span-7 space-y-8">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-emerald-600 font-bold">
                          <CheckCircle2 size={20} />
                          <span>Matched Keywords</span>
                        </div>
                        <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded">
                          {result.matched_keywords.length} Found
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {result.matched_keywords.length > 0 ? (
                          result.matched_keywords.map((skill, idx) => (
                            <motion.span 
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: 0.1 * idx }}
                              key={skill} 
                              className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-sm font-medium border border-emerald-100"
                            >
                              {skill}
                            </motion.span>
                          ))
                        ) : (
                          <span className="text-slate-400 text-sm italic">No matching keywords found.</span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-rose-500 font-bold">
                          <XCircle size={20} />
                          <span>Missing Keywords</span>
                        </div>
                        <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded">
                          {result.missing_keywords.length} Missing
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {result.missing_keywords.length > 0 ? (
                          result.missing_keywords.map((skill, idx) => (
                            <motion.span 
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ delay: 0.1 * idx }}
                              key={skill} 
                              className="px-4 py-2 rounded-xl bg-rose-50 text-rose-700 text-sm font-medium border border-rose-100"
                            >
                              {skill}
                            </motion.span>
                          ))
                        ) : (
                          <span className="text-slate-400 text-sm italic">No missing keywords detected.</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Summary Recommendation */}
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 1.5 }}
                  className="mt-12 pt-8 border-t border-slate-100"
                >
                  <div className="flex items-start gap-4 p-6 rounded-2xl bg-slate-50/50 border border-slate-100">
                    <div className={`p-3 rounded-xl ${getScoreBg(result.match_percentage)} text-white shadow-lg`}>
                      <Sparkles size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 mb-1">Analysis Summary</h4>
                      <p className="text-slate-500 leading-relaxed text-sm">
                        {result.match_percentage === 100
                          ? "Perfect match! Your resume contains all the keywords identified in the job description. You're ready to apply!"
                          : result.match_percentage >= 75 
                          ? "Strong match! Your resume covers the majority of the key requirements. A few tweaks could make it perfect." 
                          : result.match_percentage >= 40 
                          ? "Partial match. We recommend highlighting more of the missing skills if you possess them to increase your chances." 
                          : "Low keyword alignment. You may need to tailor your resume more closely to this specific job description to pass ATS filters."}
                      </p>
                    </div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="py-12 text-center">
        <p className="text-slate-400 text-sm font-medium">
          &copy; {new Date().getFullYear()} AI RESUME ANALYZER.
        </p>
      </footer>
    </div>
  );
}
