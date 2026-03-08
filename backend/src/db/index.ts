// LMS Models
export {
  User,
  Institute,
  Batch,
  Course,
  Section,
  Topic,
  Chapter,
  TopicLibrary,
  Quiz,
  QuestionBank,
  Progress,
  Mentor,
  type IUser,
  type IInstitute,
  type IBatch,
  type ICourse,
  type ISection,
  type ITopic,
  type IChapter,
  type ITopicLibrary,
  type IQuiz,
  type IQuestion,
  type IProgress
} from './models/lms/index.js';

// TestPad Models
export {
  Test,
  Question,
  Attempt,
  Report,
  Notification,
  type ITest,
  type IAttempt,
  type IAttemptAnswer,
  type IReport,
  type INotification
} from './models/testpad/index.js';

// Database Connection
export { connectDatabase, disconnectDatabase } from './connection.js';
