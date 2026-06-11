import express from "express";
import { createServer as createViteServer } from "vite";
import multer from "multer";
import { PDFParse } from "pdf-parse";
import mammoth from "mammoth";
import natural from "natural";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Predefined list of common skills for keyword matching
const SKILLS_DATABASE = [
  "python", "javascript", "typescript", "react", "node.js", "express", "fastapi", "flask",
  "sql", "postgresql", "mongodb", "docker", "kubernetes", "aws", "azure", "gcp",
  "machine learning", "data science", "nlp", "tensorflow", "pytorch", "scikit-learn",
  "html", "css", "tailwind", "git", "github", "agile", "scrum", "project management",
  "java", "c++", "c#", "php", "ruby", "go", "rust", "swift", "kotlin", "flutter",
  "react native", "vue", "angular", "next.js", "graphql", "rest api", "unit testing",
  "ci/cd", "jenkins", "terraform", "ansible", "linux", "bash", "shell", "pandas",
  "numpy", "matplotlib", "seaborn", "tableau", "power bi", "excel", "spark", "hadoop",
  "flask", "django", "api development", "cloud computing", "devops"
];

/**
 * Clean and normalize text for processing
 */
function cleanText(text: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extract skills from text using keyword matching
 */
function extractSkills(text: string): string[] {
  const cleaned = text.toLowerCase();
  return SKILLS_DATABASE.filter(skill => {
    const escapedSkill = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    // Use lookbehind/lookahead to match whole words even if they contain non-word characters
    const regex = new RegExp(`(?<!\\w)${escapedSkill}(?!\\w)`, "i");
    return regex.test(cleaned);
  });
}

/**
 * Calculate similarity between two texts using TF-IDF
 */
function calculateSimilarity(text1: string, text2: string): number {
  try {
    const TfIdf = natural.TfIdf;
    const tfidf = new TfIdf();

    tfidf.addDocument(text1);
    tfidf.addDocument(text2);

    const vec1: { [key: string]: number } = {};
    const vec2: { [key: string]: number } = {};

    tfidf.listTerms(0).forEach(item => { vec1[item.term] = item.tfidf; });
    tfidf.listTerms(1).forEach(item => { vec2[item.term] = item.tfidf; });

    const allTerms = new Set([...Object.keys(vec1), ...Object.keys(vec2)]);
    let dotProduct = 0;
    let mag1 = 0;
    let mag2 = 0;

    allTerms.forEach(term => {
      const v1 = vec1[term] || 0;
      const v2 = vec2[term] || 0;
      dotProduct += v1 * v2;
      mag1 += v1 * v1;
      mag2 += v2 * v2;
    });

    const magnitude = Math.sqrt(mag1) * Math.sqrt(mag2);
    return magnitude === 0 ? 0 : (dotProduct / magnitude) * 100;
  } catch (e) {
    console.error("Similarity calculation error:", e);
    return 0;
  }
}

/**
 * Optional Gemini AI Analysis
 * Only runs if GEMINI_API_KEY is present and valid
 */
async function getAIInsights(resumeText: string, jobDescription: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  
  // Check if key is missing or looks like a placeholder
  if (!apiKey || apiKey.includes("TODO") || apiKey.includes("your_key") || apiKey.length < 10) {
    console.log("Skipping Gemini: Valid API key not found in environment.");
    return null;
  }

  try {
    const ai = new GoogleGenAI({ apiKey: apiKey });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze this resume against the job description. 
      Resume: ${resumeText.substring(0, 2000)}
      JD: ${jobDescription.substring(0, 1000)}
      Provide a brief summary of the match.`,
    });
    return response.text;
  } catch (error: any) {
    // Handle specific "Invalid API Key" error from Google
    if (error?.message?.includes("API key not valid") || error?.status === "INVALID_ARGUMENT") {
      console.warn("Gemini API: The provided API key is invalid. Falling back to local analysis.");
    } else {
      console.error("Gemini API error:", error);
    }
    return null;
  }
}

// Comprehensive list of stopwords to filter out non-meaningful terms
const STOPWORDS = new Set([
  "and", "the", "is", "in", "at", "of", "a", "an", "with", "for", "to", "on", "by", "from",
  "as", "it", "its", "that", "this", "these", "those", "be", "been", "being", "have", "has",
  "had", "do", "does", "did", "but", "or", "if", "then", "else", "when", "where", "why",
  "how", "all", "any", "both", "each", "few", "more", "most", "other", "some", "such",
  "no", "nor", "not", "only", "own", "same", "so", "than", "too", "very", "can", "will",
  "just", "should", "now", "are", "was", "were", "we", "you", "they", "them", "their",
  "our", "my", "me", "us", "i", "looking", "experience", "knowledge", "skills", "required",
  "preferred", "plus", "must", "candidate", "role", "position", "team", "work", "environment",
  "development", "software", "engineer", "developer", "using", "through", "about", "into"
]);

/**
 * Extract meaningful keywords from the Job Description
 */
function extractKeywordsFromJD(text: string): string[] {
  const cleaned = cleanText(text);
  const words = cleaned.split(/\s+/);
  
  // Method 1: Filter by SKILLS_DATABASE to ensure we only get "meaningful terms"
  // This is more accurate for "programming languages, tools, skills"
  const jdSkills = SKILLS_DATABASE.filter(skill => {
    const escapedSkill = skill.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(?<!\\w)${escapedSkill}(?!\\w)`, "i");
    return regex.test(cleaned);
  });

  // Method 2: If no skills found, fallback to non-stopwords (optional, but let's stick to skills for precision)
  if (jdSkills.length === 0) {
    return Array.from(new Set(words.filter(word => word.length > 2 && !STOPWORDS.has(word))));
  }

  return [...new Set(jdSkills)];
}

/**
 * Main Match Endpoint
 * POST /match
 */
app.post("/match", upload.single("resume"), async (req, res) => {
  console.log("--- New Keyword-Based Match Request (/match) ---");
  try {
    const { jobDescription } = req.body;
    const file = req.file;

    // Error Handling: Empty inputs
    if (!file) {
      return res.status(400).json({ error: "No resume file uploaded." });
    }
    if (!jobDescription || jobDescription.trim() === "") {
      return res.status(400).json({ error: "No job description provided." });
    }

    // Error Handling: Invalid file types
    const allowedMimeTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain"
    ];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      return res.status(400).json({ error: "Invalid file format. Please upload PDF, DOCX, or TXT." });
    }

    // Text Extraction
    let resumeText = "";
    try {
      resumeText = await extractText(file);
    } catch (extractErr) {
      console.error("Extraction failure:", extractErr);
      return res.status(500).json({ error: "Failed to extract text from resume." });
    }

    if (!resumeText || resumeText.trim() === "") {
      return res.status(422).json({ error: "Extracted resume text is empty." });
    }

    // Preprocessing
    const cleanedResume = cleanText(resumeText);
    
    // 1. Extract keywords ONLY from the job description
    const jdKeywords = extractKeywordsFromJD(jobDescription);
    
    if (jdKeywords.length === 0) {
      return res.json({
        match_percentage: 0,
        matched_keywords: [],
        missing_keywords: [],
        error: "No meaningful keywords found in the job description."
      });
    }

    // 2. Compare those keywords against the resume
    const matched_keywords = jdKeywords.filter(keyword => {
      const escapedKeyword = keyword.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?<!\\w)${escapedKeyword}(?!\\w)`, "i");
      return regex.test(cleanedResume);
    });

    const missing_keywords = jdKeywords.filter(keyword => !matched_keywords.includes(keyword));

    // 3. Calculate percentage based ONLY on job description keywords
    // Formula: (Matched / Total JD Keywords) * 100
    const match_percentage = (matched_keywords.length / jdKeywords.length) * 100;

    // Output (JSON) as requested
    return res.json({
      match_percentage: Math.round(match_percentage),
      matched_keywords: matched_keywords,
      missing_keywords: missing_keywords
    });
  } catch (error: any) {
    console.error("Match endpoint error:", error);
    return res.status(500).json({ error: "An unexpected server error occurred." });
  }
});

/**
 * Helper to extract text based on file type
 */
async function extractText(file: Express.Multer.File): Promise<string> {
  const mimetype = file.mimetype;
  if (mimetype === "application/pdf") {
    const parser = new PDFParse({ data: file.buffer });
    const data = await parser.getText();
    return data.text || "";
  } else if (mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    const data = await mammoth.extractRawText({ buffer: file.buffer });
    return data.value;
  }
  return file.buffer.toString("utf-8");
}

// 404 Handler for API routes to prevent HTML fallback
app.use("/api/*", (req, res) => {
  res.status(404).json({ error: "API endpoint not found. Please check the URL." });
});

// Global Error Handler to ensure JSON is always returned
app.use((err: any, req: any, res: any, next: any) => {
  console.error("Global Error Handler:", err);
  res.status(err.status || 500).json({
    error: err.message || "An unexpected server error occurred.",
    details: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
