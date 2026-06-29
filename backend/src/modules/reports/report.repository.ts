import { Report, type IReport } from '../../db/models/testpad/Report.js';
import { logger } from '../../utils/logger.js';

export class ReportRepository {
  async create(reportData: Partial<IReport>): Promise<IReport> {
    try {
      const report = new Report(reportData);
      await report.save();
      return report;
    } catch (error) {
      logger.error('Failed to create report', error);
      throw error;
    }
  }

  async findById(id: string): Promise<IReport | null> {
    try {
      return await Report.findById(id).populate('testId batchId studentId');
    } catch (error) {
      logger.error('Failed to find report', error);
      throw error;
    }
  }

  async findByTest(testId: string, batchId: string): Promise<IReport | null> {
    try {
      return await Report.findOne({ testId, batchId, studentId: { $exists: false } });
    } catch (error) {
      logger.error('Failed to find report', error);
      throw error;
    }
  }

  async findByTestAndStudent(testId: string, studentId: string): Promise<IReport | null> {
    try {
      return await Report.findOne({ testId, studentId });
    } catch (error) {
      logger.error('Failed to find report', error);
      throw error;
    }
  }

  async findByBatch(batchId: string): Promise<IReport | null> {
    try {
      return await Report.findOne({ batchId, studentId: { $exists: false } });
    } catch (error) {
      logger.error('Failed to find batch report', error);
      throw error;
    }
  }

  async update(id: string, updates: Partial<IReport>): Promise<IReport | null> {
    try {
      return await Report.findByIdAndUpdate(id, updates, { new: true });
    } catch (error) {
      logger.error('Failed to update report', error);
      throw error;
    }
  }
}

export const reportRepository = new ReportRepository();
