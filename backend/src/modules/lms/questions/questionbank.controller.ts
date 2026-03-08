import { Request, Response } from 'express';
import { QuestionBank } from '../../../db/models/lms/QuestionBank.js';

export class QuestionBankController {
  /**
   * Get all questions with optional filters
   */
  static async getAll(req: Request, res: Response) {
    try {
      const { courseId, type, level, keyword } = req.query;
      const filter: any = {};
      
      if (courseId) filter.courseId = courseId;
      if (type) filter.type = type;
      if (level) filter.level = level;
      if (keyword) filter.keywords = { $in: [keyword] };

      const questions = await QuestionBank.find(filter)
        .populate('courseId', 'title')
        .sort({ createdAt: -1 });
      
      res.json(questions);
    } catch (error: any) {
      res.status(500).json({ 
        success: false,
        message: 'Failed to fetch questions',
        error: error.message 
      });
    }
  }

  /**
   * Get question by ID
   */
  static async getById(req: Request, res: Response) {
    try {
      const question = await QuestionBank.findById(req.params.id)
        .populate('courseId', 'title');
      
      if (!question) {
        return res.status(404).json({ 
          success: false,
          message: 'Question not found' 
        });
      }
      
      res.json(question);
    } catch (error: any) {
      res.status(500).json({ 
        success: false,
        message: 'Failed to fetch question',
        error: error.message 
      });
    }
  }

  /**
   * Create new question
   */
  static async create(req: Request, res: Response) {
    try {
      const question = await QuestionBank.create(req.body);
      const populated = await QuestionBank.findById(question._id)
        .populate('courseId', 'title');
      
      res.status(201).json(populated);
    } catch (error: any) {
      res.status(400).json({ 
        success: false,
        message: 'Failed to create question',
        error: error.message 
      });
    }
  }

  /**
   * Update question
   */
  static async update(req: Request, res: Response) {
    try {
      const question = await QuestionBank.findByIdAndUpdate(
        req.params.id,
        req.body,
        { new: true, runValidators: true }
      ).populate('courseId', 'title');
      
      if (!question) {
        return res.status(404).json({ 
          success: false,
          message: 'Question not found' 
        });
      }
      
      res.json(question);
    } catch (error: any) {
      res.status(400).json({ 
        success: false,
        message: 'Failed to update question',
        error: error.message 
      });
    }
  }

  /**
   * Delete question
   */
  static async delete(req: Request, res: Response) {
    try {
      const question = await QuestionBank.findByIdAndDelete(req.params.id);
      
      if (!question) {
        return res.status(404).json({ 
          success: false,
          message: 'Question not found' 
        });
      }
      
      res.json({ 
        success: true,
        message: 'Question deleted successfully' 
      });
    } catch (error: any) {
      res.status(500).json({ 
        success: false,
        message: 'Failed to delete question',
        error: error.message 
      });
    }
  }
}
