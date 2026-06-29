import { Request, Response } from 'express';
import { CodingProblem } from '../../../db/models/lms/CodingProblem.js';
import { Question } from '../../../db/models/testpad/Question.js';
import { codeExecutionService, type ExecutionTestCase, type SupportedExecutionLanguage } from './code-execution.service.js';
import { logger } from '../../../utils/logger.js';

const supportedLanguages = new Set<SupportedExecutionLanguage>([
  'javascript',
  'python',
  'c',
  'cpp',
  'java',
  'csharp',
]);

const normalizeLanguage = (value: unknown): SupportedExecutionLanguage | null => {
  if (typeof value !== 'string') return null;
  const normalized = value.toLowerCase() as SupportedExecutionLanguage;
  return supportedLanguages.has(normalized) ? normalized : null;
};

export class CodeController {
  static async run(req: Request, res: Response) {
    try {
      const { code, language, questionId, problemId, testCases } = req.body ?? {};

      if (typeof code !== 'string' || !code.trim()) {
        return res.status(400).json({
          success: false,
          message: 'code is required',
        });
      }

      const normalizedLanguage = normalizeLanguage(language);
      if (!normalizedLanguage) {
        return res.status(400).json({
          success: false,
          message: 'Unsupported language requested',
        });
      }

      let resolvedTestCases: ExecutionTestCase[] = [];

      if (Array.isArray(testCases) && testCases.length > 0) {
        resolvedTestCases = testCases.map((testCase: any) => ({
          input: String(testCase?.input ?? ''),
          expectedOutput: String(testCase?.expectedOutput ?? ''),
          marks: Number(testCase?.marks ?? 0),
          isHidden: Boolean(testCase?.isHidden),
        }));
      } else if (questionId) {
        const question = await Question.findById(questionId).lean();
        if (!question) {
          return res.status(404).json({
            success: false,
            message: 'Question not found',
          });
        }
        resolvedTestCases = Array.isArray(question.testCases)
          ? question.testCases.map((testCase) => ({
              input: String(testCase?.input ?? ''),
              expectedOutput: String(testCase?.expectedOutput ?? ''),
              marks: Number(testCase?.marks ?? 0),
              isHidden: Boolean(testCase?.isHidden),
            }))
          : [];
      } else if (problemId) {
        const problem = await CodingProblem.findById(problemId).lean();
        if (!problem) {
          return res.status(404).json({
            success: false,
            message: 'Coding problem not found',
          });
        }
        resolvedTestCases = Array.isArray(problem.testcases)
          ? problem.testcases.map((testCase) => ({
              input: String(testCase?.input ?? ''),
              expectedOutput: String(testCase?.expectedOutput ?? ''),
              marks: Number(testCase?.marks ?? 0),
              isHidden: Boolean(testCase?.isHidden),
            }))
          : [];
      } else {
        return res.status(400).json({
          success: false,
          message: 'questionId, problemId, or testCases is required',
        });
      }

      const result = await codeExecutionService.runAgainstTestCases({
        code,
        language: normalizedLanguage,
        testCases: resolvedTestCases,
      });

      return res.json({
        success: true,
        ...result,
      });
    } catch (error: any) {
      logger.error('Code execution failed', error);
      return res.status(500).json({
        success: false,
        message: error?.message || 'Code execution failed',
      });
    }
  }
}

export default CodeController;