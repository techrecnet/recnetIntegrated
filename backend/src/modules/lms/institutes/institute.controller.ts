import { Request, Response } from 'express';
import { Institute, Batch, User } from '../../../db/index.js';
import { logger } from '../../../utils/logger.js';

export class InstituteController {
  /**
   * GET /api/v1/institutes - Get all institutes
   */
  static async getAll(req: Request, res: Response) {
    try {
      const { page = 1, limit = 10, search } = req.query;
      const skip = ((Number(page) - 1) * Number(limit)) || 0;

      const query: any = {};
      if (search) {
        query.name = { $regex: search, $options: 'i' };
      }

      const [institutes, total] = await Promise.all([
        Institute.find(query)
          .skip(skip)
          .limit(Number(limit))
          .sort({ createdAt: -1 }),
        Institute.countDocuments(query)
      ]);

      return res.json({
        success: true,
        data: institutes,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error: any) {
      logger.error('Get institutes error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch institutes',
        error: error.message
      });
    }
  }

  /**
   * GET /api/v1/institutes/:id - Get institute by ID
   */
  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const institute = await Institute.findById(id).populate(['admin', 'mentors', 'courses']);

      if (!institute) {
        return res.status(404).json({
          success: false,
          message: 'Institute not found'
        });
      }

      // Get additional stats
      const batchCount = await Batch.countDocuments({ instituteId: id });

      return res.json({
        success: true,
        data: {
          ...institute.toObject(),
          batchCount
        }
      });
    } catch (error: any) {
      logger.error('Get institute by ID error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch institute',
        error: error.message
      });
    }
  }

  /**
   * POST /api/v1/institutes - Create new institute (admin only)
   */
  static async create(req: Request, res: Response) {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Only admins can create institutes'
        });
      }

      const { name, logoUrl, address, state, city, type, phone, email, website } = req.body;

      if (!name || !email) {
        return res.status(400).json({
          success: false,
          message: 'Name and email are required'
        });
      }

      // Check if institute already exists
      const existing = await Institute.findOne({ name });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'Institute with this name already exists'
        });
      }

      const institute = new Institute({
        name,
        logoUrl,
        address,
        state,
        city,
        type,
        phone,
        email,
        website,
        admin: req.user?.userId,
        isActive: true
      });

      await institute.save();

      logger.info(`Institute created: ${name} by ${req.user?.userId}`);

      return res.status(201).json({
        success: true,
        message: 'Institute created successfully',
        data: institute
      });
    } catch (error: any) {
      logger.error('Create institute error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to create institute',
        error: error.message
      });
    }
  }

  /**
   * PUT /api/v1/institutes/:id - Update institute
   */
  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const institute = await Institute.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true
      });

      if (!institute) {
        return res.status(404).json({
          success: false,
          message: 'Institute not found'
        });
      }

      logger.info(`Institute updated: ${id}`);

      return res.json({
        success: true,
        message: 'Institute updated successfully',
        data: institute
      });
    } catch (error: any) {
      logger.error('Update institute error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to update institute',
        error: error.message
      });
    }
  }

  /**
   * DELETE /api/v1/institutes/:id - Delete institute (admin only)
   */
  static async delete(req: Request, res: Response) {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Only admins can delete institutes'
        });
      }

      const { id } = req.params;

      const institute = await Institute.findByIdAndDelete(id);

      if (!institute) {
        return res.status(404).json({
          success: false,
          message: 'Institute not found'
        });
      }

      logger.info(`Institute deleted: ${id}`);

      return res.json({
        success: true,
        message: 'Institute deleted successfully'
      });
    } catch (error: any) {
      logger.error('Delete institute error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to delete institute',
        error: error.message
      });
    }
  }
}

export default InstituteController;
