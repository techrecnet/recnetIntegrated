import { Request, Response } from 'express';
import { Course } from '../../../db/index.js';
import { logger } from '../../../utils/logger.js';

export class CourseController {
  /**
   * GET /api/v1/courses - Get all courses
   */
  static async getAll(req: Request, res: Response) {
    try {
      const { page = 1, limit = 10, search } = req.query;
      const skip = ((Number(page) - 1) * Number(limit)) || 0;

      const query: any = {};
      if (search) {
        query.title = { $regex: search, $options: 'i' };
      }

      const [courses, total] = await Promise.all([
        Course.find(query)
          .populate('sections')
          .skip(skip)
          .limit(Number(limit))
          .sort({ createdAt: -1 }),
        Course.countDocuments(query)
      ]);

      return res.json({
        success: true,
        data: courses,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error: any) {
      logger.error('Get courses error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch courses',
        error: error.message
      });
    }
  }

  /**
   * GET /api/v1/courses/:id - Get course by ID
   */
  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const course = await Course.findById(id).populate({
        path: 'sections',
        populate: { path: 'topics' }
      });

      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Course not found'
        });
      }

      return res.json({
        success: true,
        data: course
      });
    } catch (error: any) {
      logger.error('Get course by ID error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch course',
        error: error.message
      });
    }
  }

  /**
   * POST /api/v1/courses - Create new course
   */
  static async create(req: Request, res: Response) {
    try {
      const { title, description, imageUrl, duration, prerequisites } = req.body;

      if (!title) {
        return res.status(400).json({
          success: false,
          message: 'Title is required'
        });
      }

      const course = new Course({
        title,
        description,
        imageUrl,
        duration,
        prerequisites,
        isLockedSequentially: false
      });

      await course.save();

      logger.info(`Course created: ${title}`);

      return res.status(201).json({
        success: true,
        message: 'Course created successfully',
        data: course
      });
    } catch (error: any) {
      logger.error('Create course error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to create course',
        error: error.message
      });
    }
  }

  /**
   * PUT /api/v1/courses/:id - Update course
   */
  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const course = await Course.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true
      }).populate('sections');

      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Course not found'
        });
      }

      logger.info(`Course updated: ${id}`);

      return res.json({
        success: true,
        message: 'Course updated successfully',
        data: course
      });
    } catch (error: any) {
      logger.error('Update course error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to update course',
        error: error.message
      });
    }
  }

  /**
   * DELETE /api/v1/courses/:id - Delete course
   */
  static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const course = await Course.findByIdAndDelete(id);

      if (!course) {
        return res.status(404).json({
          success: false,
          message: 'Course not found'
        });
      }

      logger.info(`Course deleted: ${id}`);

      return res.json({
        success: true,
        message: 'Course deleted successfully'
      });
    } catch (error: any) {
      logger.error('Delete course error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to delete course',
        error: error.message
      });
    }
  }
}

export default CourseController;
