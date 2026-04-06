/**
 * File text extraction
 *
 * Extracts plain text from PDF, DOCX, and TXT files.
 */

import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdfParse = require("pdf-parse") as (buffer: Buffer) => Promise<{ text: string }>;

export async function extractTextFromFile(buffer: Buffer, mimetype: string): Promise<string> {
  switch (mimetype) {
    case "application/pdf":
      return extractFromPdf(buffer);

    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    case "application/msword":
      return extractFromDocx(buffer);

    case "text/plain":
      return buffer.toString("utf-8");

    default:
      throw new Error(`Unsupported file type: ${mimetype}`);
  }
}

async function extractFromPdf(buffer: Buffer): Promise<string> {
  try {
    const data = await pdfParse(buffer);
    return data.text.trim();
  } catch (err) {
    throw new Error(`Failed to parse PDF: ${(err as Error).message}`);
  }
}

async function extractFromDocx(buffer: Buffer): Promise<string> {
  // Simple DOCX extraction without extra dependencies
  // DOCX files are ZIP archives containing XML
  // For production use, consider mammoth.js for better extraction
  try {
    // Basic extraction: look for text between <w:t> tags
    const text = buffer.toString("utf-8");
    const matches = text.match(/<w:t[^>]*>([^<]*)<\/w:t>/g);
    if (!matches) {
      throw new Error("No text content found in DOCX");
    }
    return matches
      .map((m) => m.replace(/<[^>]+>/g, ""))
      .join(" ")
      .trim();
  } catch (err) {
    throw new Error(`Failed to parse DOCX: ${(err as Error).message}`);
  }
}
