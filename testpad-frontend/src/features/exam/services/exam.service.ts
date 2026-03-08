import { gql } from "@apollo/client";
import { testsService } from "../../tests/services/tests.service";

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

export const SUBMIT_QUESTION_ATTEMPT = gql`
  mutation SubmitQuestionAttempt($input: JSON!) {
    submitQuestionAttempt(input: $input)
  }
`;

export const SUBMIT_EXAM_SUMMARY = gql`
  mutation SubmitExamSummary($input: JSON!) {
    submitExamSummary(input: $input)
  }
`;

export const examService = {
  async submitQuestionAttempt(input: Record<string, any>) {
    if (
      input?.attemptId &&
      input?.questionId &&
      typeof input.finalAnswer === "string" &&
      input.finalAnswer.trim().length > 0
    ) {
      await testsService.saveAnswer(input.attemptId, input.questionId, input.finalAnswer);
      return { success: true };
    }
    await delay();
    return { success: true };
  },

  async submitExamSummary(input: Record<string, any>) {
    if (input?.attemptId) {
      const sections = Array.isArray(input?.sections) ? input.sections : [];
      const answers = input?.answers && typeof input.answers === "object" ? input.answers : {};
      const questionMap = new Map<string, any>();

      sections.forEach((section: any) => {
        (section?.questions || []).forEach((question: any) => {
          if (question?.id) {
            questionMap.set(question.id, question);
          }
        });
      });

      const savePromises = Object.entries(answers)
        .map(([questionId, rawAnswer]) => {
          if (typeof rawAnswer !== "string") return null;
          const trimmedAnswer = rawAnswer.trim();
          if (!trimmedAnswer) return null;

          const question = questionMap.get(questionId);
          const optionMatch = question?.options?.find((option: any) => option?.id === trimmedAnswer);
          const persistedAnswer = (optionMatch?.text || trimmedAnswer).trim();

          if (!persistedAnswer) return null;
          return testsService.saveAnswer(input.attemptId, questionId, persistedAnswer);
        })
        .filter(Boolean) as Array<Promise<boolean>>;

      if (savePromises.length > 0) {
        await Promise.allSettled(savePromises);
      }

      await testsService.submitAttempt(input.attemptId);
      return { success: true };
    }
    await delay();
    return { success: true };
  }
};
