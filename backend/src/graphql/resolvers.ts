import { ITokenPayload } from '../services/auth.service.js';
import { User } from '../db/models/lms/User.js';
import { authService } from '../services/auth.service.js';
import { logger } from '../utils/logger.js';
import { Batch } from '../db/models/lms/Batch.js';
import { Course } from '../db/models/lms/Course.js';
import { Question } from '../db/models/testpad/Question.js';
import { Test } from '../db/models/testpad/Test.js';
import { Attempt } from '../db/models/testpad/Attempt.js';
import { DateTimeScalar, JSONScalar } from './scalars.js';
import { testService } from '../modules/tests/test.service.js';
import { notificationService } from '../services/notification.service.js';
import { socketService } from '../services/socket.service.js';
import { reportService } from '../modules/reports/index.js';
import { Types } from 'mongoose';

const asArray = (value: any): any[] => {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') {
    return Object.values(value);
  }
  return [];
};

const toGraphUser = (user: any) => {
  const obj = user?.toObject ? user.toObject() : user;
  if (!obj) return obj;
  const role = typeof obj.role === 'string' ? obj.role.toUpperCase() : obj.role;
  return {
    ...obj,
    id: obj.id ?? obj._id?.toString(),
    role,
  };
};

const toGraphBatch = (batch: any) => {
  const obj = batch?.toObject ? batch.toObject() : batch;
  if (!obj) return obj;
  return {
    ...obj,
    id: obj.id ?? obj._id?.toString(),
    mentorId: obj.mentorId ? obj.mentorId.toString() : obj.mentorId,
    studentIds: Array.isArray(obj.studentIds)
      ? obj.studentIds.map((id: any) => id?.toString())
      : [],
  };
};

const toGraphCourse = (course: any) => {
  const obj = course?.toObject ? course.toObject() : course;
  if (!obj) return obj;
  return {
    ...obj,
    id: obj.id ?? obj._id?.toString(),
    sections: Array.isArray(obj.sections)
      ? obj.sections.map((id: any) => id?.toString())
      : [],
  };
};

const toGraphQuestion = (question: any) => {
  const obj = question?.toObject ? question.toObject() : question;
  if (!obj) return obj;
  const difficulty = typeof obj.difficulty === 'string' ? obj.difficulty.toUpperCase() : obj.difficulty;
  return {
    ...obj,
    id: obj.id ?? obj._id?.toString(),
    difficulty,
    options: Array.isArray(obj.options)
      ? obj.options.map((opt: any) => ({
          ...opt,
          id: opt?.id ?? opt?._id?.toString(),
        }))
      : [],
  };
};

const toGraphTest = (test: any) => {
  const obj = test?.toObject ? test.toObject() : test;
  if (!obj) return obj;
  const totalQuestions =
    obj.totalQuestions ??
    (Array.isArray(obj.sections)
      ? obj.sections.reduce(
          (sum: number, section: any) => sum + (Array.isArray(section.questions) ? section.questions.length : 0),
          0
        )
      : 0);
  return {
    ...obj,
    id: obj.id ?? obj._id?.toString(),
    allowedBatchIds: Array.isArray(obj.allowedBatchIds)
      ? obj.allowedBatchIds.map((id: any) => id?.toString())
      : [],
    totalQuestions,
    sections: Array.isArray(obj.sections)
      ? obj.sections.map((section: any) => ({
          ...section,
          id: section.id ?? section._id?.toString(),
          questionCount:
            section.questionCount ??
            section.randomSelect?.count ??
            (Array.isArray(section.questions) ? section.questions.length : 0),
          poolCount:
            section.randomSelect?.count ??
            section.questionCount ??
            (Array.isArray(section.questions) ? section.questions.length : 0),
          questions: Array.isArray(section.questions)
            ? section.questions
                .filter((question: any) => question && typeof question === 'object')
                .map((question: any) => toGraphQuestion(question))
            : [],
        }))
      : [],
  };
};

const toGraphAttempt = (attempt: any) => {
  const obj = attempt?.toObject ? attempt.toObject() : attempt;
  if (!obj) return obj;
  const status = typeof obj.status === 'string' ? obj.status.toUpperCase().replace('-', '_') : obj.status;
  return {
    ...obj,
    id: obj.id ?? obj._id?.toString(),
    testId: obj.testId?.toString(),
    studentId: obj.studentId?.toString(),
    batchId: obj.batchId?.toString(),
    status,
    answers: Array.isArray(obj.answers)
      ? obj.answers.map((answer: any) => ({
          ...answer,
          questionId: answer.questionId?.toString(),
        }))
      : [],
  };
};

const toGraphNotification = (notification: any) => {
  const obj = notification?.toObject ? notification.toObject() : notification;
  if (!obj) return obj;
  return {
    ...obj,
    id: obj.id ?? obj._id?.toString(),
    userId: obj.userId?.toString(),
  };
};

export interface GraphQLContext {
  user?: ITokenPayload;
  dataloaders?: {
    userLoader: any;
    batchLoader: any;
  };
}

export interface ResolverArgs {
  [key: string]: any;
}

// Sample resolvers structure
export const resolvers = {
  DateTime: DateTimeScalar,
  JSON: JSONScalar,
  Query: {
    // Auth
    me: async (parent: any, args: ResolverArgs, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
        const user = await User.findById(context.user.userId);
        if (!user) throw new Error('User not found');
        return toGraphUser(user);
    },

    // Users
    user: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const user = await User.findById(args.id);
      if (!user) throw new Error('User not found');
      return toGraphUser(user);
    },

    users: async (parent: any, args: { page?: number; limit?: number; role?: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (context.user.role !== 'admin') throw new Error('Forbidden');
      const page = args.page || 1;
      const limit = args.limit || 10;
      const skip = (page - 1) * limit;

      const query: any = { isDeleted: false };
      if (args.role) {
        query.role = args.role.toLowerCase();
      }

      const users = await User.find(query).skip(skip).limit(limit).lean();
      return users.map(toGraphUser);
    },

    searchUsers: async (parent: any, args: { query: string; role?: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (context.user.role !== 'admin') throw new Error('Forbidden');

      const searchQuery = args.query;
      const filter: any = {
        isDeleted: false,
        $or: [
          { email: { $regex: searchQuery, $options: 'i' } },
          { firstName: { $regex: searchQuery, $options: 'i' } },
          { lastName: { $regex: searchQuery, $options: 'i' } },
        ]
      };

      if (args.role) {
        filter.role = args.role.toLowerCase();
      }

      const users = await User.find(filter).limit(20).lean();
      return users.map(toGraphUser);
    },

    // Batches
    batch: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const batch = await Batch.findOne({ _id: args.id, isDeleted: false }).lean();
      return toGraphBatch(batch);
    },
    batches: async (parent: any, args: { page?: number; limit?: number }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const page = args.page || 1;
      const limit = args.limit || 20;
      const skip = (page - 1) * limit;
      const batches = await Batch.find({ isDeleted: false }).skip(skip).limit(limit).lean();
      return batches.map(toGraphBatch);
    },
    myBatches: async (parent: any, args: ResolverArgs, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const batches = await Batch.find({ isDeleted: false, mentorId: context.user.userId }).lean();
      return batches.map(toGraphBatch);
    },

    // Courses
    courses: async (parent: any, args: { page?: number; limit?: number }) => {
      const page = args.page || 1;
      const limit = args.limit || 100;
      const skip = (page - 1) * limit;
      const courses = await Course.find().skip(skip).limit(limit).lean();
      return courses.map(toGraphCourse);
    },
    course: async (parent: any, args: { id: string }) => {
      const course = await Course.findById(args.id).lean();
      return toGraphCourse(course);
    },

    // Tests
    testByShortLink: async (parent: any, args: { shortLink: string }) => {
      const test = await Test.findOne({ shortLink: args.shortLink.toLowerCase(), isDeleted: false })
        .populate('sections.questions')
        .lean();
      return toGraphTest(test);
    },
    test: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const test = await Test.findOne({ _id: args.id, isDeleted: false })
        .populate('sections.questions')
        .lean();
      return toGraphTest(test);
    },
    tests: async (parent: any, args: { page?: number; limit?: number }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const page = args.page || 1;
      const limit = args.limit || 20;
      const skip = (page - 1) * limit;
      const tests = await Test.find({ isDeleted: false })
        .skip(skip)
        .limit(limit)
        .populate('sections.questions')
        .lean();
      return tests.map(toGraphTest);
    },

    // Questions
    question: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const question = await Question.findOne({ _id: args.id, isDeleted: false });
      if (question?.type === 'coding') {
        console.log('[GraphQL question] fetched coding question snapshot:', {
          id: question._id?.toString(),
          supportedLanguages: (question as any).supportedLanguages || [],
          codeTemplatesCount: Array.isArray((question as any).codeTemplates) ? (question as any).codeTemplates.length : 0,
          firstTemplate: Array.isArray((question as any).codeTemplates) ? (question as any).codeTemplates[0] : null
        });
      }
      return toGraphQuestion(question);
    },
    questions: async (
      parent: any,
      args: { page?: number; limit?: number; difficulty?: string; tags?: string[] },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      const page = args.page || 1;
      const limit = args.limit || 20;
      const skip = (page - 1) * limit;
      const filter: any = { isDeleted: false };
      if (args.difficulty) {
        filter.difficulty = args.difficulty.toLowerCase();
      }
      if (args.tags?.length) {
        filter.tags = { $in: args.tags };
      }
      const questions = await Question.find(filter).skip(skip).limit(limit).lean();
      return questions.map(toGraphQuestion);
    },
    searchQuestions: async (parent: any, args: { query: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const searchQuery = args.query;
      const filter: any = {
        isDeleted: false,
        $or: [
          { title: { $regex: searchQuery, $options: 'i' } },
          { content: { $regex: searchQuery, $options: 'i' } },
          { tags: { $regex: searchQuery, $options: 'i' } },
          { course: { $regex: searchQuery, $options: 'i' } },
        ],
      };
      const questions = await Question.find(filter).limit(50).lean();
      return questions.map(toGraphQuestion);
    },

    // Attempts
    attempt: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const attempt = await Attempt.findById(args.id).lean();
      return toGraphAttempt(attempt);
    },
    studentAttempts: async (parent: any, args: { testId: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const attempts = await Attempt.find({ testId: args.testId, studentId: context.user.userId }).lean();
      return attempts.map(toGraphAttempt);
    },
    myAttempts: (parent: any, args: { page?: number; limit?: number }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      // TODO: Implement
    },

    // Reports
    getTestReport: async (parent: any, args: { testId: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');
      return reportService.getTestReport(args.testId);
    },
    getStudentTestReport: async (
      parent: any,
      args: { testId: string; studentId: string },
      context: GraphQLContext
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) {
        if (context.user.userId !== args.studentId) throw new Error('Forbidden');
      }
      return reportService.getStudentTestReport(args.testId, args.studentId);
    },
    getStudentAttemptReports: async (
      parent: any,
      args: { testId: string; studentId: string },
      context: GraphQLContext
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) {
        if (context.user.userId !== args.studentId) throw new Error('Forbidden');
      }
      return reportService.getStudentAttemptReports(args.testId, args.studentId);
    },
    getStudentDashboard: async (parent: any, args: { studentId: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) {
        if (context.user.userId !== args.studentId) throw new Error('Forbidden');
      }
      return reportService.getStudentDashboard(args.studentId);
    },
    getAdminDashboard: async (parent: any, args: ResolverArgs, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (context.user.role !== 'admin') throw new Error('Forbidden');
      return reportService.getAdminDashboard();
    },
    getTestAttempts: async (parent: any, args: { testId: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');
      return reportService.getTestAttempts(args.testId);
    },
    myNotifications: async (
      parent: any,
      args: { limit?: number; unreadOnly?: boolean },
      context: GraphQLContext
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      const notifications = await notificationService.getNotifications(
        context.user.userId,
        args.limit ?? 20,
        Boolean(args.unreadOnly)
      );
      return notifications.map(toGraphNotification);
    },
    getLiveTestMonitor: async (parent: any, args: { testId: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');
      return reportService.getLiveTestMonitor(args.testId);
    },
  },

  Mutation: {
    // Auth
    login: async (parent: any, args: { email: string; password: string }) => {
      const identifier = args.email.trim();
      const emailIdentifier = identifier.includes('@') ? identifier.toLowerCase() : null;

      const user = await User.findOne({
        isDeleted: false,
        $or: [
          emailIdentifier ? { email: emailIdentifier } : { email: '__invalid__' },
          { rollNumber: identifier }
        ]
      }).select('+password');
      if (!user) {
        throw new Error('Invalid email or password');
      }

      const passwordMatch = await authService.comparePassword(args.password, user.password);
      if (!passwordMatch) {
        throw new Error('Invalid email or password');
      }

      const accessToken = authService.generateAccessToken(user);
      const refreshToken = authService.generateRefreshToken(user);

      // Update last login
      await User.findByIdAndUpdate(user._id, { lastLogin: new Date() });

      return {
        user: toGraphUser(user),
        accessToken,
        refreshToken,
      };
    },
    refreshToken: async (parent: any, args: { refreshToken: string }) => {
      const payload = authService.verifyRefreshToken(args.refreshToken);
      if (!payload) {
        throw new Error('Unauthorized');
      }

      const user = await User.findById(payload.userId);
      if (!user || user.isDeleted || !user.isActive) {
        throw new Error('Unauthorized');
      }

      const accessToken = authService.generateAccessToken(user);
      const newRefreshToken = authService.generateRefreshToken(user);

      return {
        user: toGraphUser(user),
        accessToken,
        refreshToken: newRefreshToken,
      };
    },

    logout: () => true,

    // Users
    createUser: async (parent: any, args: any, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (context.user.role !== 'admin') throw new Error('Forbidden');
      
      const existingUser = await User.findOne({
        $or: [
          { email: args.email.toLowerCase() },
          args.rollNumber ? { rollNumber: args.rollNumber } : { rollNumber: '__invalid__' }
        ]
      });
      if (existingUser) {
        throw new Error('User with this email or roll number already exists');
      }
    
      // Generate temporary password
      const tempPassword = Math.random().toString(36).slice(-8);
    
      const newUser = await User.create({
        email: args.email.toLowerCase(),
        rollNumber: args.rollNumber || undefined,
        firstName: args.firstName,
        lastName: args.lastName,
        phone: args.phone,
        role: args.role.toLowerCase(),
        password: tempPassword,
        isActive: true,
        isDeleted: false,
        createdBy: context.user.userId,
      });
    
      logger.info(`User created: ${newUser.email}`);
      return toGraphUser(newUser);
    },

    updateUser: async (parent: any, args: {
      id: string;
      firstName?: string;
      lastName?: string;
      phone?: string;
      rollNumber?: string;
    }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (context.user.role !== 'admin') throw new Error('Forbidden');

      const updateData: any = {};
      if (args.firstName) updateData.firstName = args.firstName;
      if (args.lastName) updateData.lastName = args.lastName;
      if (args.phone) updateData.phone = args.phone;
      if (args.rollNumber) updateData.rollNumber = args.rollNumber;
      updateData.updatedBy = context.user.userId;

      const updatedUser = await User.findByIdAndUpdate(args.id, updateData, { new: true });
      if (!updatedUser) throw new Error('User not found');
      return toGraphUser(updatedUser);
    },

    updateUserRole: async (parent: any, args: { id: string; role: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (context.user.role !== 'admin') throw new Error('Forbidden');

      const updatedUser = await User.findByIdAndUpdate(
        args.id,
        { role: args.role.toLowerCase(), updatedBy: context.user.userId },
        { new: true }
      );

      if (!updatedUser) throw new Error('User not found');
      return toGraphUser(updatedUser);
    },

    deleteUser: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (context.user.role !== 'admin') throw new Error('Forbidden');

      await User.findByIdAndUpdate(args.id, { isDeleted: true, updatedBy: context.user.userId });
      return true;
    },

    resetUserPassword: async (parent: any, args: { id: string; newPassword: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (context.user.role !== 'admin') throw new Error('Forbidden');

      if (!args.newPassword || args.newPassword.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }

      const updated = await User.findById(args.id).select('+password');

      if (!updated) throw new Error('User not found');

      updated.password = args.newPassword;
      updated.updatedBy = new Types.ObjectId(context.user.userId);
      await updated.save();
      return true;
    },

    resetAllPasswords: async (parent: any, args: { newPassword: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (context.user.role !== 'admin') throw new Error('Forbidden');

      if (!args.newPassword || args.newPassword.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }

      const users = await User.find({ isDeleted: false }).select('+password');
      const updatedBy = new Types.ObjectId(context.user.userId);

      for (const user of users) {
        user.password = args.newPassword;
        user.updatedBy = updatedBy;
        await user.save();
      }

      return users.length;
    },

    markNotificationRead: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const updated = await notificationService.markNotificationRead(context.user.userId, args.id);
      if (!updated) throw new Error('Notification not found');
      return toGraphNotification(updated);
    },
    markAllNotificationsRead: async (parent: any, args: ResolverArgs, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      return notificationService.markAllNotificationsRead(context.user.userId);
    },

    // Batches
    createBatch: async (parent: any, args: any, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const user = context.user;
      if (user.role !== 'admin') throw new Error('Forbidden');
      const code = args.code || `BATCH${Math.floor(1000 + Math.random() * 9000)}`;
      const created = await Batch.create({
        name: args.name,
        description: args.description,
        code,
        startDate: args.startDate,
        endDate: args.endDate,
        course: args.course,
        capacity: args.capacity,
        isActive: typeof args.isActive === 'boolean' ? args.isActive : true,
        createdBy: user.userId,
        mentorId: user.userId,
        isDeleted: false,
      });
      return toGraphBatch(created);
    },
    updateBatch: async (parent: any, args: any, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const user = context.user;
      if (user.role !== 'admin') throw new Error('Forbidden');
      const updateData: any = {};
      if (args.name) updateData.name = args.name;
      if (args.description !== undefined) updateData.description = args.description;
      if (args.startDate) updateData.startDate = args.startDate;
      if (args.endDate) updateData.endDate = args.endDate;
      if (typeof args.isActive === 'boolean') updateData.isActive = args.isActive;
      updateData.updatedBy = user.userId;
      const updated = await Batch.findByIdAndUpdate(args.id, updateData, { new: true });
      return toGraphBatch(updated);
    },
    deleteBatch: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const user = context.user;
      if (user.role !== 'admin') throw new Error('Forbidden');
      await Batch.findByIdAndUpdate(args.id, { isDeleted: true, updatedBy: user.userId });
      return true;
    },
    assignStudentToBatch: async (
      parent: any,
      args: { batchId: string; studentIds: string[] },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      const user = context.user;
      if (user.role !== 'admin') throw new Error('Forbidden');
      await Batch.findByIdAndUpdate(args.batchId, { studentIds: args.studentIds, updatedBy: user.userId });
      return true;
    },
    removeStudentFromBatch: async (
      parent: any,
      args: { batchId: string; studentIds: string[] },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      const user = context.user;
      if (user.role !== 'admin') throw new Error('Forbidden');
      await Batch.findByIdAndUpdate(args.batchId, { $pull: { studentIds: { $in: args.studentIds } } });
      return true;
    },
    assignStudentsToBatch: async (
      parent: any,
      args: { batchId: string; studentIds: string[] },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      const user = context.user;
      if (user.role !== 'admin') throw new Error('Forbidden');
      await Batch.findByIdAndUpdate(args.batchId, { studentIds: args.studentIds, updatedBy: user.userId });
      return true;
    },
    disableBatch: async (parent: any, args: { id: string; isActive: boolean }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const user = context.user;
      if (user.role !== 'admin') throw new Error('Forbidden');
      const updated = await Batch.findByIdAndUpdate(
        args.id,
        { isActive: args.isActive, updatedBy: user.userId },
        { new: true },
      );
      return toGraphBatch(updated);
    },
    bulkCreateBatch: async (parent: any, args: { batches: any[] }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const user = context.user;
      if (user.role !== 'admin') throw new Error('Forbidden');
      const payload = args.batches.map((batch) => ({
        name: batch.name,
        description: batch.description,
        code: batch.code || `BATCH${Math.floor(1000 + Math.random() * 9000)}`,
        startDate: batch.startDate,
        endDate: batch.endDate,
        isActive: typeof batch.isActive === 'boolean' ? batch.isActive : true,
        createdBy: user.userId,
        mentorId: user.userId,
        isDeleted: false,
      }));
      const created = await Batch.insertMany(payload);
      return created.map(toGraphBatch);
    },

    // Tests
    createTest: async (parent: any, args: any, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');

      const shortLink = await testService.ensureUniqueShortLink(args.title, args.shortLink);

      const created = await Test.create({
        title: args.title,
        description: args.description,
        startDateTime: args.startDateTime,
        endDateTime: args.endDateTime,
        duration: args.duration,
        shortLink,
        sections: [],
        allowedBatchIds: [],
        totalMarks: 0,
        totalQuestions: 0,
        createdBy: context.user.userId,
        updatedBy: context.user.userId,
        isPublished: false,
        isDeleted: false,
      });

      return toGraphTest(created);
    },
    updateTest: async (parent: any, args: any, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');

      const existing = await Test.findById(args.id);
      if (!existing) throw new Error('Test not found');
      const isStarted = testService.isStarted(existing);

      if (isStarted) {
        if (args.title !== undefined && args.title !== existing.title) {
          throw new Error('Test already started. Title cannot be changed');
        }
        if (
          args.startDateTime !== undefined &&
          new Date(args.startDateTime).getTime() !== new Date(existing.startDateTime).getTime()
        ) {
          throw new Error('Test already started. Start date cannot be changed');
        }
      }

      const updateData: any = { updatedBy: context.user.userId };
      if (args.title !== undefined) updateData.title = args.title;
      if (args.description !== undefined) updateData.description = args.description;
      if (args.startDateTime !== undefined) updateData.startDateTime = args.startDateTime;
      if (args.endDateTime !== undefined) updateData.endDateTime = args.endDateTime;
      if (args.duration !== undefined) updateData.duration = args.duration;

      const durationChanged =
        args.duration !== undefined && Number(args.duration) !== Number(existing.duration);

      const updated = await Test.findByIdAndUpdate(args.id, updateData, { new: true }).populate('sections.questions');

      if (durationChanged) {
        const nextTotalSeconds = Number(args.duration) * 60;
        await Attempt.updateMany(
          { testId: existing._id, status: 'in-progress' },
          { totalDuration: nextTotalSeconds }
        );

        const isLive = await Attempt.exists({ testId: existing._id, status: 'in-progress' });
        socketService.emitTestUpdate(existing._id.toString(), {
          type: 'duration-updated',
          testId: existing._id.toString(),
          durationMinutes: Number(args.duration),
          endDateTime: updated?.endDateTime,
          isLive: Boolean(isLive)
        });
      } else if (args.endDateTime !== undefined) {
        socketService.emitTestUpdate(existing._id.toString(), {
          type: 'duration-updated',
          testId: existing._id.toString(),
          durationMinutes: Number(updated?.duration ?? existing.duration),
          endDateTime: updated?.endDateTime,
          isLive: false
        });
      }

      return toGraphTest(updated);
    },
    updateTestSecurity: async (parent: any, args: any, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');

      const existing = await Test.findById(args.id);
      if (!existing) throw new Error('Test not found');
      const updateData: any = { updatedBy: context.user.userId };
      if (args.allowedBatchIds !== undefined) updateData.allowedBatchIds = args.allowedBatchIds;
      if (args.settings !== undefined) updateData.settings = args.settings;

      const updated = await Test.findByIdAndUpdate(args.id, updateData, { new: true }).populate('sections.questions');
      socketService.emitTestUpdate(existing._id.toString(), {
        type: 'security-updated',
        testId: existing._id.toString(),
        updatedAt: new Date().toISOString()
      });
      return toGraphTest(updated);
    },
    deleteTest: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');
      await Test.findByIdAndUpdate(args.id, { isDeleted: true, updatedBy: context.user.userId });
      return true;
    },
    publishTest: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');
      const existing = await Test.findById(args.id);
      if (!existing) throw new Error('Test not found');
      const wasPublished = Boolean(existing.isPublished);
      await Test.findByIdAndUpdate(args.id, { isPublished: true, updatedBy: context.user.userId });

      if (!wasPublished) {
        const updated = await Test.findById(args.id).lean();
        await notificationService.notifyTestPublished(updated);
      }
      return true;
    },
    addSectionToTest: async (parent: any, args: { testId: string; section: any }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');

      const test = await Test.findById(args.testId);
      if (!test) throw new Error('Test not found');
      const section = args.section || {};
      const questions = Array.isArray(section.questions) ? section.questions : [];
      questions.forEach((questionId: string) => testService.ensureNoDuplicateQuestions(test, questionId));

      const payload = await testService.buildSectionPayload(section, section.order || test.sections.length + 1);
      test.sections.push(payload as any);

      const totals = testService.computeTotals(test.sections as any);
      test.totalMarks = totals.totalMarks;
      test.totalQuestions = totals.totalQuestions;
      test.updatedBy = context.user.userId as any;
      await test.save();

      socketService.emitTestUpdate(test._id.toString(), {
        type: 'questions-updated',
        testId: test._id.toString(),
        updatedAt: new Date().toISOString()
      });

      const populated = await Test.findById(args.testId).populate('sections.questions');
      return toGraphTest(populated);
    },
    addQuestionToSection: async (
      parent: any,
      args: { testId: string; sectionId: string; questionId: string },
      context: GraphQLContext
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');

      const test = await Test.findById(args.testId);
      if (!test) throw new Error('Test not found');
      const section = test.sections.find(
        (item: any) => item?._id?.toString() === args.sectionId.toString()
      ) as any;
      if (!section) throw new Error('Section not found');

      testService.ensureNoDuplicateQuestions(test, args.questionId);
      section.questions = [...(section.questions || []), args.questionId] as any;

      const rebuilt = await testService.buildSectionPayload(
        {
          title: section.title,
          description: section.description,
          questions: section.questions,
          duration: section.duration,
          shuffleQuestions: section.shuffleQuestions,
          poolCount: section.randomSelect?.count,
          randomSelect: section.randomSelect
        },
        section.order
      );
      section.totalMarks = rebuilt.totalMarks;
      section.totalQuestions = rebuilt.totalQuestions;
      section.randomSelect = rebuilt.randomSelect;

      const totals = testService.computeTotals(test.sections as any);
      test.totalMarks = totals.totalMarks;
      test.totalQuestions = totals.totalQuestions;
      test.updatedBy = context.user.userId as any;
      await test.save();

      const updated = await Test.findById(args.testId).populate('sections.questions');
      socketService.emitTestUpdate(test._id.toString(), {
        type: 'questions-updated',
        testId: test._id.toString(),
        updatedAt: new Date().toISOString()
      });
      return toGraphTest(updated);
    },
    updateTestSection: async (
      parent: any,
      args: { testId: string; sectionId: string; section: any },
      context: GraphQLContext
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');

      const test = await Test.findById(args.testId);
      if (!test) throw new Error('Test not found');
      const section = test.sections.find(
        (item: any) => item?._id?.toString() === args.sectionId.toString()
      ) as any;
      if (!section) throw new Error('Section not found');

      const payload = args.section || {};
      const nextQuestions = Array.isArray(payload.questions) ? payload.questions : section.questions || [];

      testService.ensureNoDuplicateQuestionsInTest(test, nextQuestions, args.sectionId);

      const rebuilt = await testService.buildSectionPayload(
        {
          title: payload.title ?? section.title,
          description: payload.description ?? section.description,
          questions: nextQuestions,
          duration: payload.duration ?? section.duration,
          shuffleQuestions: payload.shuffleQuestions ?? section.shuffleQuestions,
          poolCount: payload.poolCount ?? payload.randomSelect?.count ?? section.randomSelect?.count,
          randomSelect: payload.randomSelect
        },
        payload.order ?? section.order
      );

      section.title = rebuilt.title;
      section.description = rebuilt.description;
      section.questions = rebuilt.questions;
      section.duration = rebuilt.duration;
      section.totalMarks = rebuilt.totalMarks;
      section.totalQuestions = rebuilt.totalQuestions;
      section.order = rebuilt.order;
      section.shuffleQuestions = rebuilt.shuffleQuestions;
      section.randomSelect = rebuilt.randomSelect;

      const totals = testService.computeTotals(test.sections as any);
      test.totalMarks = totals.totalMarks;
      test.totalQuestions = totals.totalQuestions;
      test.updatedBy = context.user.userId as any;
      await test.save();

      const updated = await Test.findById(args.testId).populate('sections.questions');
      socketService.emitTestUpdate(test._id.toString(), {
        type: 'questions-updated',
        testId: test._id.toString(),
        updatedAt: new Date().toISOString()
      });
      return toGraphTest(updated);
    },
    deleteTestSection: async (
      parent: any,
      args: { testId: string; sectionId: string },
      context: GraphQLContext
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');

      const test = await Test.findById(args.testId);
      if (!test) throw new Error('Test not found');
      test.sections = test.sections.filter(
        (item: any) => item?._id?.toString() !== args.sectionId.toString()
      ) as any;

      const totals = testService.computeTotals(test.sections as any);
      test.totalMarks = totals.totalMarks;
      test.totalQuestions = totals.totalQuestions;
      test.updatedBy = context.user.userId as any;
      await test.save();

      const updated = await Test.findById(args.testId).populate('sections.questions');
      socketService.emitTestUpdate(test._id.toString(), {
        type: 'questions-updated',
        testId: test._id.toString(),
        updatedAt: new Date().toISOString()
      });
      return toGraphTest(updated);
    },
    cloneTest: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');

      const source = await Test.findById(args.id);
      if (!source) throw new Error('Test not found');

      const shortLink = await testService.ensureUniqueShortLink(source.title);
      const startDateTime = new Date();
      const endDateTime = new Date(startDateTime.getTime() + source.duration * 60 * 1000);

      const clonedSections = testService.cloneSections(source.sections as any);
      const totals = testService.computeTotals(clonedSections as any);

      const cloned = await Test.create({
        title: source.title,
        description: source.description,
        startDateTime,
        endDateTime,
        duration: source.duration,
        shortLink,
        sections: clonedSections,
        allowedBatchIds: source.allowedBatchIds || [],
        totalMarks: totals.totalMarks,
        totalQuestions: totals.totalQuestions,
        createdBy: context.user.userId,
        updatedBy: context.user.userId,
        isPublished: false,
        isDeleted: false,
        settings: source.settings
      });

      const populated = await Test.findById(cloned.id).populate('sections.questions');
      return toGraphTest(populated);
    },

    // Questions
    createQuestion: async (parent: any, args: any, context: GraphQLContext) => {
      console.log('createQuestion resolver called', { hasContext: !!context, hasUser: !!context.user, args });
      
      if (!context.user) {
        console.error('createQuestion: No user in context');
        throw new Error('Unauthorized');
      }
      
      if (!['admin', 'mentor'].includes(context.user.role)) {
        console.error('createQuestion: User role not authorized', { role: context.user.role });
        throw new Error('Forbidden');
      }

      const normalizedType = typeof args.type === 'string' ? args.type.toLowerCase() : 'mcq';
      const type = ['mcq', 'single_word', 'file_upload', 'coding', 'web'].includes(normalizedType)
        ? normalizedType
        : 'mcq';

      let options = Array.isArray(args.options) ? args.options : [];
      let correctAnswers: string[] = [];

      if (type === 'mcq') {
        correctAnswers = options.filter((opt: any) => opt.isCorrect).map((opt: any) => opt.value);
      } else if (type === 'single_word') {
        options = [];
        correctAnswers = Array.isArray(args.correctAnswers)
          ? args.correctAnswers.map((value: string) => value?.trim()).filter(Boolean)
          : [];
      } else {
        options = [];
        correctAnswers = [];
      }

      const incomingTestCases = asArray(args.testCases);
      const incomingSupportedLanguages = asArray(args.supportedLanguages);
      const incomingCodeTemplates = asArray(args.codeTemplates);

      const testCases = type === 'coding' && incomingTestCases.length > 0
        ? incomingTestCases.map((tc: any) => ({
            input: String(tc.input ?? ''),
            expectedOutput: String(tc.expectedOutput ?? ''),
            marks: Number(tc.marks ?? 0),
            isHidden: Boolean(tc.isHidden),
          }))
        : [];

      const allowedLanguages = ['c', 'cpp', 'java', 'csharp', 'javascript', 'python', 'sql'];
      const normalizedSupportedLanguages = incomingSupportedLanguages.length > 0
        ? incomingSupportedLanguages
            .map((language: any) => String(language ?? '').toLowerCase())
            .filter((language: string) => allowedLanguages.includes(language))
        : [];

      const codeTemplates = type === 'coding' && incomingCodeTemplates.length > 0
        ? incomingCodeTemplates
            .map((template: any) => ({
              language: String(template?.language ?? '').toLowerCase(),
              headCode: String(template?.headCode ?? ''),
              bodyCode: String(template?.bodyCode ?? ''),
              tailCode: String(template?.tailCode ?? ''),
            }))
            .filter((template: any) => allowedLanguages.includes(template.language))
        : [];
      const supportedLanguages = type === 'coding'
        ? (normalizedSupportedLanguages.length > 0
            ? normalizedSupportedLanguages
            : codeTemplates.map((template: any) => template.language))
        : [];

      const webCodeTemplate = type === 'web' && args.webCodeTemplate && typeof args.webCodeTemplate === 'object'
        ? {
            html: String(args.webCodeTemplate.html ?? ''),
            css: String(args.webCodeTemplate.css ?? ''),
            javascript: String(args.webCodeTemplate.javascript ?? ''),
          }
        : { html: '', css: '', javascript: '' };

      const incomingEvaluators = asArray(args.evaluators);
      const evaluators = type === 'web' && incomingEvaluators.length > 0
        ? incomingEvaluators.map((evaluator: any) => ({
            description: String(evaluator?.description ?? ''),
            evaluatorCode: String(evaluator?.evaluatorCode ?? ''),
            marks: Number(evaluator?.marks ?? 0),
          }))
        : [];

      try {
        const created = await Question.create({
          title: args.title,
          content: args.content,
          type,
          difficulty: args.difficulty.toLowerCase(),
          marks: args.marks,
          options,
          correctAnswers,
          tags: args.tags || [],
          course: args.course,
          keywords: args.keywords || [],
          imageUrl: args.imageUrl,
          supportedLanguages,
          codeTemplates,
          webCodeTemplate,
          evaluators,
          isPublic: typeof args.isPublic === 'boolean' ? args.isPublic : false,
          testCases,
          createdBy: context.user.userId,
          updatedBy: context.user.userId,
        });
        console.log('Question created successfully:', created._id);
        return toGraphQuestion(created);
      } catch (error) {
        console.error('Failed to create question:', error);
        throw error;
      }
    },
    updateQuestion: async (parent: any, args: any, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');

      const updateData: any = { updatedBy: context.user.userId };
      if (args.title !== undefined) updateData.title = args.title;
      if (args.content !== undefined) updateData.content = args.content;
      if (args.marks !== undefined) updateData.marks = args.marks;
      if (args.difficulty !== undefined) updateData.difficulty = args.difficulty.toLowerCase();
      if (args.type !== undefined) {
        const normalizedType = typeof args.type === 'string' ? args.type.toLowerCase() : 'mcq';
        updateData.type = ['mcq', 'single_word', 'file_upload', 'coding', 'web'].includes(normalizedType)
          ? normalizedType
          : 'mcq';
      }

      const nextType = updateData.type ?? undefined;
      if (args.options !== undefined) {
        updateData.options = args.options;
        if (!nextType || nextType === 'mcq') {
          updateData.correctAnswers = Array.isArray(args.options)
            ? args.options.filter((opt: any) => opt.isCorrect).map((opt: any) => opt.value)
            : [];
        }
      }

      if (args.correctAnswers !== undefined) {
        updateData.correctAnswers = Array.isArray(args.correctAnswers)
          ? args.correctAnswers.map((value: string) => value?.trim()).filter(Boolean)
          : [];
      }

      if (nextType === 'single_word' || nextType === 'file_upload' || nextType === 'coding' || nextType === 'web') {
        updateData.options = [];
        if (nextType === 'file_upload' || nextType === 'coding' || nextType === 'web') {
          updateData.correctAnswers = [];
        }
      }

      if (args.webCodeTemplate !== undefined) {
        updateData.webCodeTemplate = args.webCodeTemplate && typeof args.webCodeTemplate === 'object'
          ? {
              html: String(args.webCodeTemplate.html ?? ''),
              css: String(args.webCodeTemplate.css ?? ''),
              javascript: String(args.webCodeTemplate.javascript ?? ''),
            }
          : { html: '', css: '', javascript: '' };
      }

      if (args.evaluators !== undefined) {
        const incomingEvaluators = asArray(args.evaluators);
        updateData.evaluators = incomingEvaluators.length > 0
          ? incomingEvaluators.map((evaluator: any) => ({
              description: String(evaluator?.description ?? ''),
              evaluatorCode: String(evaluator?.evaluatorCode ?? ''),
              marks: Number(evaluator?.marks ?? 0),
            }))
          : [];
      }

      if (nextType && nextType !== 'web') {
        updateData.webCodeTemplate = { html: '', css: '', javascript: '' };
        updateData.evaluators = [];
      }
      if (args.testCases !== undefined) {
        const incomingTestCases = asArray(args.testCases);
        updateData.testCases = incomingTestCases.length > 0
          ? incomingTestCases.map((tc: any) => ({
              input: String(tc.input ?? ''),
              expectedOutput: String(tc.expectedOutput ?? ''),
              marks: Number(tc.marks ?? 0),
              isHidden: Boolean(tc.isHidden),
            }))
          : [];
      }
      if (args.supportedLanguages !== undefined) {
        const allowedLanguages = ['c', 'cpp', 'java', 'csharp', 'javascript', 'python', 'sql'];
        const incomingSupportedLanguages = asArray(args.supportedLanguages);
        updateData.supportedLanguages = incomingSupportedLanguages.length > 0
          ? incomingSupportedLanguages
              .map((language: any) => String(language ?? '').toLowerCase())
              .filter((language: string) => allowedLanguages.includes(language))
          : [];
      }
      if (args.codeTemplates !== undefined) {
        const allowedLanguages = ['c', 'cpp', 'java', 'csharp', 'javascript', 'python', 'sql'];
        const incomingCodeTemplates = asArray(args.codeTemplates);
        updateData.codeTemplates = incomingCodeTemplates.length > 0
          ? incomingCodeTemplates
              .map((template: any) => ({
                language: String(template?.language ?? '').toLowerCase(),
                headCode: String(template?.headCode ?? ''),
                bodyCode: String(template?.bodyCode ?? ''),
                tailCode: String(template?.tailCode ?? ''),
              }))
              .filter((template: any) => allowedLanguages.includes(template.language))
          : [];
      }
      if (nextType === 'coding') {
        const hasSupportedLanguages = Array.isArray(updateData.supportedLanguages) && updateData.supportedLanguages.length > 0;
        const hasCodeTemplates = Array.isArray(updateData.codeTemplates) && updateData.codeTemplates.length > 0;
        if (!hasSupportedLanguages && hasCodeTemplates) {
          updateData.supportedLanguages = updateData.codeTemplates.map((template: any) => template.language);
        }
      }
      if (nextType && nextType !== 'coding') {
        updateData.supportedLanguages = [];
        updateData.codeTemplates = [];
      }
      if (args.tags !== undefined) updateData.tags = args.tags;
      if (args.course !== undefined) updateData.course = args.course;
      if (args.isPublic !== undefined) updateData.isPublic = args.isPublic;
      if (args.keywords !== undefined) updateData.keywords = args.keywords;
      if (args.imageUrl !== undefined) updateData.imageUrl = args.imageUrl;

      if ((nextType === 'coding' || args.type === 'coding' || args.codeTemplates !== undefined) && Array.isArray(args.codeTemplates)) {
        console.log('[GraphQL updateQuestion] incoming coding templates:', {
          id: args.id,
          supportedLanguages: args.supportedLanguages,
          codeTemplatesCount: args.codeTemplates.length,
          firstTemplate: args.codeTemplates[0] || null
        });
      }

      const updated = await Question.findByIdAndUpdate(args.id, updateData, { new: true });

      if (updated?.type === 'coding') {
        console.log('[GraphQL updateQuestion] updated coding question snapshot:', {
          id: updated._id?.toString(),
          supportedLanguages: (updated as any).supportedLanguages || [],
          codeTemplatesCount: Array.isArray((updated as any).codeTemplates) ? (updated as any).codeTemplates.length : 0,
          firstTemplate: Array.isArray((updated as any).codeTemplates) ? (updated as any).codeTemplates[0] : null
        });
      }

      // Notify students in any live test that contains this question
      try {
        const affectedTests = await Test.find({
          isDeleted: false,
          'sections.questions': args.id
        }).select('_id').lean();

        for (const test of affectedTests) {
          socketService.emitTestUpdate(test._id.toString(), {
            type: 'questions-updated',
            testId: test._id.toString(),
            questionId: args.id,
            updatedAt: new Date().toISOString()
          });
        }
      } catch (e) {
        logger.warn('Failed to emit question update socket events', e);
      }

      return toGraphQuestion(updated);
    },
    cloneQuestion: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');

      const original = await Question.findById(args.id);
      if (!original) throw new Error('Question not found');

      const cloned = await Question.create({
        title: `${original.title} (Copy)` ,
        description: original.description,
        type: original.type,
        content: original.content,
        options: original.options,
        correctAnswers: original.correctAnswers,
        marks: original.marks,
        negativeMarks: original.negativeMarks,
        difficulty: original.difficulty,
        tags: original.tags,
        course: original.course,
        keywords: original.keywords,
        imageUrl: original.imageUrl,
        supportedLanguages: original.supportedLanguages || [],
        codeTemplates: original.codeTemplates || [],
        isPublic: original.isPublic,
        createdBy: context.user.userId,
        updatedBy: context.user.userId,
        parentQuestionId: original._id,
        version: (original.version || 1) + 1,
      });

      return toGraphQuestion(cloned);
    },
    deleteQuestion: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');
      await Question.findByIdAndUpdate(args.id, { isDeleted: true, updatedBy: context.user.userId });
      return true;
    },
    bulkImportQuestions: async (parent: any, args: { questions: any[] }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const user = context.user;
      if (!['admin', 'mentor'].includes(user.role)) throw new Error('Forbidden');

      if (!Array.isArray(args.questions) || args.questions.length === 0) {
        throw new Error('No questions provided');
      }

      const payload = args.questions.map((q) => {
        const options = Array.isArray(q.options)
          ? q.options.filter((opt: any) => opt && opt.label && opt.value)
          : [];

        if (!q.title || !q.content || !q.course) {
          throw new Error('Each question requires title, content, and course.');
        }

        if (options.length < 2) {
          throw new Error('Each question must include at least two options.');
        }

        return {
          title: q.title,
          content: q.content,
          difficulty: (q.difficulty || 'medium').toLowerCase(),
          marks: Number(q.marks || 1),
          options,
          correctAnswers: options.filter((opt: any) => opt.isCorrect).map((opt: any) => opt.value),
          tags: q.tags || [],
          course: q.course,
          keywords: q.keywords || [],
          imageUrl: q.imageUrl,
          isPublic: false,
          createdBy: user.userId,
          updatedBy: user.userId,
          isDeleted: false,
        };
      });

      await Question.insertMany(payload);
      return true;
    },

    // Attempts
    startAttempt: async (parent: any, args: { testId: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');

      const test = await Test.findById(args.testId).lean();
      if (!test || test.isDeleted) throw new Error('Test not found');

      // Find latest attempt regardless of status
      const latestAttempt = await Attempt.findOne({
        testId: args.testId,
        studentId: context.user.userId,
        isDeleted: false,
      }).sort({ createdAt: -1 });

      if (latestAttempt) {
        if (latestAttempt.status === 'in-progress') {
          const now = new Date();
          const durationSeconds = latestAttempt.totalDuration;
          const startedAt = new Date(latestAttempt.startedAt);
          const deadline = new Date(startedAt.getTime() + durationSeconds * 1000);
          const testEnd = test.endDateTime ? new Date(test.endDateTime) : null;
          const effectiveDeadline = testEnd && testEnd < deadline ? testEnd : deadline;

          if (now >= effectiveDeadline) {
            latestAttempt.status = 'submitted';
            latestAttempt.submittedAt = now;
            latestAttempt.activityLog = [
              ...(latestAttempt.activityLog || []),
              {
                action: 'submit',
                timestamp: now,
                details: 'Auto-submitted on re-entry: exam time had expired'
              }
            ];
            await latestAttempt.save();
            throw new Error('ALREADY_SUBMITTED: Test already submitted');
          }

          return toGraphAttempt(latestAttempt);
        }

        if (latestAttempt.status === 'submitted') {
          // Re-attempt is only allowed if admin/mentor has explicitly granted it per student
          if (!latestAttempt.reattemptGranted) {
            throw new Error('ALREADY_SUBMITTED: Test already submitted');
          }
          // Reattempt limit still applies
          const totalAttempts = await Attempt.countDocuments({
            testId: args.testId,
            studentId: context.user.userId,
            isDeleted: false,
          });
          if (test.settings?.reattemptLimit && totalAttempts >= Number(test.settings.reattemptLimit)) {
            throw new Error('Reattempt limit reached for this test');
          }
          // Consume the grant
          latestAttempt.reattemptGranted = false;
          await latestAttempt.save();
        }
      }

      const user = await User.findById(context.user.userId).lean();
      const batchId = user?.batchIds?.[0] || test.allowedBatchIds?.[0];
      if (!batchId) throw new Error('No batch assigned');

      // Check for any extra time grant on the latest submitted attempt
      const extraSeconds = latestAttempt?.extraTimeGrantedMinutes
        ? Number(latestAttempt.extraTimeGrantedMinutes) * 60
        : 0;

      const attempt = await Attempt.create({
        testId: args.testId,
        studentId: context.user.userId,
        batchId,
        status: 'in-progress',
        totalDuration: (test.duration || 0) * 60 + extraSeconds,
        answers: [],
        totalMarks: test.totalMarks || 0,
        marksObtained: 0,
        percentage: 0,
      });

      socketService.emitLiveMonitorUpdate(args.testId, {
        type: 'attempt-started',
        attemptId: attempt._id?.toString(),
        status: 'IN_PROGRESS',
        updatedAt: new Date().toISOString()
      });

      return toGraphAttempt(attempt);
    },
    saveAnswer: async (
      parent: any,
      args: { attemptId: string; questionId: string; answer: string },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      const attempt = await Attempt.findById(args.attemptId);
      if (!attempt) throw new Error('Attempt not found');

      const existing = attempt.answers.find(
        (ans) => ans.questionId?.toString() === args.questionId,
      );

      if (existing) {
        existing.selectedAnswer = args.answer;
        existing.lastUpdatedAt = new Date();
      } else {
        attempt.answers.push({
          questionId: args.questionId as any,
          selectedAnswer: args.answer,
          markedForReview: false,
          timeSpentSeconds: 0,
          lastUpdatedAt: new Date(),
        } as any);
      }

      await attempt.save();
      socketService.emitLiveMonitorUpdate(attempt.testId?.toString(), {
        type: 'attempt-updated',
        attemptId: attempt._id?.toString(),
        status: attempt.status?.toUpperCase().replace('-', '_'),
        updatedAt: new Date().toISOString()
      });
      return true;
    },
    markForReview: async (
      parent: any,
      args: { attemptId: string; questionId: string },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      const attempt = await Attempt.findById(args.attemptId);
      if (!attempt) throw new Error('Attempt not found');

      const existing = attempt.answers.find(
        (ans) => ans.questionId?.toString() === args.questionId,
      );

      if (existing) {
        existing.markedForReview = !existing.markedForReview;
        existing.lastUpdatedAt = new Date();
      } else {
        attempt.answers.push({
          questionId: args.questionId as any,
          selectedAnswer: undefined,
          markedForReview: true,
          timeSpentSeconds: 0,
          lastUpdatedAt: new Date(),
        } as any);
      }

      await attempt.save();
      socketService.emitLiveMonitorUpdate(attempt.testId?.toString(), {
        type: 'attempt-updated',
        attemptId: attempt._id?.toString(),
        status: attempt.status?.toUpperCase().replace('-', '_'),
        updatedAt: new Date().toISOString()
      });
      return true;
    },
    grantStudentReattempt: async (
      parent: any,
      args: { testId: string; studentId: string },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');

      const latestAttempt = await Attempt.findOne({
        testId: args.testId,
        studentId: args.studentId,
        status: 'submitted',
        isDeleted: false,
      }).sort({ createdAt: -1 });

      if (!latestAttempt) throw new Error('No submitted attempt found for this student');

      latestAttempt.reattemptGranted = true;
      await latestAttempt.save();
      return true;
    },
    grantStudentExtraTime: async (
      parent: any,
      args: { testId: string; studentId: string; extraMinutes: number },
      context: GraphQLContext,
    ) => {
      if (!context.user) throw new Error('Unauthorized');
      if (!['admin', 'mentor'].includes(context.user.role)) throw new Error('Forbidden');

      if (!args.extraMinutes || args.extraMinutes <= 0) throw new Error('Extra minutes must be greater than 0');

      const extraSeconds = args.extraMinutes * 60;

      // Try to add extra time to an in-progress attempt first
      const inProgressAttempt = await Attempt.findOne({
        testId: args.testId,
        studentId: args.studentId,
        status: 'in-progress',
        isDeleted: false,
      });

      if (inProgressAttempt) {
        inProgressAttempt.totalDuration = (inProgressAttempt.totalDuration || 0) + extraSeconds;
        await inProgressAttempt.save();

        socketService.emitTestUpdate(args.testId, {
          type: 'extra-time-granted',
          testId: args.testId,
          studentId: args.studentId,
          attemptId: inProgressAttempt._id?.toString(),
          extraMinutes: args.extraMinutes,
          totalDurationSeconds: inProgressAttempt.totalDuration,
          updatedAt: new Date().toISOString()
        });

        socketService.emitLiveMonitorUpdate(args.testId, {
          type: 'extra-time-granted',
          studentId: args.studentId,
          extraMinutes: args.extraMinutes,
          updatedAt: new Date().toISOString()
        });
        return true;
      }

      // Otherwise store on latest submitted attempt so it applies on next reattempt
      const latestAttempt = await Attempt.findOne({
        testId: args.testId,
        studentId: args.studentId,
        status: 'submitted',
        isDeleted: false,
      }).sort({ createdAt: -1 });

      if (!latestAttempt) throw new Error('No attempt found for this student');

      latestAttempt.extraTimeGrantedMinutes = (latestAttempt.extraTimeGrantedMinutes || 0) + args.extraMinutes;
      await latestAttempt.save();
      return true;
    },
    submitAttempt: async (parent: any, args: { id: string }, context: GraphQLContext) => {
      if (!context.user) throw new Error('Unauthorized');
      const attempt = await Attempt.findById(args.id);
      if (!attempt) throw new Error('Attempt not found');

      const isOwner = attempt.studentId?.toString() === context.user.userId;
      const isPrivileged = ['admin', 'mentor'].includes(context.user.role);
      if (!isOwner && !isPrivileged) {
        throw new Error('Forbidden');
      }

      if (attempt.status === 'submitted') {
        return toGraphAttempt(attempt);
      }

      const test = await Test.findById(attempt.testId).populate('sections.questions');
      if (!test) throw new Error('Test not found');

      const questionMeta = new Map<string, {
        sectionId: string;
        marks: number;
        negativeMarks: number;
        correctAnswers: string[];
      }>();

      const sectionTotals = new Map<string, number>();

      (test.sections || []).forEach((section: any) => {
        const sectionId = section?._id?.toString?.() || '';
        let sectionMarks = 0;

        (section.questions || []).forEach((question: any) => {
          const questionId = question?._id?.toString?.() || question?.toString?.();
          if (!questionId) return;

          const marks = Number(question?.marks || 0);
          sectionMarks += marks;

          questionMeta.set(questionId, {
            sectionId,
            marks,
            negativeMarks: Number(question?.negativeMarks || 0),
            correctAnswers: Array.isArray(question?.correctAnswers)
              ? question.correctAnswers.map((answer: any) => String(answer).trim())
              : []
          });
        });

        sectionTotals.set(sectionId, sectionMarks);
      });

      const sectionObtained = new Map<string, number>();
      let marksObtained = 0;

      (attempt.answers || []).forEach((answer: any) => {
        const questionId = answer?.questionId?.toString?.();
        if (!questionId) return;

        const meta = questionMeta.get(questionId);
        if (!meta) return;

        const selectedAnswer = typeof answer.selectedAnswer === 'string'
          ? answer.selectedAnswer.trim()
          : '';

        if (!selectedAnswer) {
          answer.isCorrect = false;
          answer.marksObtained = 0;
          return;
        }

        const isCorrect = meta.correctAnswers.includes(selectedAnswer);
        const awarded = isCorrect
          ? meta.marks
          : (test.settings?.enableNegativeMarking ? -meta.negativeMarks : 0);

        answer.isCorrect = isCorrect;
        answer.marksObtained = awarded;

        marksObtained += awarded;

        const currentSectionScore = sectionObtained.get(meta.sectionId) || 0;
        sectionObtained.set(meta.sectionId, currentSectionScore + awarded);
      });

      const totalMarks = Number(test.totalMarks || 0);
      const percentage = totalMarks > 0
        ? Number(((marksObtained / totalMarks) * 100).toFixed(2))
        : 0;

      attempt.totalMarks = totalMarks;
      attempt.marksObtained = Number(marksObtained.toFixed(2));
      attempt.percentage = percentage;
      attempt.sectionScores = Array.from(sectionTotals.entries()).map(([sectionId, marks]) => {
        const obtained = Number((sectionObtained.get(sectionId) || 0).toFixed(2));
        return {
          sectionId: sectionId as any,
          marks,
          marksObtained: obtained,
          percentage: marks > 0 ? Number(((obtained / marks) * 100).toFixed(2)) : 0
        };
      });

      attempt.status = 'submitted';
      attempt.submittedAt = new Date();
      attempt.activityLog = [
        ...(attempt.activityLog || []),
        {
          action: 'submit',
          timestamp: new Date(),
          details: 'Submitted via GraphQL submitAttempt'
        }
      ] as any;

      await attempt.save();

      await Test.findByIdAndUpdate(attempt.testId, {
        $inc: { 'statistics.totalSubmitted': 1 }
      });

      if (attempt) {
        socketService.emitLiveMonitorUpdate(attempt.testId?.toString(), {
          type: 'attempt-submitted',
          attemptId: attempt._id?.toString(),
          status: 'SUBMITTED',
          updatedAt: new Date().toISOString()
        });
      }
      return toGraphAttempt(attempt);
    },
  },

  Subscription: {
    testProgress: {
      subscribe: (parent: any, args: { attemptId: string }, context: GraphQLContext) => {
        if (!context.user) throw new Error('Unauthorized');
        // TODO: Implement with WebSocket
      },
    },
  },
};
