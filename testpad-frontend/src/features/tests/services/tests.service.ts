import { gql } from "@apollo/client";
import type { ITest, ITestDraft, IQuestionLite, ITestAttempt, ITestSettings } from "../types";
import { questionsService } from "../../questions/services/questions.service";
import { apolloClient } from "../../../app/apollo";

interface BatchOption {
  id: string;
  name: string;
}

interface CourseOption {
  id: string;
  title: string;
}

interface StudentAttemptStatus {
  id: string;
  testId: string;
  status: string;
  percentage: number;
  startedAt?: string;
  submittedAt?: string;
  createdAt?: string;
}

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

const toDateTimeLocalValue = (value: unknown): string => {
  if (!value) return "";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    return value;
  }

  const parsed = new Date(value as string | number | Date);
  if (Number.isNaN(parsed.getTime())) return "";

  const timezoneOffset = parsed.getTimezoneOffset() * 60_000;
  return new Date(parsed.getTime() - timezoneOffset).toISOString().slice(0, 16);
};

const toTestDateFields = (test: any) => ({
  startDateTime: toDateTimeLocalValue(test?.startDateTime ?? test?.startDate),
  endDateTime: toDateTimeLocalValue(test?.endDateTime ?? test?.endDate)
});

const TEST_FIELDS = `
  id
  title
  description
  shortLink
  startDateTime
  endDateTime
  duration
  sections {
    id
    title
    description
    duration
    totalMarks
    order
    shuffleQuestions
    questionCount
    poolCount
    questions {
      id
      title
      difficulty
      course
      marks
    }
  }
  totalMarks
  totalQuestions
  statistics
  allowedBatchIds
  isPublished
  settings
  createdAt
  updatedAt
`;

export const GET_TESTS = gql`
  query GetTests($page: Int, $limit: Int) {
    tests(page: $page, limit: $limit) {
      ${TEST_FIELDS}
    }
  }
`;

export const GET_TEST = gql`
  query GetTest($id: ID!) {
    test(id: $id) {
      ${TEST_FIELDS}
    }
  }
`;

export const GET_TEST_BY_SHORTLINK = gql`
  query GetTestByShortLink($shortLink: String!) {
    testByShortLink(shortLink: $shortLink) {
      ${TEST_FIELDS}
    }
  }
`;

export const GET_COURSES = gql`
  query GetCourses($page: Int, $limit: Int) {
    courses(page: $page, limit: $limit) {
      id
      title
      description
      duration
    }
  }
`;

export const CREATE_TEST = gql`
  mutation CreateTest(
    $title: String!
    $description: String
    $startDateTime: DateTime!
    $endDateTime: DateTime!
    $duration: Int!
    $shortLink: String
  ) {
    createTest(
      title: $title
      description: $description
      startDateTime: $startDateTime
      endDateTime: $endDateTime
      duration: $duration
      shortLink: $shortLink
    ) {
      ${TEST_FIELDS}
    }
  }
`;

export const UPDATE_TEST = gql`
  mutation UpdateTest(
    $id: ID!
    $title: String
    $description: String
    $startDateTime: DateTime
    $endDateTime: DateTime
    $duration: Int
  ) {
    updateTest(
      id: $id
      title: $title
      description: $description
      startDateTime: $startDateTime
      endDateTime: $endDateTime
      duration: $duration
    ) {
      ${TEST_FIELDS}
    }
  }
`;

export const UPDATE_TEST_SECURITY = gql`
  mutation UpdateTestSecurity($id: ID!, $allowedBatchIds: [ID!], $settings: JSON) {
    updateTestSecurity(id: $id, allowedBatchIds: $allowedBatchIds, settings: $settings) {
      ${TEST_FIELDS}
    }
  }
`;

export const ADD_SECTION = gql`
  mutation AddSectionToTest($testId: ID!, $section: JSON!) {
    addSectionToTest(testId: $testId, section: $section) {
      ${TEST_FIELDS}
    }
  }
`;

export const UPDATE_TEST_SECTION = gql`
  mutation UpdateTestSection($testId: ID!, $sectionId: ID!, $section: JSON!) {
    updateTestSection(testId: $testId, sectionId: $sectionId, section: $section) {
      ${TEST_FIELDS}
    }
  }
`;

export const DELETE_TEST_SECTION = gql`
  mutation DeleteTestSection($testId: ID!, $sectionId: ID!) {
    deleteTestSection(testId: $testId, sectionId: $sectionId) {
      ${TEST_FIELDS}
    }
  }
`;

export const CLONE_TEST = gql`
  mutation CloneTest($id: ID!) {
    cloneTest(id: $id) {
      ${TEST_FIELDS}
    }
  }
`;

export const DELETE_TEST = gql`
  mutation DeleteTest($id: ID!) {
    deleteTest(id: $id)
  }
`;

export const START_ATTEMPT = gql`
  mutation StartAttempt($testId: ID!) {
    startAttempt(testId: $testId) {
      id
      testId
      status
      startedAt
      totalDuration
    }
  }
`;

export const SAVE_ANSWER = gql`
  mutation SaveAnswer($attemptId: ID!, $questionId: ID!, $answer: String!) {
    saveAnswer(attemptId: $attemptId, questionId: $questionId, answer: $answer)
  }
`;

export const MARK_FOR_REVIEW = gql`
  mutation MarkForReview($attemptId: ID!, $questionId: ID!) {
    markForReview(attemptId: $attemptId, questionId: $questionId)
  }
`;

export const SUBMIT_ATTEMPT = gql`
  mutation SubmitAttempt($id: ID!) {
    submitAttempt(id: $id) {
      id
      status
      submittedAt
    }
  }
`;

export const GET_STUDENT_ATTEMPTS = gql`
  query GetStudentAttempts($testId: ID!) {
    studentAttempts(testId: $testId) {
      id
      testId
      status
      percentage
      startedAt
      submittedAt
      createdAt
    }
  }
`;

const toDraftQuestion = (question: any): IQuestionLite => ({
  id: question.id,
  title: question.title,
  difficulty: question.difficulty,
  course: question.course,
  marks: question.marks
});

const toDraftSection = (section: any) => {
  const questions = Array.isArray(section.questions) ? section.questions.map(toDraftQuestion) : [];
  return {
    id: section.id,
    title: section.title,
    description: section.description || "",
    duration: section.duration,
    shuffleQuestions: Boolean(section.shuffleQuestions),
    questions,
    poolCount: section.poolCount ?? section.questionCount ?? questions.length
  };
};

const toDraftSettings = (settings: any): ITestSettings => ({
  fullscreenOnly: Boolean(settings?.enableFullscreenOnly ?? settings?.fullscreenOnly),
  shuffleOptions: Boolean(settings?.shuffleOptions),
  negativeMarking: Boolean(settings?.enableNegativeMarking ?? settings?.negativeMarking),
  sectionalTimer: Boolean(settings?.enableSectionTimer ?? settings?.sectionalTimer),
  resumeAllowed: Boolean(settings?.resumeAllowed ?? settings?.allowReattempt ?? true),
  gracePeriodMinutes: Number(settings?.gracePeriodMinutes ?? 5),
  autoSubmit: Boolean(settings?.autoSubmit),
  shuffleQuestions: Boolean(settings?.shuffleQuestions),
  showMarksInstant: Boolean(settings?.showMarksInstant),
  maxFullscreenViolations: Number(settings?.maxFullscreenViolations ?? 3),
  maxTabSwitchViolations: Number(settings?.maxTabSwitchViolations ?? 5)
});

const toApiSettings = (settings: ITestSettings) => ({
  enableFullscreenOnly: settings.fullscreenOnly,
  shuffleQuestions: settings.shuffleQuestions,
  shuffleOptions: settings.shuffleOptions,
  enableNegativeMarking: settings.negativeMarking,
  enableSectionTimer: settings.sectionalTimer,
  resumeAllowed: settings.resumeAllowed,
  allowReattempt: settings.resumeAllowed,
  autoSubmit: settings.autoSubmit,
  gracePeriodMinutes: settings.gracePeriodMinutes,
  showMarksInstant: settings.showMarksInstant,
  maxFullscreenViolations: settings.maxFullscreenViolations,
  maxTabSwitchViolations: settings.maxTabSwitchViolations
});

const toAttemptPrompt = (value: string) => value.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();

export const testsService = {
  async startAttempt(testId: string): Promise<{ id: string; totalDuration: number; status: string }> {
    const { data } = await apolloClient.mutate({
      mutation: START_ATTEMPT,
      variables: { testId }
    });

    return {
      id: data.startAttempt.id,
      totalDuration: data.startAttempt.totalDuration,
      status: data.startAttempt.status
    };
  },
  async listTests(): Promise<ITest[]> {
    const { data } = await apolloClient.query({
      query: GET_TESTS,
      variables: { page: 1, limit: 50 },
      fetchPolicy: "network-only"
    });
    return (data.tests || []).map((test: any) => ({
      ...test,
      totalAttempts: Number(test?.statistics?.totalAttempts ?? test?.totalAttempts ?? 0),
      totalSubmitted: Number(test?.statistics?.totalSubmitted ?? test?.submittedAttempts ?? 0),
      visibilityType: (test.allowedBatchIds || []).length ? "specific" : "all",
      settings: toDraftSettings(test.settings || {}),
      sections: (test.sections || []).map(toDraftSection)
    })) as ITest[];
  },

  async getTestById(id: string): Promise<ITest | null> {
    const { data } = await apolloClient.query({
      query: GET_TEST,
      variables: { id },
      fetchPolicy: "network-only"
    });
    if (!data?.test) return null;
    return {
      ...data.test,
      ...toTestDateFields(data.test),
      totalAttempts: Number(data.test?.statistics?.totalAttempts ?? data.test?.totalAttempts ?? 0),
      totalSubmitted: Number(data.test?.statistics?.totalSubmitted ?? data.test?.submittedAttempts ?? 0),
      visibilityType: (data.test.allowedBatchIds || []).length ? "specific" : "all",
      settings: toDraftSettings(data.test.settings || {}),
      sections: (data.test.sections || []).map(toDraftSection)
    } as ITest;
  },

  async getTestByShortLink(shortLink: string): Promise<ITest | null> {
    const { data } = await apolloClient.query({
      query: GET_TEST_BY_SHORTLINK,
      variables: { shortLink },
      fetchPolicy: "network-only"
    });
    if (!data?.testByShortLink) return null;
    return {
      ...data.testByShortLink,
      totalAttempts: Number(
        data.testByShortLink?.statistics?.totalAttempts ?? data.testByShortLink?.totalAttempts ?? 0
      ),
      totalSubmitted: Number(
        data.testByShortLink?.statistics?.totalSubmitted ?? data.testByShortLink?.submittedAttempts ?? 0
      ),
      visibilityType: (data.testByShortLink.allowedBatchIds || []).length ? "specific" : "all",
      settings: toDraftSettings(data.testByShortLink.settings || {}),
      sections: (data.testByShortLink.sections || []).map(toDraftSection)
    } as ITest;
  },

  async createBasicTest(draft: ITestDraft): Promise<ITest> {
    const { data } = await apolloClient.mutate({
      mutation: CREATE_TEST,
      variables: {
        title: draft.title,
        description: draft.description || null,
        startDateTime: draft.startDateTime,
        endDateTime: draft.endDateTime,
        duration: draft.duration,
        shortLink: draft.shortLink || null
      }
    });

    return {
      ...data.createTest,
      visibilityType: (data.createTest.allowedBatchIds || []).length ? "specific" : "all",
      settings: toDraftSettings(data.createTest.settings || {}),
      sections: (data.createTest.sections || []).map(toDraftSection)
    } as ITest;
  },

  async updateBasicTest(id: string, draft: ITestDraft): Promise<ITest> {
    const { data } = await apolloClient.mutate({
      mutation: UPDATE_TEST,
      variables: {
        id,
        title: draft.title,
        description: draft.description || null,
        startDateTime: draft.startDateTime,
        endDateTime: draft.endDateTime,
        duration: draft.duration
      }
    });

    return {
      ...data.updateTest,
      visibilityType: (data.updateTest.allowedBatchIds || []).length ? "specific" : "all",
      settings: toDraftSettings(data.updateTest.settings || {}),
      sections: (data.updateTest.sections || []).map(toDraftSection)
    } as ITest;
  },

  async updateTestSecurity(id: string, draft: ITestDraft): Promise<ITest> {
    const { data } = await apolloClient.mutate({
      mutation: UPDATE_TEST_SECURITY,
      variables: {
        id,
        allowedBatchIds: draft.visibilityType === "specific" ? draft.allowedBatchIds : [],
        settings: toApiSettings(draft.settings)
      }
    });

    return {
      ...data.updateTestSecurity,
      visibilityType: (data.updateTestSecurity.allowedBatchIds || []).length ? "specific" : "all",
      settings: toDraftSettings(data.updateTestSecurity.settings || {}),
      sections: (data.updateTestSecurity.sections || []).map(toDraftSection)
    } as ITest;
  },

  async addSectionToTest(testId: string, section: { title: string; description?: string; duration: number; shuffleQuestions?: boolean; questions: IQuestionLite[]; poolCount?: number }) {
    const { data } = await apolloClient.mutate({
      mutation: ADD_SECTION,
      variables: {
        testId,
        section: {
          title: section.title,
          description: section.description,
          duration: section.duration,
          shuffleQuestions: Boolean(section.shuffleQuestions),
          questions: section.questions.map((question) => question.id),
          poolCount: section.poolCount ?? section.questions.length
        }
      }
    });

    return {
      ...data.addSectionToTest,
      visibilityType: (data.addSectionToTest.allowedBatchIds || []).length ? "specific" : "all",
      settings: toDraftSettings(data.addSectionToTest.settings || {}),
      sections: (data.addSectionToTest.sections || []).map(toDraftSection)
    } as ITest;
  },

  async updateTestSection(testId: string, sectionId: string, section: { title?: string; poolCount?: number; questions?: IQuestionLite[] }) {
    const { data } = await apolloClient.mutate({
      mutation: UPDATE_TEST_SECTION,
      variables: {
        testId,
        sectionId,
        section: {
          title: section.title,
          poolCount: section.poolCount,
          questions: section.questions ? section.questions.map((question) => question.id) : undefined
        }
      }
    });

    return {
      ...data.updateTestSection,
      visibilityType: (data.updateTestSection.allowedBatchIds || []).length ? "specific" : "all",
      settings: toDraftSettings(data.updateTestSection.settings || {}),
      sections: (data.updateTestSection.sections || []).map(toDraftSection)
    } as ITest;
  },

  async deleteTestSection(testId: string, sectionId: string) {
    const { data } = await apolloClient.mutate({
      mutation: DELETE_TEST_SECTION,
      variables: { testId, sectionId }
    });

    return {
      ...data.deleteTestSection,
      visibilityType: (data.deleteTestSection.allowedBatchIds || []).length ? "specific" : "all",
      settings: toDraftSettings(data.deleteTestSection.settings || {}),
      sections: (data.deleteTestSection.sections || []).map(toDraftSection)
    } as ITest;
  },

  async cloneTest(id: string): Promise<ITest> {
    const { data } = await apolloClient.mutate({
      mutation: CLONE_TEST,
      variables: { id }
    });

    return {
      ...data.cloneTest,
      visibilityType: (data.cloneTest.allowedBatchIds || []).length ? "specific" : "all",
      settings: toDraftSettings(data.cloneTest.settings || {}),
      sections: (data.cloneTest.sections || []).map(toDraftSection)
    } as ITest;
  },

  async deleteTest(id: string): Promise<boolean> {
    const { data } = await apolloClient.mutate({
      mutation: DELETE_TEST,
      variables: { id }
    });

    return Boolean(data?.deleteTest);
  },

  async generateShortLink(): Promise<string> {
    await delay(150);
    return Math.random().toString(36).slice(2, 8).toUpperCase();
  },

  async listBatches(): Promise<BatchOption[]> {
    // Batch management is now handled in lms-frontend
    // Return empty array to disable batch selection in testpad
    return [];
  },

  async listCourses(): Promise<CourseOption[]> {
    const { data } = await apolloClient.query({
      query: GET_COURSES,
      variables: { page: 1, limit: 100 },
      fetchPolicy: "network-only"
    });
    return (data.courses || []).map((course: any) => ({
      id: course.id,
      title: course.title
    }));
  },

  async listQuestions(): Promise<IQuestionLite[]> {
    const questions = await questionsService.getQuestions({ page: 1, limit: 200 });
    return questions.map((question) => ({
      id: question.id,
      title: question.title,
      difficulty: question.difficulty,
      course: question.course,
      marks: question.marks
    }));
  },

  async getAttempt(testId: string): Promise<ITestAttempt> {
    const { data } = await apolloClient.mutate({
      mutation: START_ATTEMPT,
      variables: { testId }
    });

    const attemptId = data.startAttempt.id as string;
    const totalQuestions = 10;
    const questions = await questionsService.getQuestions({ page: 1, limit: totalQuestions });

    return {
      attemptId,
      testId,
      title: "Test Attempt",
      durationSeconds: data.startAttempt.totalDuration || 3600,
      remainingSeconds: data.startAttempt.totalDuration || 3600,
      questions: questions.map((question) => ({
        id: question.id,
        title: question.title,
        prompt: toAttemptPrompt(question.content || question.title),
        marks: question.marks,
        options: (question.options || []).map((option) => ({
          id: option.id || option.label,
          text: option.value
        }))
      })),
      currentIndex: 0,
      visited: [],
      markedForReview: [],
      answers: {},
      status: "in-progress"
    };
  },

  async saveAttemptAnswers(attemptId: string, answers: Record<string, string | undefined>): Promise<boolean> {
    if (!attemptId) return false;
    const entries = Object.entries(answers).filter(([, value]) => value);
    await Promise.all(
      entries.map(([questionId, answer]) =>
        apolloClient.mutate({
          mutation: SAVE_ANSWER,
          variables: { attemptId, questionId, answer }
        })
      )
    );
    return true;
  },

  async saveAnswer(attemptId: string, questionId: string, answer: string): Promise<boolean> {
    if (!attemptId) return false;
    await apolloClient.mutate({
      mutation: SAVE_ANSWER,
      variables: { attemptId, questionId, answer }
    });
    return true;
  },

  async submitAttempt(attemptId: string): Promise<boolean> {
    if (!attemptId) return false;
    await apolloClient.mutate({
      mutation: SUBMIT_ATTEMPT,
      variables: { id: attemptId }
    });
    return true;
  },

  async markForReview(attemptId: string, questionId: string): Promise<boolean> {
    if (!attemptId) return false;
    await apolloClient.mutate({
      mutation: MARK_FOR_REVIEW,
      variables: { attemptId, questionId }
    });
    return true;
  },

  async getStudentAttempts(testId: string): Promise<StudentAttemptStatus[]> {
    const { data } = await apolloClient.query({
      query: GET_STUDENT_ATTEMPTS,
      variables: { testId },
      fetchPolicy: "network-only"
    });

    return (data?.studentAttempts || []).map((attempt: any) => ({
      id: String(attempt.id),
      testId: String(attempt.testId),
      status: String(attempt.status || ""),
      percentage: Number(attempt.percentage || 0),
      startedAt: attempt.startedAt || undefined,
      submittedAt: attempt.submittedAt || undefined,
      createdAt: attempt.createdAt || undefined
    }));
  }
};

export type { BatchOption, CourseOption, StudentAttemptStatus };
