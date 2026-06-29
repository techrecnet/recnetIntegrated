import { Attempt, type IAttempt } from '../../db/models/testpad/Attempt.js';
import { logger } from '../../utils/logger.js';

export class AttemptRepository {
  async create(attemptData: Partial<IAttempt>): Promise<IAttempt> {
    try {
      const attempt = new Attempt(attemptData);
      await attempt.save();
      return attempt;
    } catch (error) {
      logger.error('Failed to create attempt', error);
      throw error;
    }
  }

  async findById(id: string): Promise<IAttempt | null> {
    try {
      return await Attempt.findById(id).populate('testId studentId batchId');
    } catch (error) {
      logger.error('Failed to find attempt', error);
      throw error;
    }
  }

  async findByStudent(studentId: string): Promise<IAttempt[]> {
    try {
      return await Attempt.find({ studentId }).sort({ createdAt: -1 });
    } catch (error) {
      logger.error('Failed to find attempts by student', error);
      throw error;
    }
  }

  async findByTest(testId: string): Promise<IAttempt[]> {
    try {
      return await Attempt.find({ testId, status: 'submitted' }).sort({ marksObtained: -1 });
    } catch (error) {
      logger.error('Failed to find attempts by test', error);
      throw error;
    }
  }

  async findByTestAndStudent(testId: string, studentId: string): Promise<IAttempt | null> {
    try {
      return await Attempt.findOne({ testId, studentId });
    } catch (error) {
      logger.error('Failed to find attempt', error);
      throw error;
    }
  }

  async update(id: string, updates: Partial<IAttempt>): Promise<IAttempt | null> {
    try {
      return await Attempt.findByIdAndUpdate(id, updates, { new: true });
    } catch (error) {
      logger.error('Failed to update attempt', error);
      throw error;
    }
  }

  async softDelete(id: string): Promise<boolean> {
    try {
      const result = await Attempt.updateOne({ _id: id }, { isDeleted: true });
      return result.modifiedCount > 0;
    } catch (error) {
      logger.error('Failed to delete attempt', error);
      throw error;
    }
  }
}

export const attemptRepository = new AttemptRepository();
