import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';

import { apiLimiter, workflowLimiter } from './middleware/rateLimit';
import { errorHandler, notFound } from './middleware/errorHandler';
import { sanitizeBody } from './middleware/validation';

import workflowRoutes from './routes/workflows';
import healthRoutes from './routes/health';

import { ResearchAgent } from './agents/ResearchAgent';
import { CodeAgent } from './agents/CodeAgent';
import { ReviewAgent } from './agents/ReviewAgent';
import { WorkflowEngine } from './services/WorkflowEngine';
import { GitHubService } from './utils/github';
import { createLogger } from './utils/logger';

dotenv.config();

const logger = createLogger('Server');

class Server {
  private app: Application;
  private httpServer: any;
  private io: SocketIOServer;
  private workflowEngine: WorkflowEngine;

  constructor() {
    this.app = express();
    this.httpServer = createServer(this.app);
    this.io = new SocketIOServer(this.httpServer, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        methods: ['GET', 'POST'],
      },
    });

    this.initializeServices();
    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeErrorHandling();
    this.initializeSocketIO();
  }

  private initializeServices(): void {
    // Initialize agents
    const agents = new Map<string, ResearchAgent | CodeAgent | ReviewAgent>();

    if (process.env.OPENAI_API_KEY) {
      agents.set('research', new ResearchAgent({
        name: 'Research',
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_MODEL || 'gpt-4',
      }));

      agents.set('code', new CodeAgent({
        name: 'Code',
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_MODEL || 'gpt-4',
      }));

      agents.set('review', new ReviewAgent({
        name: 'Review',
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_MODEL || 'gpt-4',
      }));

      logger.info('AI agents initialized');
    } else {
      logger.warn('OPENAI_API_KEY not set, AI agents will not function');
    }

    // Initialize workflow engine
    this.workflowEngine = new WorkflowEngine(agents);

    // Initialize GitHub service if credentials are provided
    if (process.env.GITHUB_TOKEN && process.env.GITHUB_OWNER && process.env.GITHUB_REPO) {
      const githubService = new GitHubService(
        process.env.GITHUB_TOKEN,
        process.env.GITHUB_OWNER,
        process.env.GITHUB_REPO
      );
      this.workflowEngine.setGitHubService(githubService);
      logger.info('GitHub service initialized');
    }
  }

  private initializeMiddleware(): void {
    // Security
    this.app.use(helmet());
    this.app.use(cors({
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      credentials: true,
    }));

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Sanitization
    this.app.use(sanitizeBody);

    // Rate limiting
    this.app.use('/api/', apiLimiter);
    this.app.use('/api/workflows', workflowLimiter);

    // Request logging
    this.app.use((req, res, next) => {
      logger.info(`${req.method} ${req.path}`, {
        ip: req.ip,
        userAgent: req.get('user-agent'),
      });
      next();
    });
  }

  private initializeRoutes(): void {
    // Health check
    this.app.use('/health', healthRoutes);

    // API routes
    this.app.use('/api/workflows', workflowRoutes);

    // Workflow execution endpoint (separate from CRUD)
    this.app.post('/api/execute', async (req, res, next) => {
      try {
        const { name, description, agents, input, mode } = req.body;

        logger.info('Executing workflow', { name, agents, mode });

        // Start workflow execution in background
        this.executeWorkflowAsync({
          name,
          description,
          agents,
          input,
          mode: mode || 'sequential',
        });

        res.status(202).json({
          success: true,
          message: 'Workflow execution started',
          data: {
            status: 'running',
          },
        });
      } catch (error) {
        next(error);
      }
    });

    // Demo endpoint
    this.app.post('/api/demo', async (req, res, next) => {
      try {
        logger.info('Running demo workflow');

        // Start demo workflow in background
        this.executeDemoWorkflow();

        res.status(202).json({
          success: true,
          message: 'Demo workflow started',
          data: {
            status: 'running',
            estimatedDuration: '2-5 minutes',
          },
        });
      } catch (error) {
        next(error);
      }
    });
  }

  private initializeErrorHandling(): void {
    this.app.use(notFound);
    this.app.use(errorHandler);
  }

  private initializeSocketIO(): void {
    this.io.on('connection', (socket) => {
      logger.info('Client connected', { socketId: socket.id });

      socket.on('disconnect', () => {
        logger.info('Client disconnected', { socketId: socket.id });
      });

      socket.on('subscribe:workflow', (workflowId: string) => {
        socket.join(`workflow:${workflowId}`);
        logger.info('Client subscribed to workflow', { workflowId, socketId: socket.id });
      });
    });
  }

  private async executeWorkflowAsync(config: any): Promise<void> {
    try {
      const result = await this.workflowEngine.executeSequential(config);

      // Broadcast result to subscribed clients
      this.io.to(`workflow:${result.workflowId}`).emit('workflow:completed', result);

      logger.info('Workflow completed', result);
    } catch (error) {
      logger.error('Workflow execution failed', { error });
      this.io.emit('workflow:failed', { error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }

  private async executeDemoWorkflow(): Promise<void> {
    try {
      const config = {
        name: 'Demo: User Management API',
        description: 'Create a REST API for user management with JWT authentication',
        agents: ['research', 'code', 'review'],
        input: {
          description: 'Build a REST API for user management with JWT authentication',
          requirements: [
            'User registration and login',
            'JWT token-based authentication',
            'CRUD operations for users',
            'Input validation with Zod',
            'Rate limiting',
            'Error handling',
          ],
          constraints: [
            'Use TypeScript',
            'Use Express.js',
            'Use MongoDB',
            'Security-first approach',
          ],
          feature: 'User management REST API with JWT auth',
        },
        mode: 'sequential',
      };

      const result = await this.workflowEngine.executeSequential(config);

      // Broadcast result to all clients
      this.io.emit('demo:completed', result);

      logger.info('Demo workflow completed', result);
    } catch (error) {
      logger.error('Demo workflow execution failed', { error });
      this.io.emit('demo:failed', { error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }

  private async connectDatabase(): Promise<void> {
    try {
      const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/ooca-portfolio';
      await mongoose.connect(mongoUri);
      logger.info('Connected to MongoDB');
    } catch (error) {
      logger.error('Failed to connect to MongoDB', { error });
      throw error;
    }
  }

  public async start(port: number = 3001): Promise<void> {
    try {
      await this.connectDatabase();

      this.httpServer.listen(port, () => {
        logger.info(`Server running on port ${port}`);
        logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
        logger.info(`WebSocket server ready`);
      });
    } catch (error) {
      logger.error('Failed to start server', { error });
      process.exit(1);
    }
  }
}

export default Server;
