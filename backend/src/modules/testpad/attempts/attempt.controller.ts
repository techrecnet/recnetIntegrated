import { Request, Response } from 'express';
import { Attempt, Test } from '../../../db/index.js';
import { logger } from '../../../utils/logger.js';
import type { ITokenPayload } from '../../../services/auth.service.js';

export interface AuthRequest extends Request {
  user?: ITokenPayload;
}

export class AttemptController {
  /**
   * GET /api/v1/attempts - Get all attempts (with filters)
   */
  static async getAll(req: AuthRequest, res: Response) {
    try {
      const { page = 1, limit = 10, testId, studentId, status } = req.query;
      const skip = ((Number(page) - 1) * Number(limit)) || 0;

      const query: any = {};
      if (testId) query.testId = testId;
      if (studentId) query.studentId = studentId;
      if (status) query.status = status;

      const [attempts, total] = await Promise.all([
        Attempt.find(query)
          .populate(['testId', 'studentId'])
          .skip(skip)
          .limit(Number(limit))
          .sort({ createdAt: -1 }),
        Attempt.countDocuments(query)
      ]);

      return res.json({
        success: true,
        data: attempts,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error: any) {
      logger.error('Get attempts error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch attempts',
        error: error.message
      });
    }
  }

  /**
   * GET /api/v1/attempts/:id - Get attempt by ID
   */
  static async getById(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;

      const attempt = await Attempt.findById(id).populate(['testId', 'studentId']);

      if (!attempt) {
        return res.status(404).json({
          success: false,
          message: 'Attempt not found'
        });
      }

      return res.json({
        success: true,
        data: attempt
      });
    } catch (error: any) {
      logger.error('Get attempt by ID error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch attempt',
        error: error.message
      });
    }
  }

  /**
   * POST /api/v1/attempts/start - Start a new test attempt
   */
  static async startAttempt(req: AuthRequest, res: Response) {
    try {
      const { testId, batchId } = req.body;

      if (!testId) {
        return res.status(400).json({
          success: false,
          message: 'testId is required'
        });
      }

      // Verify test exists
      const test = await Test.findById(testId);
      if (!test) {
        return res.status(404).json({
          success: false,
          message: 'Test not found'
        });
      }

      // Check test availability (within time window)
      const now = new Date();
      if (test.startDateTime && new Date(test.startDateTime) > now) {
        return res.status(403).json({
          success: false,
          message: 'Test has not started yet'
        });
      }

      if (test.endDateTime && new Date(test.endDateTime) < now) {
        return res.status(403).json({
          success: false,
          message: 'Test has ended'
        });
      }

      // Check if student already has a submitted or in-progress attempt
      const existingAttempt = await Attempt.findOne({
        testId,
        studentId: req.user?.userId,
        status: { $in: ['submitted', 'in-progress'] }
      });

      if (existingAttempt) {
        if (existingAttempt.status === 'submitted') {
          return res.status(409).json({
            success: false,
            code: 'ALREADY_SUBMITTED',
            message: 'You have already submitted this test.',
            data: { attemptId: existingAttempt._id, submittedAt: existingAttempt.submittedAt }
          });
        }

        // Student has an in-progress attempt — check if their time has expired
        const durationSeconds = test.duration * 60;
        const deadline = new Date(existingAttempt.startedAt.getTime() + durationSeconds * 1000);
        const testEnd = test.endDateTime ? new Date(test.endDateTime) : null;
        const effectiveDeadline = testEnd && testEnd < deadline ? testEnd : deadline;

        if (now >= effectiveDeadline) {
          // Time has expired — auto-submit and block re-entry
          existingAttempt.status = 'submitted';
          existingAttempt.submittedAt = now;
          existingAttempt.activityLog.push({
            action: 'submit',
            timestamp: now,
            details: 'Auto-submitted on re-entry: exam time had expired'
          });
          await existingAttempt.save();

          return res.status(409).json({
            success: false,
            code: 'ALREADY_SUBMITTED',
            message: 'Your exam time has expired and the test has been automatically submitted.',
            data: { attemptId: existingAttempt._id, submittedAt: now }
          });
        }

        // Time has not expired — resume existing attempt
        logger.info(`Resuming in-progress attempt ${existingAttempt._id} for student ${req.user?.userId}`);
        return res.status(200).json({
          success: true,
          message: 'Resuming existing attempt',
          data: existingAttempt
        });
      }

      // Create a fresh attempt
      const attempt = new Attempt({
        testId,
        studentId: req.user?.userId,
        batchId,
        status: 'in-progress',
        startedAt: new Date(),
        answers: []
      });

      await attempt.save();

      logger.info(`Attempt started: ${attempt._id} for student ${req.user?.userId}`);

      return res.status(201).json({
        success: true,
        message: 'Attempt started',
        data: attempt
      });
    } catch (error: any) {
      logger.error('Start attempt error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to start attempt',
        error: error.message
      });
    }
  }

  /**
   * POST /api/v1/attempts/:id/submit - Submit test attempt
   */
  static async submitAttempt(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const { answers } = req.body;

      if (!answers) {
        return res.status(400).json({
          success: false,
          message: 'answers are required'
        });
      }

      const attempt = await Attempt.findById(id).populate('testId');

      if (!attempt) {
        return res.status(404).json({
          success: false,
          message: 'Attempt not found'
        });
      }

      if (attempt.status !== 'in-progress') {
        return res.status(400).json({
          success: false,
          message: 'Attempt is not in progress'
        });
      }

      // Update with answers and calculate score
      attempt.answers = answers;
      attempt.status = 'submitted';
      attempt.submittedAt = new Date();

      // Score calculation (basic - should be moved to service)
      let marksObtained = 0;
      for (const answer of answers) {
        if (answer.isCorrect) {
          marksObtained += answer.markValue || 1;
        }
      }
      attempt.marksObtained = marksObtained;

      await attempt.save();

      logger.info(`Attempt submitted: ${id}`);

      return res.json({
        success: true,
        message: 'Attempt submitted successfully',
        data: attempt
      });
    } catch (error: any) {
      logger.error('Submit attempt error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to submit attempt',
        error: error.message
      });
    }
  }

  /**
   * POST /api/v1/attempts/:id/save-answer - Save answer during attempt
   */
  static async saveAnswer(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const { questionId, answer, markValue } = req.body;

      if (!questionId || answer === undefined) {
        return res.status(400).json({
          success: false,
          message: 'questionId and answer are required'
        });
      }

      const attempt = await Attempt.findByIdAndUpdate(
        id,
        {
          $set: {
            'answers.$[elem].answer': answer,
            'answers.$[elem].markValue': markValue
          }
        },
        {
          arrayFilters: [{ 'elem.questionId': questionId }],
          new: true
        }
      );

      if (!attempt) {
        return res.status(404).json({
          success: false,
          message: 'Attempt not found'
        });
      }

      return res.json({
        success: true,
        message: 'Answer saved',
        data: attempt
      });
    } catch (error: any) {
      logger.error('Save answer error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to save answer',
        error: error.message
      });
    }
  }
}

export default AttemptController;
