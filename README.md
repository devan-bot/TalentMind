<p align="center">
  <img src="./public/images/logo/logo.svg" width="180" alt="TalentMind">
  <h3 align="center">TalentMind</h3>
  <p align="center">
    AI-powered recruitment platform — smarter hiring, zero bias.
    <br />
    <a href="#features"><strong>Explore Features »</strong></a>
    <br />
    <br />
    <a href="https://github.com/talentmind/talentmind/issues">Report Bug</a>
    ·
    <a href="https://github.com/talentmind/talentmind/issues">Request Feature</a>
  </p>
</p>

---

## Overview

TalentMind is a full-stack, AI-native recruitment platform that replaces manual resume screening with intelligent, conversational candidate evaluation. Companies post jobs, candidates interview with an AI chatbot, and the platform delivers ranked, data-driven hiring recommendations — all in one place.

Built with Node.js, Express, MongoDB, and powered by LLM-based analysis (OpenAI-compatible), it handles the entire hiring lifecycle: sourcing → application → AI interview → video introduction → scheduling → pipeline tracking → offer → analytics.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Backend** | Node.js, Express 4 |
| **Database** | MongoDB (Mongoose 5) |
| **Templating** | EJS |
| **Auth** | Google OAuth 2.0, bcrypt (company accounts) |
| **Real-time** | Socket.IO (chat) |
| **AI/LLM** | OpenAI-compatible API (GPT-4, Claude, etc.) |
| **Email** | Nodemailer + SendGrid |
| **File Uploads** | formidable, imgbb |
| **Search** | Fuse.js (fuzzy search) |
| **DevOps** | Docker, docker-compose |

## Features

### AI Candidate Screening
- **AI Chatbot Interview** — Candidates converse with TalentBot, an AI interviewer that asks role-relevant questions
- **Personality Analysis** — Big Five traits (openness, conscientiousness, extraversion, agreeableness, neuroticism) extracted from interview text
- **Tone Analysis** — Emotional tone detection (joy, anger, analytical, confident, etc.)
- **Smart Scoring** — Weighted algorithm combining skill match (50%) + personality fit (40%) + tone (10%)
- **Multi-language Interviews** — Bot supports EN, ES, FR, DE, HI, ZH with inline translations

### Async Video Interviews
- **Browser-based recording** — Candidates record video introductions directly in the browser (MediaRecorder API)
- **AI Video Analysis** — Transcripts analyzed for confidence, clarity, enthusiasm, and overall score
- **Review Dashboard** — Companies watch submissions alongside AI-generated feedback

### Recruitment Pipeline
- **Kanban Pipeline** — Drag-and-drop stage management: Applied → Screening → Interview → Assessment → Offer → Hired/Rejected
- **Stage Transitions** — Move candidates through the pipeline with a single click
- **Visual Funnel** — Analytics dashboard shows conversion rates across stages

### Resume Parsing
- **Auto-extract** — Upload PDF/DOCX/TXT resumes; LLM extracts name, email, phone, skills, work history, education
- **One-click Profile Fill** — Parsed data auto-populates the candidate's profile

### Sourcing & Matching
- **Sourcing Agent** — Automatically discovers past candidates whose skills match new job postings
- **Invite System** — Send application invitations to matched candidates with one click
- **Personalized Recommendations** — Dashboard shows candidates their best-matching jobs with skill overlap scores

### Job Management
- **Create Listings** — Role, experience level, skills, description (Markdown), salary
- **Bias Detection** — Built-in job description analyzer flags exclusionary language before posting
- **Applicant Ranking** — Sorted by composite score with matching skills highlighted

### Interview Scheduling
- **Propose Slots** — Companies propose available time slots
- **Candidate Confirmation** — Candidates pick their preferred slot
- **Auto Stage Update** — Pipeline advances automatically on confirmation

### Analytics Dashboard
- **Conversion Funnel** — Visual stage distribution bar
- **Key Metrics** — Total applicants, in pipeline, hired, rejected, conversion rate, average score
- **Per-job Breakdown** — Table with applicant counts, hires, averages

### Real-time Chat
- **One-on-one Messaging** — Socket.IO-powered chat between candidates and companies
- **Typing Indicators** — Real-time typing notifications
- **Chat History** — Persistent message storage

### Social Feed
- **Posts with Media** — Image/video uploads with Markdown captions
- **Categories** — Promotion, moment, engagement, thought, news/trending, meme/fact
- **Engagement** — Like/unlike, comment, paginated feed

### Teams & Compliance
- **Multi-recruiter Support** — Invite team members with admin/recruiter/hiring_manager roles
- **Audit Log** — Immutable timestamped trail of every action (who, what, when, IP)
- **Notifications** — In-app notification system with read/unread tracking

### Career Site Chatbot
- **Floating Widget** — 24/7 conversational assistant on the landing page
- **LLM-powered** — Answers candidate questions about jobs, applications, and platform

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB 6+
- Google OAuth credentials
- (Optional) OpenAI-compatible API key for LLM features

### Installation

```bash
# Clone the repo
git clone https://github.com/talentmind/talentmind.git
cd talentmind

# Install dependencies
npm ci

# Set up environment
cp .env.template .env
# Edit .env with your credentials

# Start MongoDB
mongod

# Run in development
npm run dev
```

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DBHOST` | No | MongoDB URI (default: `mongodb://localhost:27017/talentmind`) |
| `GOOGLE_CLIENT_ID` | Yes | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | Google OAuth client secret |
| `GOOGLE_CALLBACK_URL` | Yes | OAuth callback URL |
| `SENDGRID_API_KEY` | No | SendGrid API key for email |
| `LLM_API_KEY` | No | OpenAI-compatible API key |
| `LLM_API_URL` | No | API base URL (default: `https://api.openai.com/v1`) |
| `LLM_MODEL` | No | Model name (default: `gpt-4`) |

### Docker

```bash
docker-compose up --build
```

## API Endpoints

### Authentication
| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/account/google` | Google OAuth login |
| `GET` | `/account/company/login` | Company login page |
| `POST` | `/account/company/login` | Company login |
| `GET` | `/account/out` | Logout |

### Jobs
| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/post/job/list` | Browse jobs |
| `GET` | `/post/job/:id` | Job details + applicant ranking |
| `POST` | `/post/job` | Create job listing |
| `GET` | `/post/job/apply/:id` | Apply (launches AI interview) |
| `GET` | `/post/job/pipeline/:id` | Kanban pipeline view |

### AI & Interviews
| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/bot/:jobId/:userId` | Submit interview responses |
| `GET` | `/video/submit/:applicationId` | Record video introduction |
| `POST` | `/video/upload` | Upload recorded video |
| `POST` | `/video/:id/transcribe` | Submit transcript for AI analysis |
| `GET` | `/video/review/:applicationId` | Review video as company |

### Scheduling
| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/schedule/:applicationId` | View/select time slots |
| `POST` | `/schedule/:id/propose` | Company proposes slots |
| `POST` | `/schedule/:id/confirm` | Candidate confirms slot |

### API (JSON)
| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/v1/search?q=` | Fuzzy search users/companies |
| `GET` | `/api/v1/posts?page=` | Paginated social feed |
| `POST` | `/api/v1/like` | Like/unlike post |
| `POST` | `/api/v1/comment` | Comment on post |
| `POST` | `/api/v1/application/hire` | Hire applicant |
| `POST` | `/api/v1/application/reject` | Reject applicant |
| `POST` | `/api/v1/application/stage` | Move pipeline stage |
| `POST` | `/api/v1/bias-check` | Analyze job description for bias |
| `POST` | `/api/v1/questions/generate` | Generate interview questions |
| `POST` | `/api/v1/offer/generate` | Generate offer letter |
| `GET` | `/api/v1/recommendations` | Personalized job recommendations |
| `POST` | `/api/v1/chatbot` | Career site chatbot |
| `POST` | `/api/v1/notify/webhook` | Slack/Teams webhook |

### Teams & Compliance
| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/team` | Team management dashboard |
| `POST` | `/team/invite` | Invite team member |
| `POST` | `/team/:id/deactivate` | Deactivate member |
| `GET` | `/compliance/logs` | View audit trail |

### Sourcing
| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/sourcing/match/:jobId` | Find past candidates by skill match |
| `POST` | `/sourcing/invite/:userId/:jobId` | Invite candidate to apply |

## Project Structure

```
├── app.js                  # Express app setup
├── bin/www.js              # Server entry point
├── config/                 # App configuration
├── models/                 # Mongoose schemas
│   ├── audit.js            # Audit log
│   ├── company.js          # Company account
│   ├── job.js              # Job + Application
│   ├── post.js             # Post + Comment + Like
│   ├── room.js             # Chat room + Message
│   ├── schedule.js         # Interview scheduling
│   ├── team.js             # Team member
│   ├── user.js             # User + Notification
│   └── video.js            # Video interview
├── routes/                 # Express route handlers
│   ├── api/v1/index.js     # REST API
│   ├── auth.js             # Authentication
│   ├── bot.js              # AI interview bot
│   ├── chat.js             # Real-time chat
│   ├── compliance.js       # Audit logs
│   ├── main.js             # Index/dashboard
│   ├── notification.js     # Notifications
│   ├── post/index.js       # Posts + Jobs
│   ├── schedule.js         # Interview scheduling
│   ├── sourcing.js         # Candidate sourcing
│   ├── team.js             # Team management
│   ├── user.js             # User profiles
│   └── video.js            # Video interviews
├── utils/                  # Utilities
│   ├── audit.js            # Audit middleware
│   ├── i18n/               # Internationalization
│   ├── ibm/                # IBM Watson (legacy)
│   ├── llm/                # LLM service
│   ├── offer/              # Offer letter generator
│   ├── parsers/            # Form parsers
│   ├── passport/           # Google OAuth strategy
│   ├── resume-parser/      # PDF/DOCX resume parser
│   └── socket.io/          # WebSocket chat
├── views/                  # EJS templates
│   ├── auth/               # Login/registration forms
│   ├── chat/               # Bot + room views
│   ├── components/         # Nav, sidebar, footer, etc.
│   ├── compliance/         # Audit log viewer
│   ├── jobs/               # Job listings, details, pipeline, analytics
│   ├── post/               # Upload, job creation
│   ├── schedule/           # Interview scheduling
│   ├── team/               # Team management
│   ├── user/               # Profiles, resume, notifications
│   └── video/              # Submit + review
└── public/                 # Static assets
```

## Phase Roadmap

### Completed
- [x] Brand rebrand (Apply-By-AI → TalentMind)
- [x] LLM integration (personality, tone, resume parsing, bias check, Q&A gen)
- [x] PDF/DOCX resume upload & auto-fill
- [x] Kanban pipeline
- [x] Analytics dashboard
- [x] Bias detection in job descriptions
- [x] AI interview questions generator
- [x] Async video interviews with AI analysis
- [x] Interview scheduling with slot picker
- [x] Multi-language bot support (6 languages)
- [x] Career site chatbot widget
- [x] Sourcing agent (past candidate matching)
- [x] Personalized job recommendations
- [x] Slack/Teams webhook notifications
- [x] Team/workspace multi-recruiter support
- [x] Immutable audit trail
- [x] Offer letter generation
- [x] Docker setup

### Planned
- [ ] Skills graph & ontology-based matching
- [ ] SMS/WhatsApp interview channel
- [ ] Auto-scheduling with calendar sync (Google/Outlook)
- [ ] E-sign integration (DocuSign)
- [ ] ATS integration (Greenhouse, Lever, Workable)
- [ ] Mobile app (React Native)
- [ ] Advanced fraud detection (voice dupes, camera manipulation)
- [ ] OFCCP/EEO compliance reports

## License

MIT
