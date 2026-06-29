import { Request, Response } from 'express';
import { Report, Attempt } from '../../../db/index.js';
import { logger } from '../../../utils/logger.js';

export class ReportController {
  /**
   * GET /api/v1/reports - Get all reports
   */
  static async getAll(req: Request, res: Response) {
    try {
      const { page = 1, limit = 10, testId, studentId, batchId } = req.query;
      const skip = ((Number(page) - 1) * Number(limit)) || 0;

      const query: any = {};
      if (testId) query.testId = testId;
      if (studentId) query.studentId = studentId;
      if (batchId) query.batchId = batchId;

      const [reports, total] = await Promise.all([
        Report.find(query)
          .populate(['testId', 'studentId', 'batchId'])
          .skip(skip)
          .limit(Number(limit))
          .sort({ createdAt: -1 }),
        Report.countDocuments(query)
      ]);

      return res.json({
        success: true,
        data: reports,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error: any) {
      logger.error('Get reports error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch reports',
        error: error.message
      });
    }
  }

  /**
   * GET /api/v1/reports/:id - Get report by ID
   */
  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const report = await Report.findById(id).populate(['testId', 'studentId', 'batchId']);

      if (!report) {
        return res.status(404).json({
          success: false,
          message: 'Report not found'
        });
      }

      return res.json({
        success: true,
        data: report
      });
    } catch (error: any) {
      logger.error('Get report by ID error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch report',
        error: error.message
      });
    }
  }

  /**
   * GET /api/v1/reports/student/:studentId - Get student reports
   */
  static async getStudentReports(req: Request, res: Response) {
    try {
      const { studentId } = req.params;
      const { page = 1, limit = 10 } = req.query;
      const skip = ((Number(page) - 1) * Number(limit)) || 0;

      const [reports, total] = await Promise.all([
        Report.find({ studentId })
          .populate(['testId', 'batchId'])
          .skip(skip)
          .limit(Number(limit))
          .sort({ createdAt: -1 }),
        Report.countDocuments({ studentId })
      ]);

      return res.json({
        success: true,
        data: reports,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error: any) {
      logger.error('Get student reports error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch student reports',
        error: error.message
      });
    }
  }

  /**
   * GET /api/v1/reports/test/:testId/analytics - Get test analytics
   */
  static async getTestAnalytics(req: Request, res: Response) {
    try {
      const { testId } = req.params;

      // Aggregate data from attempts
      const attempts = await Attempt.find({ testId, status: 'submitted' });

      if (attempts.length === 0) {
        return res.json({
          success: true,
          data: {
            totalAttempts: 0,
            averageScore: 0,
            passPercentage: 0,
            averageTime: 0,
            topicWisePerformance: [],
            difficultyWisePerformance: []
          }
        });
      }

      // Calculate metrics
      const totalMarks = attempts.reduce((sum: number, att: any) => sum + (att.marksObtained || 0), 0);
      const averageScore = totalMarks / attempts.length;

      // Time taken
      const times = attempts.map((att: any) => {
        if (att.startedAt && att.submittedAt) {
          return (new Date(att.submittedAt).getTime() - new Date(att.startedAt).getTime()) / 1000 / 60; // minutes
        }
        return 0;
      });
      const averageTime = times.reduce((a: number, b: number) => a + b, 0) / times.length;

      // Topic-wise performance (aggregate from answers)
      const topicPerformance: any = {};
      attempts.forEach((att: any) => {
        att.answers.forEach((ans: any) => {
          if (ans.topic) {
            if (!topicPerformance[ans.topic]) {
              topicPerformance[ans.topic] = { correct: 0, total: 0 };
            }
            topicPerformance[ans.topic].total++;
            if (ans.isCorrect) topicPerformance[ans.topic].correct++;
          }
        });
      });

      const topicWisePerformance = Object.entries(topicPerformance).map(([topic, data]: any) => ({
        topic,
        accuracy: (data.correct / data.total) * 100
      }));

      return res.json({
        success: true,
        data: {
          totalAttempts: attempts.length,
          averageScore: Math.round(averageScore * 100) / 100,
          passPercentage: Math.round(
            (attempts.filter((a: any) => a.marksObtained! > 40).length / attempts.length) * 100
          ),
          averageTime: Math.round(averageTime),
          topicWisePerformance,
          highestScore: Math.max(...attempts.map((a: any) => a.marksObtained || 0)),
          lowestScore: Math.min(...attempts.map((a: any) => a.marksObtained || 0))
        }
      });
    } catch (error: any) {
      logger.error('Get test analytics error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch analytics',
        error: error.message
      });
    }
  }
}

export default ReportController;
