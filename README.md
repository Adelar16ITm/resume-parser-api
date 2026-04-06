# AI Resume Parser API

Production-ready REST API for parsing resumes into structured JSON using Claude AI.

Extract personal info, work experience, education, skills, certifications, and projects from any resume — text, PDF, or DOCX.

## Features

- **AI-powered extraction** with Claude (Anthropic)
- **Multiple input formats**: raw text, PDF, DOCX
- **Comprehensive schema**: 50+ structured fields
- **Smart skill categorization**: technical, soft, languages, tools
- **Auto-calculated**: total years of experience, current position
- **Production-ready**: error handling, validation, CORS, file size limits
- **Fast**: typical response in 2-5 seconds

## Quick Start

### Install

```bash
git clone <repo>
cd resume-parser-api
npm install
```

### Configure

```bash
export ANTHROPIC_API_KEY=sk-ant-your-key-here
export PORT=8080  # optional, defaults to 8080
```

### Run

```bash
npm run build
npm start
```

The API is now running at `http://localhost:8080`

## API Endpoints

### `GET /` — API documentation
Returns the API schema and available endpoints.

### `GET /health` — Health check
Returns service status.

### `POST /parse` — Parse from text
Parse a resume from raw text.

**Request:**
```json
{
  "resume_text": "John Doe\nSoftware Engineer\n..."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "personal_info": {
      "full_name": "John Doe",
      "email": "john@example.com",
      "phone": "+1-555-0100",
      "location": "San Francisco, CA",
      "linkedin": "linkedin.com/in/johndoe",
      "github": "github.com/johndoe",
      "summary": "Senior software engineer with 8 years of experience..."
    },
    "work_experience": [
      {
        "company": "Acme Corp",
        "title": "Senior Software Engineer",
        "location": "San Francisco, CA",
        "start_date": "2021-03",
        "end_date": null,
        "is_current": true,
        "description": "Lead backend development for...",
        "achievements": [
          "Reduced API latency by 60%",
          "Mentored 5 junior engineers"
        ]
      }
    ],
    "education": [
      {
        "institution": "Stanford University",
        "degree": "BS",
        "field_of_study": "Computer Science",
        "start_date": "2014",
        "end_date": "2018",
        "gpa": "3.8"
      }
    ],
    "skills": {
      "technical": ["Python", "TypeScript", "Go", "PostgreSQL"],
      "soft": ["Leadership", "Communication"],
      "languages": ["English", "Spanish"],
      "tools": ["Docker", "Kubernetes", "AWS"]
    },
    "certifications": [],
    "projects": [],
    "total_years_experience": 8,
    "current_position": "Senior Software Engineer",
    "current_company": "Acme Corp",
    "highest_education": "BS Computer Science"
  },
  "meta": {
    "processing_time_ms": 2341,
    "resume_length": 1542
  }
}
```

### `POST /parse/file` — Parse from file
Upload a resume file (PDF, DOCX, or TXT).

**Request:**
```bash
curl -X POST http://localhost:8080/parse/file \
  -F "file=@resume.pdf"
```

**Response:** Same format as `/parse`

## Use Cases

- **Recruiting platforms** — Auto-fill candidate profiles
- **ATS (Applicant Tracking Systems)** — Parse incoming resumes
- **Job boards** — Extract data from uploaded CVs
- **HR tools** — Build resume databases
- **AI hiring assistants** — Feed structured data to LLMs
- **Resume builders** — Convert old resumes to new formats

## Pricing (when monetized via RapidAPI)

| Tier | Price | Requests/month |
|---|---|---|
| Free | $0 | 100 |
| Pro | $9/mo | 10,000 |
| Business | $29/mo | 100,000 |
| Enterprise | Custom | Unlimited |

## Tech Stack

- Node.js + TypeScript
- Express 5
- Claude API (Anthropic SDK)
- pdf-parse (PDF extraction)
- multer (file uploads)

## Deployment

### Deploy to Render (free tier available)

1. Push code to GitHub
2. Connect repo on render.com
3. Set environment variable: `ANTHROPIC_API_KEY`
4. Deploy

### Deploy to Railway

```bash
railway login
railway init
railway up
```

### Deploy to Fly.io

```bash
fly launch
fly secrets set ANTHROPIC_API_KEY=sk-ant-xxx
fly deploy
```

## License

MIT
