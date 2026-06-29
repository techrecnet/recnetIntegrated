import { Question, type IQuestion } from '../../db/models/testpad/Question.js';
import { logger } from '../../utils/logger.js';

export class QuestionRepository {
  async create(questionData: Partial<IQuestion>): Promise<IQuestion> {
    try {
      const question = new Question(questionData);
      await question.save();
      return question;
    } catch (error) {
      logger.error('Failed to create question', error);
      throw error;
    }
  }

  async findById(id: string): Promise<IQuestion | null> {
    try {
      return await Question.findOne({ _id: id, isDeleted: false }).populate('createdBy');
    } catch (error) {
      logger.error('Failed to find question', error);
      throw error;
    }
  }

  async findAll(page: number = 1, limit: number = 20): Promise<{ questions: IQuestion[]; total: number }> {
    try {
      const skip = (page - 1) * limit;
      const [questions, total] = await Promise.all([
        Question.find({ isDeleted: false })
          .skip(skip)
          .limit(limit)
          .sort({ createdAt: -1 }),
        Question.countDocuments({ isDeleted: false }),
      ]);

      return { questions, total };
    } catch (error) {
      logger.error('Failed to find questions', error);
      throw error;
    }
  }

  async findByDifficulty(difficulty: string): Promise<IQuestion[]> {
    try {
      return await Question.find({ difficulty, isDeleted: false });
    } catch (error) {
      logger.error('Failed to find questions by difficulty', error);
      throw error;
    }
  }

  async findByTags(tags: string[]): Promise<IQuestion[]> {
    try {
      return await Question.find({ tags: { $in: tags }, isDeleted: false });
    } catch (error) {
      logger.error('Failed to find questions by tags', error);
      throw error;
    }
  }

  async search(query: string): Promise<IQuestion[]> {
    try {
      return await Question.find({
        isDeleted: false,
        $or: [
          { title: { $regex: query, $options: 'i' } },
          { content: { $regex: query, $options: 'i' } },
          { tags: { $regex: query, $options: 'i' } },
        ],
      }).limit(50);
    } catch (error) {
      logger.error('Failed to search questions', error);
      throw error;
    }
  }

  async update(id: string, updates: Partial<IQuestion>): Promise<IQuestion | null> {
    try {
      return await Question.findByIdAndUpdate(id, updates, { new: true });
    } catch (error) {
      logger.error('Failed to update question', error);
      throw error;
    }
  }

  async softDelete(id: string): Promise<boolean> {
    try {
      const result = await Question.updateOne({ _id: id }, { isDeleted: true });
      return result.modifiedCount > 0;
    } catch (error) {
      logger.error('Failed to delete question', error);
      throw error;
    }
  }

  async clone(id: string, createdBy: string): Promise<IQuestion | null> {
    try {
      const original = await this.findById(id);
      if (!original) return null;

      const cloned = new Question({
        ...original.toObject(),
        _id: undefined,
        parentQuestionId: original._id,
        version: 1,
        createdBy,
        createdAt: undefined,
        updatedAt: undefined,
      });

      await cloned.save();
      return cloned;
    } catch (error) {
      logger.error('Failed to clone question', error);
      throw error;
    }
  }
}

export const questionRepository = new QuestionRepository();
