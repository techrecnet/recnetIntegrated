import { Request, Response } from 'express';
import { Batch, User } from '../../../db/index.js';
import { logger } from '../../../utils/logger.js';

export class BatchController {
  static async getAll(req: Request, res: Response) {
    try {
      const { page = 1, limit = 10, search, instituteId } = req.query;
      const skip = ((Number(page) - 1) * Number(limit)) || 0;

      const query: any = {};
      if (search) {
        query.name = { $regex: search, $options: 'i' };
      }
      if (instituteId) {
        query.instituteId = instituteId;
      }

      const [batches, total] = await Promise.all([
        Batch.find(query)
          .populate(['mentor', 'students', 'courses'])
          .skip(skip)
          .limit(Number(limit))
          .sort({ createdAt: -1 }),
        Batch.countDocuments(query)
      ]);

      return res.json({
        success: true,
        data: batches,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error: any) {
      logger.error('Get batches error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch batches',
        error: error.message
      });
    }
  }

  /**
   * GET /api/v1/batches/:id - Get batch by ID
   */
  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const batch = await Batch.findById(id).populate(['mentor', 'students', 'courses']);

      if (!batch) {
        return res.status(404).json({
          success: false,
          message: 'Batch not found'
        });
      }

      return res.json({
        success: true,
        data: batch
      });
    } catch (error: any) {
      logger.error('Get batch by ID error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch batch',
        error: error.message
      });
    }
  }

  /**
   * POST /api/v1/batches - Create new batch
   */
  static async create(req: Request, res: Response) {
    try {
      const { name, code, startDate, endDate, mentor, instituteId, courses } = req.body;

      if (!name || !code || !startDate || !endDate) {
        return res.status(400).json({
          success: false,
          message: 'Name, code, startDate, and endDate are required'
        });
      }

      // Check if batch code already exists
      const existing = await Batch.findOne({ code });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'Batch with this code already exists'
        });
      }

      const batch = new Batch({
        name,
        code: code.toUpperCase(),
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        mentor,
        instituteId,
        courses,
        createdBy: req.user?.userId,
        isActive: true
      });

      await batch.save();

      logger.info(`Batch created: ${name} (${code})`);

      return res.status(201).json({
        success: true,
        message: 'Batch created successfully',
        data: batch
      });
    } catch (error: any) {
      logger.error('Create batch error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to create batch',
        error: error.message
      });
    }
  }

  /**
   * PUT /api/v1/batches/:id - Update batch
   */
  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const updateData = { ...req.body, updatedBy: req.user?.userId };

      // Keep user.batchIds in sync when students list is updated directly.
      if (Array.isArray(req.body?.students)) {
        const existingBatch = await Batch.findById(id).select('students');
        if (!existingBatch) {
          return res.status(404).json({
            success: false,
            message: 'Batch not found'
          });
        }

        const previousStudentIds = (existingBatch.students || []).map((studentId: any) => studentId.toString());
        const nextStudentIds = (req.body.students || []).map((studentId: any) => studentId.toString());

        const addedStudentIds = nextStudentIds.filter((studentId: string) => !previousStudentIds.includes(studentId));
        const removedStudentIds = previousStudentIds.filter((studentId: string) => !nextStudentIds.includes(studentId));

        if (addedStudentIds.length > 0) {
          await User.updateMany(
            { _id: { $in: addedStudentIds } },
            { $addToSet: { batchIds: id } }
          );
        }

        if (removedStudentIds.length > 0) {
          await User.updateMany(
            { _id: { $in: removedStudentIds } },
            { $pull: { batchIds: id } }
          );
        }
      }

      const batch = await Batch.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true
      }).populate(['mentor', 'students', 'courses']);

      if (!batch) {
        return res.status(404).json({
          success: false,
          message: 'Batch not found'
        });
      }

      logger.info(`Batch updated: ${id}`);

      return res.json({
        success: true,
        message: 'Batch updated successfully',
        data: batch
      });
    } catch (error: any) {
      logger.error('Update batch error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to update batch',
        error: error.message
      });
    }
  }

  /**
   * POST /api/v1/batches/:id/enroll - Enroll students in batch
   */
  static async enrollStudents(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { studentIds } = req.body;

      if (!studentIds || !Array.isArray(studentIds)) {
        return res.status(400).json({
          success: false,
          message: 'studentIds array is required'
        });
      }

      const normalizedStudentIds = Array.from(
        new Set(studentIds.map((studentId: any) => studentId.toString()))
      );

      const batch = await Batch.findByIdAndUpdate(
        id,
        { $addToSet: { students: { $each: normalizedStudentIds } } },
        { new: true }
      ).populate(['mentor', 'students', 'courses']);

      if (!batch) {
        return res.status(404).json({
          success: false,
          message: 'Batch not found'
        });
      }

      // Mirror enrollment on user docs so student records contain batch references.
      await User.updateMany(
        { _id: { $in: normalizedStudentIds } },
        { $addToSet: { batchIds: id } }
      );

      logger.info(`Students enrolled in batch ${id}: ${studentIds.length}`);

      return res.json({
        success: true,
        message: 'Students enrolled successfully',
        data: batch
      });
    } catch (error: any) {
      logger.error('Enroll students error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to enroll students',
        error: error.message
      });
    }
  }

  /**
   * DELETE /api/v1/batches/:id - Delete batch
   */
  static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const existingBatch = await Batch.findById(id).select('students');
      if (existingBatch?.students?.length) {
        await User.updateMany(
          { _id: { $in: existingBatch.students } },
          { $pull: { batchIds: id } }
        );
      }

      const batch = await Batch.findByIdAndDelete(id);

      if (!batch) {
        return res.status(404).json({
          success: false,
          message: 'Batch not found'
        });
      }

      logger.info(`Batch deleted: ${id}`);

      return res.json({
        success: true,
        message: 'Batch deleted successfully'
      });
    } catch (error: any) {
      logger.error('Delete batch error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to delete batch',
        error: error.message
      });
    }
  }
}

export default BatchController;
