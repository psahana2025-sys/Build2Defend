# Build2Defend

**Build2Defend** is a voice-first AI project development and hackathon preparation platform built for Indian college students, supporting the complete workflow:

**Speak → Build → Preview → Fix → Defend → Improve**

## Core Modules

- **VoiceBuild**: Speak or type a request (English, Telugu, or Hindi) to generate a structured configuration and live interactive application across three working templates:
  - Student Attendance Manager (daily Present/Absent marking, live attendance %, 75% target tracking)
  - Personal Expense Tracker (INR expense ledger, categories, budget balance)
  - Student Task Manager (assignments, priorities, due dates, completion rate)
- **VoiceFix**: Diagnose broken handlers, missing required-field validation, field visibility, or button labels, then apply verified configuration fixes directly to the live preview.
- **JuryMirror**: Practice hackathon defense with three simulated judges (**Technical Judge**, **Innovation Judge**, and **Skeptical Judge**) asking one project-specific question at a time and compiling a full score & improvement report.
- **VoiceImprove**: Convert JuryMirror recommendations or spoken instructions (like adding search, CSV export, sorting, or remarks fields) into immediate live updates with a recorded change history.
- **Project History**: Persist and manage multiple projects, past judging reports, and activity logs in browser `localStorage`.

## Demo Mode vs. AI Mode

- **Demo Mode (Default — No API Key Required)**: Runs out-of-the-box with deterministic local parsing, diagnostics, judging evaluation, and live project generation.
- **AI Mode (Optional)**: When `GEMINI_API_KEY` is provided in the server environment, optional Gemini-powered interpretation and judging feedback run securely via `/api/ai/*` endpoints. Keys are never exposed to browser code.

## Running with Docker (Recommended)

The app starts with zero `.env` setup required:

```bash
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000).

## Local Development

```bash
npm install
npm run dev
```

Run unit tests:

```bash
npx --yes tsx --test src/core/engine.test.ts
```

Build for production:

```bash
npm run build
npm start
```
