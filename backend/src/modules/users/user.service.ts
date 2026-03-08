import { User, type IUser } from '../../db/models/lms/User';
import { authService } from '../../services/auth.service';
import { emailService } from '../../services/email.service';
import { userRepository } from './user.repository';
import { logger } from '../../utils/logger';
import { appConfig } from '../../config/app.config';
import { Types } from 'mongoose';
import crypto from 'crypto';

export class UserService {
  /**
   * Register new user
   */
  async register(email: string, password: string, firstName: string, lastName: string, role: 'admin' | 'mentor' | 'student' = 'student'): Promise<IUser> {
    try {
      const existingUser = await userRepository.findByEmail(email);

      if (existingUser) {
        throw new Error('User already exists');
      }

      const hashedPassword = await authService.hashPassword(password);

      const user = await userRepository.create({
        email,
        password: hashedPassword,
        firstName,
        lastName,
        role,
      });

      return user;
    } catch (error) {
      logger.error('User registration failed', error);
      throw error;
    }
  }

  /**
   * Create user (Admin)
   */
  async createUser(userData: Partial<IUser>, createdBy: string): Promise<IUser> {
    try {
      const tempPassword = crypto.randomBytes(8).toString('hex');
      const hashedPassword = await authService.hashPassword(tempPassword);
      const createdByObjectId = new Types.ObjectId(createdBy);

      const user = await userRepository.create({
        ...userData,
        password: hashedPassword,
        createdBy: createdByObjectId,
      });

      // Send welcome email with credentials
      const welcomeHtml = emailService.getWelcomeEmailTemplate(user.firstName, user.email, tempPassword);
      await emailService.sendEmail({
        to: user.email,
        subject: 'Welcome to Exam Management System',
        html: welcomeHtml,
      });

      return user;
    } catch (error) {
      logger.error('User creation failed', error);
      throw error;
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(id: string): Promise<IUser | null> {
    try {
      return await userRepository.findById(id);
    } catch (error) {
      logger.error('Failed to get user', error);
      throw error;
    }
  }

  /**
   * Get all users
   */
  async getAllUsers(page: number = 1, limit: number = 20, role?: string): Promise<{ users: IUser[]; total: number }> {
    try {
      return await userRepository.findAll(page, limit, role);
    } catch (error) {
      logger.error('Failed to get users', error);
      throw error;
    }
  }

  /**
   * Update user
   */
  async updateUser(id: string, updates: Partial<IUser>, updatedBy: string): Promise<IUser | null> {
    try {
      const updatedByObjectId = new Types.ObjectId(updatedBy);
      const updated = await userRepository.update(id, { ...updates, updatedBy: updatedByObjectId });
      return updated;
    } catch (error) {
      logger.error('Failed to update user', error);
      throw error;
    }
  }

  /**
   * Delete user
   */
  async deleteUser(id: string): Promise<boolean> {
    try {
      return await userRepository.softDelete(id);
    } catch (error) {
      logger.error('Failed to delete user', error);
      throw error;
    }
  }

  /**
   * Change password
   */
  async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<boolean> {
    try {
      const user = await User.findById(userId).select('+password');

      if (!user) {
        throw new Error('User not found');
      }

      const isValid = await authService.comparePassword(oldPassword, user.password);

      if (!isValid) {
        throw new Error('Invalid current password');
      }

      const hashedPassword = await authService.hashPassword(newPassword);
      user.password = hashedPassword;
      await user.save();

      return true;
    } catch (error) {
      logger.error('Password change failed', error);
      throw error;
    }
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(email: string): Promise<boolean> {
    try {
      const user = await userRepository.findByEmail(email);

      if (!user) {
        // Don't reveal if user exists
        return true;
      }

      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetLink = `${appConfig.frontendUrl}/reset-password?token=${resetToken}`;

      // TODO: Store reset token in Redis with 24h expiry
      const resetHtml = emailService.getResetPasswordTemplate(user.firstName, resetLink);
      await emailService.sendEmail({
        to: user.email,
        subject: 'Password Reset Request',
        html: resetHtml,
      });

      return true;
    } catch (error) {
      logger.error('Password reset request failed', error);
      throw error;
    }
  }

  /**
   * Search users
   */
  async searchUsers(query: string, role?: string): Promise<IUser[]> {
    try {
      return await userRepository.search(query, role);
    } catch (error) {
      logger.error('User search failed', error);
      throw error;
    }
  }
}

export const userService = new UserService();
