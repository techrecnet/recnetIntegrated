import { Test, type ITest } from '../../db/models/testpad/Test.js';
import { logger } from '../../utils/logger.js';
import crypto from 'crypto';

export class TestRepository {
  async create(testData: Partial<ITest>): Promise<ITest> {
    try {
      const shortLink = this.generateShortLink();
      const test = new Test({ ...testData, shortLink, totalQuestions: testData.totalQuestions ?? 0 });
      await test.save();
      return test;
    } catch (error) {
      logger.error('Failed to create test', error);
      throw error;
    }
  }

  async findById(id: string): Promise<ITest | null> {
    try {
      return await Test.findOne({ _id: id, isDeleted: false }).populate('createdBy allowedBatchIds');
    } catch (error) {
      logger.error('Failed to find test', error);
      throw error;
    }
  }

  async findByShortLink(shortLink: string): Promise<ITest | null> {
    try {
      return await Test.findOne({ shortLink, isDeleted: false });
    } catch (error) {
      logger.error('Failed to find test by short link', error);
      throw error;
    }
  }

  async findAll(page: number = 1, limit: number = 20): Promise<{ tests: ITest[]; total: number }> {
    try {
      const skip = (page - 1) * limit;
      const [tests, total] = await Promise.all([
        Test.find({ isDeleted: false })
          .skip(skip)
          .limit(limit)
          .sort({ createdAt: -1 }),
        Test.countDocuments({ isDeleted: false }),
      ]);

      return { tests, total };
    } catch (error) {
      logger.error('Failed to find tests', error);
      throw error;
    }
  }

  async findByCreator(createdBy: string): Promise<ITest[]> {
    try {
      return await Test.find({ createdBy, isDeleted: false }).sort({ createdAt: -1 });
    } catch (error) {
      logger.error('Failed to find tests by creator', error);
      throw error;
    }
  }

  async update(id: string, updates: Partial<ITest>): Promise<ITest | null> {
    try {
      return await Test.findByIdAndUpdate(id, updates, { new: true });
    } catch (error) {
      logger.error('Failed to update test', error);
      throw error;
    }
  }

  async softDelete(id: string): Promise<boolean> {
    try {
      const result = await Test.updateOne({ _id: id }, { isDeleted: true });
      return result.modifiedCount > 0;
    } catch (error) {
      logger.error('Failed to delete test', error);
      throw error;
    }
  }

  private generateShortLink(): string {
    return crypto.randomBytes(4).toString('hex').toUpperCase();
  }
}

export const testRepository = new TestRepository();
