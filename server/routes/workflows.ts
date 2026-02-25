import { Router, Request, Response } from 'express';
import { z } from 'zod';
import Workflow from '../models/Workflow';
import AgentLog from '../models/AgentLog';
import GitHubPR from '../models/GitHubPR';
import { asyncHandler } from '../middleware/errorHandler';
import { validateUserInput } from '../utils/sanitization';
import { createLogger } from '../utils/logger';

const router = Router();
const logger = createLogger('WorkflowRoutes');

// Validation schemas
const CreateWorkflowSchema = z.object({
  body: z.object({
    name: z.string().min(3).max(100),
    description: z.string().min(10).max(500),
    agents: z.array(z.enum(['research', 'code', 'review'])).min(1).max(3),
    input: z.object({
      description: z.string().min(10),
      requirements: z.array(z.string()).optional(),
      constraints: z.array(z.string()).optional(),
      feature: z.string().optional(),
    }),
    mode: z.enum(['sequential', 'parallel']).optional().default('sequential'),
  }),
});

/**
 * GET /api/workflows - List all workflows
 */
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const { status, limit = 20, skip = 0 } = req.query;

    const filter: any = {};
    if (status) {
      filter.status = status;
    }

    const workflows = await Workflow.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .skip(Number(skip))
      .lean();

    const total = await Workflow.countDocuments(filter);

    res.json({
      success: true,
      data: workflows,
      pagination: {
        total,
        limit: Number(limit),
        skip: Number(skip),
      },
    });
  })
);

/**
 * GET /api/workflows/:id - Get a single workflow
 */
router.get(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const workflow = await Workflow.findById(req.params.id).lean();

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Workflow not found',
      });
    }

    res.json({
      success: true,
      data: workflow,
    });
  })
);

/**
 * POST /api/workflows - Create and execute a workflow
 */
router.post(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    // Validate request body
    const validated = CreateWorkflowSchema.parse({ body: req.query });
    const userInput = validateUserInput(validated.body.input);

    // Note: In production, this would be handled by a separate service
    // For now, we'll return a mock response
    logger.info('Workflow creation requested', {
      name: validated.body.name,
      agents: validated.body.agents,
    });

    res.status(202).json({
      success: true,
      message: 'Workflow accepted for execution',
      data: {
        workflowId: 'pending',
        status: 'pending',
        estimatedDuration: '2-5 minutes',
      },
    });
  })
);

/**
 * GET /api/workflows/:id/logs - Get workflow logs
 */
router.get(
  '/:id/logs',
  asyncHandler(async (req: Request, res: Response) => {
    const logs = await AgentLog.find({ workflowId: req.params.id })
      .sort({ createdAt: 1 })
      .lean();

    res.json({
      success: true,
      data: logs,
    });
  })
);

/**
 * GET /api/workflows/:id/pr - Get workflow PR details
 */
router.get(
  '/:id/pr',
  asyncHandler(async (req: Request, res: Response) => {
    const pr = await GitHubPR.findOne({ workflowId: req.params.id }).lean();

    if (!pr) {
      return res.status(404).json({
        success: false,
        message: 'PR not found for this workflow',
      });
    }

    res.json({
      success: true,
      data: pr,
    });
  })
);

/**
 * DELETE /api/workflows/:id - Delete a workflow
 */
router.delete(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const workflow = await Workflow.findByIdAndDelete(req.params.id);

    if (!workflow) {
      return res.status(404).json({
        success: false,
        message: 'Workflow not found',
      });
    }

    // Also delete associated logs
    await AgentLog.deleteMany({ workflowId: req.params.id });
    await GitHubPR.deleteMany({ workflowId: req.params.id });

    res.json({
      success: true,
      message: 'Workflow deleted successfully',
    });
  })
);

/**
 * GET /api/stats - Get workflow statistics
 */
router.get(
  '/stats/summary',
  asyncHandler(async (req: Request, res: Response) => {
    const stats = await Workflow.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          avgDuration: { $avg: '$updatedAt' },
        },
      },
    ]);

    const total = await Workflow.countDocuments();
    const recent = await Workflow.find().sort({ createdAt: -1 }).limit(5).lean();

    res.json({
      success: true,
      data: {
        total,
        byStatus: stats.reduce((acc: any, s: any) => {
          acc[s._id] = s.count;
          return acc;
        }, {}),
        recent,
      },
    });
  })
);

export default router;
