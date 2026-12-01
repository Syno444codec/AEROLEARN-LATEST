import 'dotenv/config';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  type AuthenticatedRequest,
  AuthServiceUnavailableError,
  AuthorizationDeniedError,
  createRequireFirebaseAuth,
  getFirebaseAdminApp,
  getUserFullMembershipDetails,
  type TokenVerifier,
} from './server/auth.ts';
import {
  createConfiguredRateLimiter,
  type RateLimiterOptions,
} from './server/rateLimit.ts';
import {
  createApiCorsMiddleware,
  securityHeadersMiddleware,
} from './server/security.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the environment.');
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

export interface ApiAppOptions {
  tokenVerifier?: TokenVerifier;
  rateLimitOptions?: Partial<RateLimiterOptions>;
  allowedOrigins?: Set<string>;
}

export function createBaseApp(options: ApiAppOptions = {}): Express {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '512kb' }));
  app.use('/api', createApiCorsMiddleware(options.allowedOrigins));

  const requireAuth = createRequireFirebaseAuth(options.tokenVerifier);
  const aiRateLimiter = createConfiguredRateLimiter(options.rateLimitOptions);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'aerolearn-api',
      rateLimitMode:
        process.env.RATE_LIMIT_REDIS_URL && process.env.RATE_LIMIT_REDIS_TOKEN
          ? 'distributed-redis-rest'
          : 'in-memory-fallback',
    });
  });

  app.get('/api/auth/membership', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.authUser) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      const details = await getUserFullMembershipDetails(
        req.authUser.uid,
        req.authUser.email,
        req.authUser.emailVerified
      );
      res.json(details);
    } catch (err) {
      if (err instanceof AuthServiceUnavailableError) {
        res.status(503).json({
          error: isProd ? 'Server-side membership lookup is unavailable.' : err.message,
          iamUnavailable: err.iamUnavailable,
        });
        return;
      }
      if (err instanceof AuthorizationDeniedError) {
        res.status(403).json({ error: err.message });
        return;
      }
      console.error('Membership resolution error:', err);
      res.status(500).json({
        error: isProd
          ? 'Unable to verify membership authorization.'
          : err instanceof Error
            ? err.message
            : 'Unable to verify membership authorization.',
      });
    }
  });

  app.post(
    '/api/ai/tutor',
    requireAuth,
    aiRateLimiter,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const {
          question,
          level = 'Intermediate',
          mode = 'explain',
          contextText = '',
        } = (req.body || {}) as {
          question?: unknown;
          level?: unknown;
          mode?: unknown;
          contextText?: unknown;
        };

        if (typeof question !== 'string' || !question.trim()) {
          res.status(400).json({ error: 'Please provide a question or topic.' });
          return;
        }
        if (question.trim().length > 2000) {
          res.status(400).json({ error: 'Question exceeds 2000 character limit.' });
          return;
        }

        const safeLevel =
          level === 'Beginner' || level === 'Intermediate' || level === 'Advanced'
            ? level
            : 'Intermediate';
        const safeMode =
          mode === 'explain' ||
          mode === 'formula' ||
          mode === 'revision_questions' ||
          mode === 'summarize'
            ? mode
            : 'explain';
        const safeContext = typeof contextText === 'string' ? contextText.slice(0, 3000) : '';

        const ai = getAiClient();
        const systemInstruction = [
          'You are the AEROLEARN AI Aircraft Engineering Study Assistant for Aircraft Maintenance Engineering (AME) and Powerplant students.',
          `Adapt your explanation depth to the "${safeLevel}" level (Beginner: plain analogies and intuitive physics; Intermediate: AME/diploma textbook rigor with formulas; Advanced: thermodynamic cycle equations, material metallurgy, and failure analysis).`,
          `Task mode: "${safeMode}" (explain | formula | revision_questions | summarize).`,
          'Safety and accuracy boundaries: Clearly distinguish educational explanations from approved Aircraft Maintenance Manual (AMM) procedures. Never invent official aviation regulatory requirements, airworthiness directives, or claim maintenance approval/release authority.',
          'Format your answer clearly with numbered steps, key formulas in plain readable notation, and a brief Study Note reminder at the end.',
        ].join(' ');

        const prompt = safeContext
          ? `Reference Learning Context:\n${safeContext}\n\nStudent Request:\n${question.trim()}`
          : question.trim();

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: prompt,
          config: {
            systemInstruction,
          },
        });

        res.json({
          answer: response.text || 'No response generated.',
          model: 'gemini-3.5-flash',
          disclaimer:
            'AI-generated educational guidance only. Always verify technical limits and procedures against the current approved AMM and training syllabus.',
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to reach AI Study Assistant.';
        console.error('AI Tutor Error:', message);
        res.status(500).json({
          error: isProd
            ? 'Unable to process AI request at this time.'
            : message,
        });
      }
    }
  );

  app.post(
    '/api/ai/weakness-insights',
    requireAuth,
    aiRateLimiter,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const {
          studentName = 'Student',
          topicMetrics = [],
          availableChapters = [],
        } = (req.body || {}) as {
          studentName?: unknown;
          topicMetrics?: Array<{
            topic: string;
            quizAccuracy: number;
            quizAttempts: number;
            problemAccuracy: number;
            problemAttempts: number;
            combinedAccuracy: number;
          }>;
          availableChapters?: Array<{ id: string; title: string; category: string }>;
        };

        if (!Array.isArray(topicMetrics) || topicMetrics.length === 0) {
          res.status(400).json({ error: 'Performance metrics are required for weakness analysis.' });
          return;
        }
        if (topicMetrics.length > 30) {
          res.status(400).json({ error: 'Too many topic metric entries submitted.' });
          return;
        }

        const safeStudentName =
          typeof studentName === 'string' && studentName.trim()
            ? studentName.trim().slice(0, 120)
            : 'Student';
        const safeChapters = Array.isArray(availableChapters)
          ? availableChapters.slice(0, 40)
          : [];

        const ai = getAiClient();

        const prompt = [
          `Analyze the academic performance metrics for ${safeStudentName} in Aircraft Maintenance Engineering.`,
          'Metrics per topic (quiz accuracy %, problem-solving accuracy %, attempt counts):',
          JSON.stringify(topicMetrics, null, 2),
          'Available academy chapters:',
          JSON.stringify(safeChapters, null, 2),
          'Identify the strongest areas, the highest-priority knowledge gaps (lowest accuracy or low attempts with errors), specific chapters to review from the available chapters list, and 3 targeted remedial exercises (each with a concrete engineering question, 4 concise choices, correctIndex 0-3, and step-by-step explanation).',
          'Keep everything grounded in real aircraft engineering education without inventing regulatory rules.',
        ].join('\n\n');

        const response = await ai.models.generateContent({
          model: 'gemini-3.5-flash',
          contents: prompt,
          config: {
            systemInstruction:
              'You are an Aircraft Engineering Academic Diagnostic Engine. Output strictly valid JSON matching the requested schema.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                headlineSummary: {
                  type: Type.STRING,
                  description:
                    'Concise 1-2 sentence diagnostic summary comparing strong topics vs weak topics.',
                },
                strengths: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                priorityGaps: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      topic: { type: Type.STRING },
                      severity: { type: Type.STRING, description: 'Critical | Moderate | Monitor' },
                      diagnosis: { type: Type.STRING },
                      recommendedChapterId: { type: Type.STRING },
                      recommendedChapterTitle: { type: Type.STRING },
                      studyAction: { type: Type.STRING },
                    },
                  },
                },
                remedialExercises: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      topic: { type: Type.STRING },
                      question: { type: Type.STRING },
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      correctIndex: { type: Type.INTEGER },
                      explanation: { type: Type.STRING },
                    },
                  },
                },
              },
            },
          },
        });

        const rawText = (response.text || '{}').trim();
        const parsed = JSON.parse(rawText);
        res.json(parsed);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to generate AI weakness insights.';
        console.error('Weakness Insights Error:', message);
        res.status(500).json({
          error: isProd
            ? 'Unable to generate diagnostic insights at this time.'
            : message,
        });
      }
    }
  );

  app.use('/api', (req: Request, res: Response) => {
    res.status(404).json({
      error: `API route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  app.use(
    '/api',
    (err: unknown, _req: Request, res: Response, next: NextFunction) => {
      if (res.headersSent) {
        next(err);
        return;
      }

      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status?: unknown }).status === 'number'
          ? (err as { status: number }).status
          : typeof err === 'object' &&
              err !== null &&
              'statusCode' in err &&
              typeof (err as { statusCode?: unknown }).statusCode === 'number'
            ? (err as { statusCode: number }).statusCode
            : 500;
      const safeStatus = status >= 400 && status < 600 ? status : 500;
      const isClientError = safeStatus >= 400 && safeStatus < 500;
      const rawMessage = err instanceof Error ? err.message : 'Unexpected server error.';

      res.status(safeStatus).json({
        error:
          isClientError && safeStatus === 400
            ? 'Invalid JSON request payload.'
            : isProd && !isClientError
              ? 'Unable to process API request at this time.'
              : rawMessage,
      });
    }
  );

  return app;
}

async function startServer() {
  try {
    getFirebaseAdminApp();
  } catch (err) {
    console.error(
      'Firebase Admin initialization warning:',
      err instanceof Error ? err.message : String(err)
    );
  }

  const app = createBaseApp();
  const PORT = Number(process.env.PORT) || 3000;
  const distPath = path.resolve(__dirname, 'dist');
  const hasDistBuild = fs.existsSync(path.join(distPath, 'index.html'));
  const lifecycleEvent = process.env.npm_lifecycle_event;

  const useProductionStatic =
    process.env.NODE_ENV === 'production' ||
    lifecycleEvent === 'start' ||
    (!process.env.NODE_ENV && hasDistBuild);

  const mountStaticDist = () => {
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    } else {
      console.warn('Production dist/ directory not found; serving API endpoints only.');
      app.get('/', (_req, res) => {
        res.status(200).json({ ok: true, service: 'aerolearn-api' });
      });
    }
  };

  const httpServer = http.createServer(app);

  if (!useProductionStatic) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          ws: { server: httpServer },
        },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch (err) {
      console.warn(
        'Vite dev middleware unavailable, falling back to built dist/ assets:',
        err instanceof Error ? err.message : String(err)
      );
      mountStaticDist();
    }
  } else {
    mountStaticDist();
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`AEROLEARN server running on http://0.0.0.0:${PORT}`);
  });
}

if (process.env.AEROLEARN_NO_LISTEN !== '1') {
  startServer().catch((err) => {
    console.error('Server failed to start:', err);
    process.exit(1);
  });
}
