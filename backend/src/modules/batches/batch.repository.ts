import { Batch, type IBatch } from '../../db/models/lms/Batch.js';
import { logger } from '../../utils/logger.js';

export class BatchRepository {
  async create(batchData: Partial<IBatch>): Promise<IBatch> {
    try {
      const batch = new Batch(batchData);
      await batch.save();
      return batch;
    } catch (error) {
      logger.error('Failed to create batch', error);
      throw error;
    }
  }

  async findById(id: string): Promise<IBatch | null> {
    try {
      return await Batch.findOne({ _id: id, isDeleted: false }).populate('mentorId studentIds');
    } catch (error) {
      logger.error('Failed to find batch', error);
      throw error;
    }
  }

  async findByCode(code: string): Promise<IBatch | null> {
    try {
      return await Batch.findOne({ code, isDeleted: false });
    } catch (error) {
      logger.error('Failed to find batch by code', error);
      throw error;
    }
  }

  async findAll(page: number = 1, limit: number = 20): Promise<{ batches: IBatch[]; total: number }> {
    try {
      const skip = (page - 1) * limit;
      const [batches, total] = await Promise.all([
        Batch.find({ isDeleted: false })
          .skip(skip)
          .limit(limit)
          .populate('mentorId studentIds')
          .sort({ createdAt: -1 }),
        Batch.countDocuments({ isDeleted: false }),
      ]);

      return { batches, total };
    } catch (error) {
      logger.error('Failed to find batches', error);
      throw error;
    }
  }

  async findByMentor(mentorId: string): Promise<IBatch[]> {
    try {
      return await Batch.find({ mentorId, isDeleted: false }).sort({ createdAt: -1 });
    } catch (error) {
      logger.error('Failed to find batches by mentor', error);
      throw error;
    }
  }

  async update(id: string, updates: Partial<IBatch>): Promise<IBatch | null> {
    try {
      return await Batch.findByIdAndUpdate(id, updates, { new: true });
    } catch (error) {
      logger.error('Failed to update batch', error);
      throw error;
    }
  }

  async softDelete(id: string): Promise<boolean> {
    try {
      const result = await Batch.updateOne({ _id: id }, { isDeleted: true });
      return result.modifiedCount > 0;
    } catch (error) {
      logger.error('Failed to delete batch', error);
      throw error;
    }
  }

  async addStudents(batchId: string, studentIds: string[]): Promise<IBatch | null> {
    try {
      return await Batch.findByIdAndUpdate(
        batchId,
        { $addToSet: { studentIds: { $each: studentIds } } },
        { new: true },
      );
    } catch (error) {
      logger.error('Failed to add students to batch', error);
      throw error;
    }
  }

  async removeStudents(batchId: string, studentIds: string[]): Promise<IBatch | null> {
    try {
      return await Batch.findByIdAndUpdate(
        batchId,
        { $pull: { studentIds: { $in: studentIds } } },
        { new: true },
      );
    } catch (error) {
      logger.error('Failed to remove students from batch', error);
      throw error;
    }
  }
}

export const batchRepository = new BatchRepository();
