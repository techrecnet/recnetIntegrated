/**
 * Exam Auto-Submit Service
 *
 * Runs a periodic job to automatically submit any in-progress exam attempts
 * whose allocated time has expired. This handles students who closed their
 * browser without pressing Submit.
 */

import { Attempt } from '../db/models/testpad/Attempt.js';
import { Test } from '../db/models/testpad/Test.js';
import { logger } from '../utils/logger.js';

// How often to check for expired attempts (every 60 seconds)
const CHECK_INTERVAL_MS = 60 * 1000;

let intervalHandle: ReturnType<typeof setInterval> | null = null;

/**
 * Find and auto-submit all in-progress attempts where the exam duration has elapsed.
 */
export async function autoSubmitExpiredAttempts(): Promise<void> {
  try {
    // Find all in-progress attempts
    const inProgressAttempts = await Attempt.find({ status: 'in-progress' })
      .populate<{ testId: { _id: any; duration: number; endDateTime?: Date } }>('testId', 'duration endDateTime')
      .lean();

    if (inProgressAttempts.length === 0) return;

    const now = new Date();
    const expiredIds: string[] = [];

    for (const attempt of inProgressAttempts) {
      const test = attempt.testId as { _id: any; duration: number; endDateTime?: Date } | null;
      if (!test) continue;

      const durationSeconds = test.duration * 60;
      const deadline = new Date(attempt.startedAt.getTime() + durationSeconds * 1000);

      // Also respect the test's own endDateTime if set
      const testEnd = test.endDateTime ? new Date(test.endDateTime) : null;
      const effectiveDeadline = testEnd && testEnd < deadline ? testEnd : deadline;

      if (now >= effectiveDeadline) {
        expiredIds.push((attempt._id as any).toString());
      }
    }

    if (expiredIds.length === 0) return;

    logger.info(`[AutoSubmit] Auto-submitting ${expiredIds.length} expired attempt(s): ${expiredIds.join(', ')}`);

    await Attempt.updateMany(
      { _id: { $in: expiredIds }, status: 'in-progress' },
      {
        $set: {
          status: 'submitted',
          submittedAt: now,
        },
        $push: {
          activityLog: {
            action: 'submit',
            timestamp: now,
            details: 'Auto-submitted by server: exam time expired',
          },
        },
      }
    );

    logger.info(`[AutoSubmit] Successfully auto-submitted ${expiredIds.length} attempt(s).`);
  } catch (error) {
    logger.error('[AutoSubmit] Error during auto-submit job:', error);
  }
}

/**
 * Start the periodic auto-submit scheduler.
 * Safe to call multiple times – will not start a second interval.
 */
export function startExamAutoSubmitScheduler(): void {
  if (intervalHandle) return;

  // Run once immediately on startup to catch any attempts missed while server was down
  autoSubmitExpiredAttempts().catch((err) => {
    logger.error('[AutoSubmit] Initial auto-submit run failed:', err);
  });

  intervalHandle = setInterval(() => {
    autoSubmitExpiredAttempts().catch((err) => {
      logger.error('[AutoSubmit] Scheduled auto-submit run failed:', err);
    });
  }, CHECK_INTERVAL_MS);

  logger.info(`[AutoSubmit] Exam auto-submit scheduler started (interval: ${CHECK_INTERVAL_MS / 1000}s).`);
}

/**
 * Stop the scheduler (useful for graceful shutdown / tests).
 */
export function stopExamAutoSubmitScheduler(): void {
  if (intervalHandle) {
    clearInterval(intervalHandle);
    intervalHandle = null;
    logger.info('[AutoSubmit] Exam auto-submit scheduler stopped.');
  }
}
