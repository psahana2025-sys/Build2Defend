import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isAiConfigured(): boolean {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      aiAvailable: isAiConfigured(),
      mode: isAiConfigured() ? 'ai-ready' : 'demo-only',
    });
  });

  app.post('/api/ai/build', async (req, res) => {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const language = typeof req.body?.language === 'string' ? req.body.language : 'en-IN';
    if (!prompt || prompt.length > 1000) {
      res.status(400).json({ error: 'Please provide a valid project request under 1000 characters.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        aiAvailable: false,
        error: 'Server-side GEMINI_API_KEY is not configured. Continue using Demo Mode.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `User language: ${language}. Student spoken request: "${prompt}". Map this request to one of the three supported Build2Defend templates ("attendance", "expense", or "tasks") or "unsupported" if it is unrelated.`,
        config: {
          systemInstruction:
            'You are the Build2Defend structured app configuration parser. Only select one of "attendance", "expense", "tasks", or "unsupported" for template. Return "unsupported" if the request is outside attendance, expenses, or student tasks. Never force an unrelated request into a template.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              template: {
                type: Type.STRING,
                description: 'One of: attendance, expense, tasks, unsupported',
              },
              name: { type: Type.STRING, description: 'Concise project title' },
              description: { type: Type.STRING, description: '1-sentence project summary' },
              enableSearch: { type: Type.BOOLEAN },
              enableFilter: { type: Type.BOOLEAN },
              enableSort: { type: Type.BOOLEAN },
              enableCsvExport: { type: Type.BOOLEAN },
              showSummaryCards: { type: Type.BOOLEAN },
              enableNotesField: { type: Type.BOOLEAN },
              summary: { type: Type.STRING, description: 'Short spoken confirmation or unsupported explanation' },
            },
            required: [
              'template',
              'name',
              'description',
              'enableSearch',
              'enableFilter',
              'enableSort',
              'enableCsvExport',
              'showSummaryCards',
              'enableNotesField',
              'summary',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ aiAvailable: true, result: parsed });
    } catch (err) {
      console.error('Gemini build error:', err);
      res.status(502).json({
        aiAvailable: true,
        error: 'Gemini AI request failed. You can switch to Demo Mode to continue.',
      });
    }
  });

  app.post('/api/ai/judge-evaluate', async (req, res) => {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const answer = typeof req.body?.answer === 'string' ? req.body.answer.trim() : '';
    const judgeName = typeof req.body?.judgeName === 'string' ? req.body.judgeName.trim() : 'Judge';
    const rubricDimension =
      typeof req.body?.rubricDimension === 'string' ? req.body.rubricDimension.trim() : 'Technical';
    const projectSummary = req.body?.projectSummary;

    if (!question || !answer || answer.length > 2000) {
      res.status(400).json({ error: 'Valid question and answer are required.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        aiAvailable: false,
        error: 'Server-side GEMINI_API_KEY is not configured. Continue using Demo Mode.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: JSON.stringify({
          judgeName,
          rubricDimension,
          projectSummary,
          question,
          studentAnswer: answer,
        }),
        config: {
          systemInstruction:
            'You are a hackathon judge evaluating an Indian college student project. Base feedback strictly on the provided projectSummary and studentAnswer. Never invent test results or pretend to inspect external code not provided. Give an honest integer score from 1 to 10 and 2 sentences of constructive feedback.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.INTEGER, description: 'Integer score 1-10' },
              feedback: { type: Type.STRING, description: '2 sentences of grounded feedback' },
            },
            required: ['score', 'feedback'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ aiAvailable: true, result: parsed });
    } catch (err) {
      console.error('Gemini judge error:', err);
      res.status(502).json({
        aiAvailable: true,
        error: 'Gemini AI judging request failed. Switch to Demo Mode to continue.',
      });
    }
  });

  app.post('/api/ai/improve', async (req, res) => {
    const instruction =
      typeof req.body?.instruction === 'string' ? req.body.instruction.trim() : '';
    const projectSummary = req.body?.projectSummary;

    if (!instruction || instruction.length > 600) {
      res.status(400).json({ error: 'Valid improvement instruction is required.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        aiAvailable: false,
        error: 'Server-side GEMINI_API_KEY is not configured. Continue using Demo Mode.',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: JSON.stringify({ instruction, projectSummary }),
        config: {
          systemInstruction:
            'Map the student improvement instruction into one of the supported feature keys: search, export, sort, filter, edit, notes, validation, summary, or unsupported.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              featureKey: {
                type: Type.STRING,
                description:
                  'One of: search, export, sort, filter, edit, notes, validation, summary, unsupported',
              },
              explanation: { type: Type.STRING },
            },
            required: ['featureKey', 'explanation'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({ aiAvailable: true, result: parsed });
    } catch (err) {
      console.error('Gemini improve error:', err);
      res.status(502).json({
        aiAvailable: true,
        error: 'Gemini AI improvement request failed. Switch to Demo Mode to continue.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Build2Defend server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Build2Defend server:', err);
  process.exit(1);
});
