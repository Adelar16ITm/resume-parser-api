/**
 * AI Resume Parser
 *
 * Uses Claude AI to extract structured data from resume text/PDFs.
 * Returns a clean JSON schema with personal info, experience, education, skills, etc.
 */

import { Anthropic } from "@anthropic-ai/sdk";

// ── Types ──

export interface ParsedResume {
  personal_info: {
    full_name: string | null;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    phone: string | null;
    location: string | null;
    linkedin: string | null;
    github: string | null;
    portfolio: string | null;
    summary: string | null;
  };
  work_experience: Array<{
    company: string;
    title: string;
    location: string | null;
    start_date: string | null;
    end_date: string | null;
    is_current: boolean;
    description: string | null;
    achievements: string[];
  }>;
  education: Array<{
    institution: string;
    degree: string | null;
    field_of_study: string | null;
    start_date: string | null;
    end_date: string | null;
    gpa: string | null;
    location: string | null;
  }>;
  skills: {
    technical: string[];
    soft: string[];
    languages: string[];
    tools: string[];
  };
  certifications: Array<{
    name: string;
    issuer: string | null;
    date: string | null;
    expiration: string | null;
  }>;
  projects: Array<{
    name: string;
    description: string | null;
    technologies: string[];
    url: string | null;
  }>;
  total_years_experience: number | null;
  current_position: string | null;
  current_company: string | null;
  highest_education: string | null;
}

// ── Parser ──

const SYSTEM_PROMPT = `You are an expert resume parser. Your job is to extract structured data from resume text and return it as valid JSON matching the exact schema provided.

Rules:
1. Always return valid JSON, no other text
2. Use null for missing fields, never make up information
3. For dates, use ISO format YYYY-MM when possible, or just the year if month is unknown
4. Identify the most recent job and mark it as current if applicable
5. Categorize skills correctly: technical (programming languages, frameworks), soft (leadership, communication), languages (English, Spanish), tools (Figma, Photoshop)
6. Calculate total_years_experience based on work history
7. Extract achievements as separate bullet points when present
8. Be conservative — only include information clearly present in the resume`;

const USER_PROMPT_TEMPLATE = (resumeText: string) => `Parse this resume and return JSON matching exactly this schema:

{
  "personal_info": {
    "full_name": string | null,
    "first_name": string | null,
    "last_name": string | null,
    "email": string | null,
    "phone": string | null,
    "location": string | null,
    "linkedin": string | null,
    "github": string | null,
    "portfolio": string | null,
    "summary": string | null
  },
  "work_experience": [{
    "company": string,
    "title": string,
    "location": string | null,
    "start_date": string | null,
    "end_date": string | null,
    "is_current": boolean,
    "description": string | null,
    "achievements": string[]
  }],
  "education": [{
    "institution": string,
    "degree": string | null,
    "field_of_study": string | null,
    "start_date": string | null,
    "end_date": string | null,
    "gpa": string | null,
    "location": string | null
  }],
  "skills": {
    "technical": string[],
    "soft": string[],
    "languages": string[],
    "tools": string[]
  },
  "certifications": [{
    "name": string,
    "issuer": string | null,
    "date": string | null,
    "expiration": string | null
  }],
  "projects": [{
    "name": string,
    "description": string | null,
    "technologies": string[],
    "url": string | null
  }],
  "total_years_experience": number | null,
  "current_position": string | null,
  "current_company": string | null,
  "highest_education": string | null
}

Resume text:
${resumeText}

Return ONLY the JSON object, nothing else.`;

export class ResumeParser {
  private client: Anthropic;

  constructor(apiKey: string) {
    this.client = new Anthropic({ apiKey });
  }

  async parseResume(resumeText: string): Promise<ParsedResume> {
    if (!resumeText || resumeText.trim().length < 50) {
      throw new Error("Resume text is too short or empty");
    }

    const response = await this.client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: USER_PROMPT_TEMPLATE(resumeText),
        },
      ],
    });

    const content = response.content[0];
    if (content.type !== "text") {
      throw new Error("Unexpected response type from Claude");
    }

    // Extract JSON from response (handle case where Claude adds markdown code blocks)
    let jsonText = content.text.trim();
    if (jsonText.startsWith("```json")) {
      jsonText = jsonText.replace(/^```json\s*/, "").replace(/\s*```$/, "");
    } else if (jsonText.startsWith("```")) {
      jsonText = jsonText.replace(/^```\s*/, "").replace(/\s*```$/, "");
    }

    try {
      return JSON.parse(jsonText) as ParsedResume;
    } catch (err) {
      throw new Error(`Failed to parse Claude response as JSON: ${(err as Error).message}`);
    }
  }
}
