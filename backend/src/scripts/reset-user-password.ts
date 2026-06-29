import { connectDatabase, disconnectDatabase } from '../db/connection.js';
import { User } from '../db/models/lms/User.js';
import { logger } from '../utils/logger.js';

const resetEmail = process.env.RESET_EMAIL?.trim().toLowerCase();
const resetRollNumber = process.env.RESET_ROLL_NUMBER?.trim();
const newPassword = process.env.NEW_PASSWORD;

async function resetUserPassword() {
  try {
    if (!newPassword || newPassword.length < 6) {
      throw new Error('NEW_PASSWORD is required and must be at least 6 characters long');
    }

    if (!resetEmail && !resetRollNumber) {
      throw new Error('Provide either RESET_EMAIL or RESET_ROLL_NUMBER');
    }

    logger.info('Connecting to database...');
    await connectDatabase();

    const user = await User.findOne({
      isDeleted: false,
      $or: [
        resetEmail ? { email: resetEmail } : { email: '__invalid__' },
        resetRollNumber ? { rollNumber: resetRollNumber } : { rollNumber: '__invalid__' },
      ],
    }).select('+password');

    if (!user) {
      throw new Error('User not found');
    }

    user.password = newPassword;
    user.isActive = true;
    user.isDeleted = false;
    await user.save();

    logger.info('User password reset successfully');
    logger.info(`Email: ${user.email}`);
    logger.info(`Roll Number: ${user.rollNumber || 'N/A'}`);
    logger.info(`User ID: ${user._id}`);

    await disconnectDatabase();
    process.exit(0);
  } catch (error) {
    logger.error('Failed to reset user password', error);
    await disconnectDatabase();
    process.exit(1);
  }
}

resetUserPassword();