import { appConfig } from '../config/app.config.js';
import { Batch } from '../db/models/lms/Batch.js';
import { Notification } from '../db/models/testpad/Notification.js';
import { User } from '../db/models/lms/User.js';
import { emailService } from './email.service.js';
import { socketService } from './socket.service.js';

const buildTestLink = (shortLink?: string) => {
  if (!shortLink) return appConfig.frontendUrl;
  return `${appConfig.frontendUrl}/test/${shortLink}`;
};

export const notificationService = {
  async notifyTestPublished(test: any): Promise<number> {
    if (!test) return 0;
    const allowedBatchIds = Array.isArray(test.allowedBatchIds) ? test.allowedBatchIds : [];
    if (allowedBatchIds.length === 0) {
      return 0;
    }

    const batches = await Batch.find({ _id: { $in: allowedBatchIds }, isDeleted: false })
      .select('studentIds')
      .lean();

    const studentIds = Array.from(
      new Set(
        batches
          .flatMap((batch: any) => (Array.isArray(batch.studentIds) ? batch.studentIds : []))
          .map((id: any) => id?.toString())
          .filter(Boolean)
      )
    );

    if (studentIds.length === 0) {
      return 0;
    }

    const students = await User.find({ _id: { $in: studentIds }, role: 'student', isDeleted: false })
      .select('firstName lastName email')
      .lean();

    if (students.length === 0) {
      return 0;
    }

    const title = 'New test available';
    const startTime = test.startDateTime ? new Date(test.startDateTime).toLocaleString() : 'TBD';
    const testLink = buildTestLink(test.shortLink);

    const notifications = students.map((student: any) => ({
      userId: student._id,
      type: 'TEST_PUBLISHED',
      title,
      message: `${test.title} has been published. Starts at ${startTime}.`,
      data: {
        testId: test._id?.toString(),
        startTime: test.startDateTime,
        shortLink: test.shortLink,
        link: testLink
      },
      isRead: false
    }));

    const inserted = await Notification.insertMany(notifications);

    for (const student of students) {
      if (!student.email) continue;
      const name = [student.firstName, student.lastName].filter(Boolean).join(' ');
      const html = emailService.getTestInviteTemplate(
        name || 'Student',
        test.title || 'Test',
        testLink,
        startTime
      );
      await emailService.sendEmail({
        to: student.email,
        subject: `Test Invitation: ${test.title}`,
        html
      });
    }

    inserted.forEach((notification: any) => {
      socketService.emitUserNotification(notification.userId.toString(), {
        id: notification._id?.toString(),
        type: notification.type,
        title: notification.title,
        message: notification.message,
        data: notification.data,
        isRead: notification.isRead,
        createdAt: notification.createdAt
      });
    });

    return inserted.length;
  },

  async getNotifications(userId: string, limit = 20, unreadOnly = false) {
    const query: any = { userId };
    if (unreadOnly) {
      query.isRead = false;
    }
    return Notification.find(query).sort({ createdAt: -1 }).limit(limit).lean();
  },

  async markNotificationRead(userId: string, id: string) {
    return Notification.findOneAndUpdate(
      { _id: id, userId },
      { isRead: true },
      { new: true }
    ).lean();
  },

  async markAllNotificationsRead(userId: string) {
    const result = await Notification.updateMany({ userId, isRead: false }, { isRead: true });
    return result.modifiedCount || 0;
  }
};
