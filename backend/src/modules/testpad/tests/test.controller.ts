import { Request, Response } from 'express';
import { Test, Attempt } from '../../../db/index.js';
import { logger } from '../../../utils/logger.js';
import type { ITokenPayload } from '../../../services/auth.service.js';

export interface AuthRequest extends Request {
  user?: ITokenPayload;
}

export class TestController {
  /**
   * GET /api/v1/tests - Get all tests
   */
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const { page = 1, limit = 10, search, batchId } = req.query;
      const skip = ((Number(page) - 1) * Number(limit)) || 0;

      const query: any = {};
      if (search) {
        query.title = { $regex: search, $options: 'i' };
      }
      if (batchId) {
        query.allowedBatchIds = batchId;
      }

      const [tests, total] = await Promise.all([
        Test.find(query)
          .skip(skip)
          .limit(Number(limit))
          .sort({ createdAt: -1 }),
        Test.countDocuments(query)
      ]);

      return res.json({
        success: true,
        data: tests,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error: any) {
      logger.error('Get tests error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch tests',
        error: error.message
      });
    }
  }

  /**
   * GET /api/v1/tests/:id - Get test by ID with sections
   */
  static async getById(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const test = await Test.findById(id).populate('sections');

      if (!test) {
        return res.status(404).json({
          success: false,
          message: 'Test not found'
        });
      }

      return res.json({
        success: true,
        data: test
      });
    } catch (error: any) {
      logger.error('Get test by ID error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch test',
        error: error.message
      });
    }
  }

  /**
   * POST /api/v1/tests - Create new test
   */
  static async create(req: AuthRequest, res: Response) {
    try {
      const {
        title,
        description,
        duration,
        startDateTime,
        endDateTime,
        allowedBatchIds,
        sections,
        settings
      } = req.body;

      if (!title || !duration) {
        return res.status(400).json({
          success: false,
          message: 'Title and duration are required'
        });
      }

      const test = new Test({
        title,
        description,
        duration,
        startDateTime,
        endDateTime,
        allowedBatchIds,
        sections,
        settings: settings || {
          enableFullscreenOnly: false,
          shuffleQuestions: false,
          showAnswerKey: false,
          allowPartialAttempts: false,
          shuffleOptions: false
        },
        createdBy: req.user?.userId
      });

      await test.save();

      logger.info(`Test created: ${title}`);

      return res.status(201).json({
        success: true,
        message: 'Test created successfully',
        data: test
      });
    } catch (error: any) {
      logger.error('Create test error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to create test',
        error: error.message
      });
    }
  }

  /**
   * PUT /api/v1/tests/:id - Update test
   */
  static async update(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const test = await Test.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true
      }).populate('sections');

      if (!test) {
        return res.status(404).json({
          success: false,
          message: 'Test not found'
        });
      }

      logger.info(`Test updated: ${id}`);

      return res.json({
        success: true,
        message: 'Test updated successfully',
        data: test
      });
    } catch (error: any) {
      logger.error('Update test error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to update test',
        error: error.message
      });
    }
  }

  /**
   * DELETE /api/v1/tests/:id - Delete test
   */
  static async delete(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const test = await Test.findByIdAndDelete(id);

      if (!test) {
        return res.status(404).json({
          success: false,
          message: 'Test not found'
        });
      }

      logger.info(`Test deleted: ${id}`);

      return res.json({
        success: true,
        message: 'Test deleted successfully'
      });
    } catch (error: any) {
      logger.error('Delete test error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to delete test',
        error: error.message
      });
    }
  }
}

export default TestController;
