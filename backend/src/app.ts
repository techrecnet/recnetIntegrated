import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import express, { Express, Request, Response, NextFunction, RequestHandler } from 'express';
import { createServer } from 'http';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import { appConfig } from './config/app.config.js';
import { connectDatabase } from './db/connection.js';
import { logger } from './utils/logger.js';
import { authMiddleware, requireRole, rateLimit, errorHandler } from './middleware/auth.middleware.js';
import { typeDefs } from './graphql/schema.graphql.js';
import { resolvers } from './graphql/resolvers.js';
import { storageService } from './services/storage.service.js';
import { socketService } from './services/socket.service.js';
import { GraphQLContext } from './graphql/resolvers.js';
import { seedDatabase } from './db/seed.js';
import { reportService } from './modules/reports/index.js';
import * as XLSX from 'xlsx';
import apiRoutes from './modules/index.js';
import { startExamAutoSubmitScheduler } from './services/exam-auto-submit.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export async function createApp(): Promise<Express> {
  const app = express();

  const normalizeOrigin = (value: string) => value.trim().replace(/\/$/, '');
  const extraCorsOrigins = (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const allowedOrigins = new Set(
    [
      appConfig.frontendUrl,
      'https://test.recnetai.in',
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:5175',
      ...extraCorsOrigins,
    ].map(normalizeOrigin),
  );

  // Respect reverse proxies (required for accurate req.ip in production)
  app.set('trust proxy', 1);

  // Middleware
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  // CORS
  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestOrigin = req.headers.origin;

    if (requestOrigin && allowedOrigins.has(normalizeOrigin(requestOrigin))) {
      res.header('Access-Control-Allow-Origin', requestOrigin);
      res.header('Access-Control-Allow-Credentials', 'true');
    }

    res.header('Vary', 'Origin');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');

    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
    } else {
      next();
    }
  });

  // Static files for uploads
  app.use('/uploads', express.static(appConfig.upload.path));

  // Health check
  app.get('/health', (req: Request, res: Response) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
  });

  // Global rate limiting (after static/health routes)
  app.use(rateLimit(3000, 15 * 60 * 1000)); // 3000 requests per 15 minutes per user/IP

  // File upload endpoint
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: appConfig.upload.maxFileSize },
    fileFilter: (req, file, cb) => {
      if (appConfig.upload.allowedMimes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Invalid file type'));
      }
    },
  });

  // Cast multer middleware to local Express RequestHandler to tolerate duplicated @types/express trees in CI/server installs.
  const uploadSingleFile = upload.single('file') as unknown as RequestHandler;

  app.post('/api/upload', authMiddleware, uploadSingleFile, async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        res.status(400).json({ error: 'No file provided' });
        return;
      }

      const filename = await storageService.upload(req.file);
      const url = storageService.getUrl(filename);

      res.json({ success: true, filename, url });
    } catch (error) {
      logger.error('File upload error', error);
      res.status(500).json({ error: 'File upload failed' });
    }
  });

  app.get(
    '/api/reports/test/:testId/export',
    authMiddleware,
    requireRole('admin', 'mentor'),
    async (req: Request, res: Response) => {
      try {
        const { testId } = req.params;
        if (!testId) {
          res.status(400).json({ error: 'Missing test id' });
          return;
        }

        const report = await reportService.getTestReport(testId);

        const summaryRows = [
          ['Test ID', report.testId],
          ['Total Attempts', report.totalAttempts],
          ['Submitted Attempts', report.submittedAttempts],
          ['Total Marks', report.totalMarks],
          ['Average Score', report.averageScore],
          ['Highest Score', report.highestScore],
          ['Lowest Score', report.lowestScore],
          ['Average Time (sec)', report.averageTimeSeconds]
        ];

        const sectionRows = [
          [
            'Section',
            'Total Questions',
            'Attempted',
            'Correct',
            'Wrong',
            'Unattempted',
            'Score Obtained',
            'Total Marks',
            'Percentage'
          ],
          ...(report.sectionPerformance?.map((section: any) => [
            section.sectionTitle,
            section.totalQuestions,
            section.attempted,
            section.correct,
            section.wrong,
            section.unattempted,
            section.scoreObtained,
            section.totalMarks,
            section.percentage
          ]) || [])
        ];

        const questionRows = [
          ['Question', 'Attempts', 'Correct', 'Wrong', 'Unattempted'],
          ...(report.questionStats?.map((question: any) => [
            question.title,
            question.attempts,
            question.correct,
            question.wrong,
            question.unattempted
          ]) || [])
        ];

        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(summaryRows), 'Summary');
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(sectionRows), 'Sections');
        XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(questionRows), 'Questions');

        const output = XLSX.write(workbook, { bookType: 'xlsx', type: 'buffer' });
        res.setHeader(
          'Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );
        res.setHeader('Content-Disposition', `attachment; filename="test-report-${testId}.xlsx"`);
        res.status(200).send(output);
      } catch (error) {
        logger.error('Report export failed', error);
        res.status(500).json({ error: 'Failed to export report' });
      }
    }
  );

  // REST API Routes (before GraphQL)
  app.use('/api/v1', apiRoutes);

  // Apollo Server setup
  const apolloServer = new ApolloServer<GraphQLContext>({
    typeDefs,
    resolvers,
    introspection: appConfig.isDevelopment,
  });

  await apolloServer.start();

  app.use(
    '/graphql',
    expressMiddleware(apolloServer, {
      context: async ({ req }): Promise<GraphQLContext> => {
        const context: GraphQLContext = {};

        // Helper function to get cookie value
        const getCookieValue = (key: string): string | undefined => {
          const cookieHeader = req.headers.cookie;
          if (!cookieHeader) return undefined;
          const cookies = cookieHeader.split(';').map((part) => part.trim());
          const cookie = cookies.find((entry) => entry.startsWith(`${key}=`));
          if (!cookie) return undefined;
          return decodeURIComponent(cookie.substring(key.length + 1));
        };

        // Try to get token from multiple sources in order of priority:
        // 1. Authorization header (Bearer token)
        // 2. accessToken cookie
        let token: string | undefined;
        
        const authHeader = req.headers.authorization;
        if (authHeader?.startsWith('Bearer ')) {
          token = authHeader.substring(7);
        } else {
          token = getCookieValue('accessToken');
        }

        // Verify token and populate context.user
        if (token) {
          try {
            const { authService } = await import('./services/auth.service.js');
            const user = authService.verifyAccessToken(token);
            if (user) {
              // Handle both token formats: id (from modules/auth) and userId (from services/auth)
              const userId = (user as any).userId || (user as any).id;
              context.user = {
                userId,
                email: user.email,
                role: user.role
              };
              logger.info(`GraphQL context user set: ${userId} (${user.role})`);
            }
          } catch (error) {
            logger.error('Access token verification failed', error);
          }
        }

        return context;
      },
    }),
  );

  // Error handling
  app.use(errorHandler);

  // 404 handler
  app.use((req: Request, res: Response) => {
    res.status(404).json({ error: 'Not found' });
  });

  return app;
}

export async function startServer(): Promise<void> {
  try {
    // Connect to database
    await connectDatabase();
    logger.info('Database connected');

    // Auto-seed database with dummy users if needed
    const { User } = await import('./db/models/lms/User.js');
    const adminExists = await User.findOne({ email: 'admin@recnet.com' });
    if (!adminExists) {
      logger.info('Seeding database with dummy users...');
      await seedDatabase();
    }

    // Create Express app
    const app = await createApp();
    logger.info('Express app created');

    // Start server
    const port = appConfig.serverPort;
    const httpServer = createServer(app);
    socketService.init(httpServer);
  // Start exam auto-submit scheduler (handles students who close browser mid-exam)
  startExamAutoSubmitScheduler();

  httpServer.listen(port, () => {
      logger.info(`Server running on ${appConfig.baseAppUrl}`);
      logger.info(`GraphQL endpoint: ${appConfig.baseAppUrl}/graphql`);
    });
  } catch (error) {
    logger.error('Failed to start server', error);
    process.exit(1);
  }
}
