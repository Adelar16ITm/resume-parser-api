/**
 * AI Resume Parser API
 *
 * Production-ready HTTP API for parsing resumes using Claude AI.
 * Accepts text, PDF, or DOCX files and returns structured JSON.
 *
 * Endpoints:
 *   POST /parse        - Parse resume from raw text
 *   POST /parse/file   - Parse resume from PDF/DOCX upload
 *   GET  /health       - Health check
 *   GET  /             - API documentation
 */

import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import multer from "multer";
import { ResumeParser } from "./parser.js";
import { extractTextFromFile } from "./file-extractor.js";

// ── Config ──

const PORT = parseInt(process.env.PORT || "8080");
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

if (!ANTHROPIC_API_KEY) {
  console.error("ERROR: ANTHROPIC_API_KEY environment variable is required");
  process.exit(1);
}

const parser = new ResumeParser(ANTHROPIC_API_KEY);

// ── App Setup ──

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// File upload (max 5MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/msword",
      "text/plain",
    ];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported file type: ${file.mimetype}. Use PDF, DOCX, or TXT.`));
    }
  },
});

// Request logging
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// ── Routes ──

// API documentation
app.get("/", (_req: Request, res: Response) => {
  res.json({
    name: "AI Resume Parser API",
    version: "1.0.0",
    description: "Parse resumes into structured JSON using Claude AI",
    endpoints: {
      "POST /parse": {
        description: "Parse resume from raw text",
        body: { resume_text: "string (required, min 50 chars)" },
        returns: "Parsed resume JSON",
      },
      "POST /parse/file": {
        description: "Parse resume from PDF, DOCX, or TXT file",
        body: "multipart/form-data with 'file' field",
        max_size: "5MB",
        returns: "Parsed resume JSON",
      },
      "GET /health": {
        description: "Health check",
        returns: "Status info",
      },
    },
    pricing: {
      free: "100 requests/month",
      pro: "$9/mo - 10,000 requests",
      business: "$29/mo - 100,000 requests",
      enterprise: "Custom pricing for high volume",
    },
    docs: "https://github.com/your-username/resume-parser-api",
  });
});

// Health check
app.get("/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "resume-parser-api",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
});

// Parse from raw text
app.post("/parse", async (req: Request, res: Response) => {
  try {
    const { resume_text } = req.body;

    if (!resume_text || typeof resume_text !== "string") {
      return res.status(400).json({
        error: "Missing or invalid 'resume_text' field",
        message: "Provide a string with the resume content",
      });
    }

    if (resume_text.length < 50) {
      return res.status(400).json({
        error: "Resume text too short",
        message: "Resume must be at least 50 characters",
      });
    }

    if (resume_text.length > 50000) {
      return res.status(400).json({
        error: "Resume text too long",
        message: "Resume must be less than 50,000 characters",
      });
    }

    const startTime = Date.now();
    const parsed = await parser.parseResume(resume_text);
    const duration = Date.now() - startTime;

    return res.json({
      success: true,
      data: parsed,
      meta: {
        processing_time_ms: duration,
        resume_length: resume_text.length,
      },
    });
  } catch (err) {
    const error = err as Error;
    console.error("Parse error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to parse resume",
      message: error.message,
    });
  }
});

// Parse from file upload
app.post("/parse/file", upload.single("file"), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: "No file uploaded",
        message: "Upload a file in the 'file' field (PDF, DOCX, or TXT)",
      });
    }

    const startTime = Date.now();

    // Extract text from file
    const resumeText = await extractTextFromFile(req.file.buffer, req.file.mimetype);

    if (resumeText.length < 50) {
      return res.status(400).json({
        error: "Could not extract enough text from file",
        message: "The file may be empty, scanned, or corrupted",
      });
    }

    // Parse with Claude
    const parsed = await parser.parseResume(resumeText);
    const duration = Date.now() - startTime;

    return res.json({
      success: true,
      data: parsed,
      meta: {
        processing_time_ms: duration,
        file_name: req.file.originalname,
        file_size: req.file.size,
        extracted_length: resumeText.length,
      },
    });
  } catch (err) {
    const error = err as Error;
    console.error("File parse error:", error);
    return res.status(500).json({
      success: false,
      error: "Failed to parse resume file",
      message: error.message,
    });
  }
});

// Error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Unhandled error:", err);
  res.status(500).json({
    success: false,
    error: "Internal server error",
    message: err.message,
  });
});

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: "Not found",
    message: "See / for available endpoints",
  });
});

// ── Start Server ──

app.listen(PORT, () => {
  console.log(`AI Resume Parser API running on port ${PORT}`);
  console.log(`Endpoints:`);
  console.log(`  GET  /          - API documentation`);
  console.log(`  GET  /health    - Health check`);
  console.log(`  POST /parse     - Parse resume from text`);
  console.log(`  POST /parse/file - Parse resume from file (PDF/DOCX/TXT)`);
});
