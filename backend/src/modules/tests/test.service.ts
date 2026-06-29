import { Test, type ITest, type ISection } from '../../db/models/testpad/Test.js';
import { Question } from '../../db/models/testpad/Question.js';
import { logger } from '../../utils/logger.js';

export interface SectionInput {
  title: string;
  description?: string;
  questions?: string[];
  duration: number;
  order?: number;
  shuffleQuestions?: boolean;
  poolCount?: number;
  randomSelect?: {
    enabled?: boolean;
    count?: number;
  };
}

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
    .slice(0, 12);

export const testService = {
  isStarted(test: ITest): boolean {
    if (!test.startDateTime) return false;
    return new Date(test.startDateTime).getTime() <= Date.now();
  },

  async ensureUniqueShortLink(title: string, desired?: string): Promise<string> {
    let shortLink = desired?.toLowerCase();
    if (shortLink) {
      const exists = await Test.findOne({ shortLink });
      if (exists) {
        throw new Error('Short link already exists');
      }
      return shortLink;
    }

    const base = slugify(title) || 'test';
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = `${base}-${Math.random().toString(36).slice(2, 6)}`.toLowerCase();
      const exists = await Test.findOne({ shortLink: candidate });
      if (!exists) return candidate;
    }

    const fallback = `${base}-${Math.random().toString(36).slice(2, 10)}`.toLowerCase();
    const exists = await Test.findOne({ shortLink: fallback });
    if (exists) {
      throw new Error('Unable to generate unique short link');
    }
    return fallback;
  },

  async buildSectionPayload(section: SectionInput, order: number): Promise<ISection> {
    const questions = Array.isArray(section.questions) ? section.questions : [];
    const poolCount = section.poolCount ?? section.randomSelect?.count ?? 0;
    if (poolCount && poolCount > questions.length) {
      throw new Error('Pool count cannot exceed questions added');
    }

    const questionDocs = await Question.find({ _id: { $in: questions } }).select('marks').lean();
    if (questionDocs.length !== questions.length) {
      throw new Error('One or more questions are invalid');
    }

    const totalMarks = questionDocs.reduce((sum, question) => sum + (question.marks || 0), 0);
    const totalQuestions = questions.length;

    return {
      title: section.title,
      description: section.description,
      questions: questions as any,
      duration: section.duration,
      totalMarks,
      totalQuestions,
      order,
      shuffleQuestions: Boolean(section.shuffleQuestions),
      randomSelect: poolCount
        ? {
            enabled: true,
            count: poolCount
          }
        : undefined
    } as ISection;
  },

  computeTotals(sections: ISection[]) {
    const totalMarks = sections.reduce((sum, section) => sum + (section.totalMarks || 0), 0);
    const totalQuestions = sections.reduce(
      (sum, section) => sum + (Array.isArray(section.questions) ? section.questions.length : 0),
      0
    );
    return { totalMarks, totalQuestions };
  },

  ensureNoDuplicateQuestions(test: ITest, questionId: string): void {
    const existing = test.sections.some((section) =>
      (section.questions || []).some((id) => id?.toString() === questionId.toString())
    );
    if (existing) {
      throw new Error('Question already exists in another section');
    }
  },

  ensureNoDuplicateQuestionsInTest(
    test: ITest,
    questionIds: string[],
    sectionId?: string
  ): void {
    const uniqueIds = new Set<string>();
    questionIds.forEach((id) => {
      const key = id.toString();
      if (uniqueIds.has(key)) {
        throw new Error('Duplicate questions are not allowed in a section');
      }
      uniqueIds.add(key);
    });

    const existing = test.sections.some((section: any) => {
      if (sectionId && section?._id?.toString() === sectionId.toString()) return false;
      return (section.questions || []).some((id: any) => uniqueIds.has(id?.toString()));
    });

    if (existing) {
      throw new Error('Question already exists in another section');
    }
  },

  cloneSections(sections: ISection[]): ISection[] {
    return sections.map((section, index) => ({
      title: section.title,
      description: section.description,
      questions: [...(section.questions || [])],
      duration: section.duration,
      totalMarks: section.totalMarks,
      totalQuestions: Array.isArray(section.questions) ? section.questions.length : section.totalQuestions || 0,
      order: index + 1,
      shuffleQuestions: Boolean(section.shuffleQuestions),
      randomSelect: section.randomSelect
    })) as ISection[];
  }
};
