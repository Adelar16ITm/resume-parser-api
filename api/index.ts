/**
 * Vercel serverless function entry point
 *
 * Exports the Express app as a serverless handler.
 */

import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import { ResumeParser } from "../src/parser.js";

// ── Config ──

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

if (!ANTHROPIC_API_KEY) {
  console.error("WARNING: ANTHROPIC_API_KEY environment variable is not set");
}

const parser = new ResumeParser(ANTHROPIC_API_KEY || "sk_placeholder");

// ── App Setup ──

const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Strip /api prefix added by Vercel routing
app.use((req, _res, next) => {
  if (req.url.startsWith("/api")) {
    req.url = req.url.replace(/^\/api/, "") || "/";
  }
  next();
});

// Request logging
app.use((req, _res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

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
      "GET /health": {
        description: "Health check",
        returns: "Status info",
      },
    },
    pricing: {
      free: "100 requests/month",
      pro: "$9/mo - 10,000 requests",
      business: "$29/mo - 100,000 requests",
    },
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

export default app;
