import { Request, Response } from 'express';
import { User, Mentor, Progress } from '../../db/index.js';
import { logger } from '../../utils/logger.js';

export class UserController {
  /**
   * POST /api/v1/users - Create user (admin only)
   */
  static async create(req: Request, res: Response) {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Only admins can create users'
        });
      }

      const {
        name,
        firstName,
        lastName,
        email,
        rollNo,
        batchSession,
        instituteId,
        role = 'user',
        isActive = true
      } = req.body;

      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email is required'
        });
      }

      const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'Email already exists'
        });
      }

      // Support legacy payloads with only "name" from LMS frontend
      const resolvedName = String(name || '').trim();
      const resolvedFirstName = String(firstName || '').trim() || resolvedName.split(' ').filter(Boolean)[0] || 'User';
      const resolvedLastName = String(lastName || '').trim() || resolvedName.split(' ').filter(Boolean).slice(1).join(' ') || 'Student';

      // Temporary password for admin-created users
      const tempPassword = Math.random().toString(36).slice(-10);

      const user = await User.create({
        firstName: resolvedFirstName,
        lastName: resolvedLastName,
        name: resolvedName || `${resolvedFirstName} ${resolvedLastName}`.trim(),
        email: String(email).toLowerCase().trim(),
        // Password is hashed by User model pre-save middleware
        password: tempPassword,
        rollNo,
        batchSession,
        instituteId: instituteId || undefined,
        role,
        isActive
      });

      const safeUser = await User.findById(user._id).select('-password').populate('instituteId');

      return res.status(201).json({
        success: true,
        message: 'User created successfully',
        data: safeUser
      });
    } catch (error: any) {
      logger.error('Create user error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to create user',
        error: error.message
      });
    }
  }

  /**
   * GET /api/v1/users - Get all users (admin only)
   */
  static async getAll(req: Request, res: Response) {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Only admins can view all users'
        });
      }

      const { page = 1, limit = 10, search, role } = req.query;
      const skip = ((Number(page) - 1) * Number(limit)) || 0;

      const query: any = {};
      if (search) {
        query.$or = [
          { email: { $regex: search, $options: 'i' } },
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } }
        ];
      }
      if (role) {
        query.role = role;
      }

      const [users, total] = await Promise.all([
        User.find(query)
          .select('-password')
          .skip(skip)
          .limit(Number(limit))
          .sort({ createdAt: -1 }),
        User.countDocuments(query)
      ]);

      return res.json({
        success: true,
        data: users,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        }
      });
    } catch (error: any) {
      logger.error('Get all users error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch users',
        error: error.message
      });
    }
  }

  /**
   * GET /api/v1/users/me - Get current user profile
   */
  static async getCurrentUser(req: Request, res: Response) {
    try {
      const user = await User.findById(req.user?.userId).select('-password').populate('batchIds');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      return res.json({
        success: true,
        data: user
      });
    } catch (error: any) {
      logger.error('Get current user error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch user',
        error: error.message
      });
    }
  }

  /**
   * GET /api/v1/users/:id - Get user by ID
   */
  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const user = await User.findById(id).select('-password').populate(['batchIds', 'instituteId']);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      return res.json({
        success: true,
        data: user
      });
    } catch (error: any) {
      logger.error('Get user by ID error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch user',
        error: error.message
      });
    }
  }

  /**
   * GET /api/v1/users/:id/progress - Get user details with progress
   */
  static async getUserProgress(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const user = await User.findById(id).select('-password').populate('instituteId');
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      const progressDocs = await Progress.find({ user: id }).populate('course');

      const progress = progressDocs.map((item: any) => ({
        course: item.course,
        completedSections: Array.isArray(item.completedSections) ? item.completedSections.length : 0,
        totalSections: Array.isArray(item.course?.sections) ? item.course.sections.length : 0,
        completedTopics: Array.isArray(item.completedTopics) ? item.completedTopics.length : 0,
        completedLibraryTopics: Array.isArray(item.completedLibraryTopics) ? item.completedLibraryTopics.length : 0,
        completedQuestions: Array.isArray(item.completedQuestions) ? item.completedQuestions.length : 0,
        totalProgress: Number(item.totalProgress || 0)
      }));

      return res.json({
        success: true,
        user,
        progress
      });
    } catch (error: any) {
      logger.error('Get user progress error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch user progress',
        error: error.message
      });
    }
  }

  /**
   * PUT /api/v1/users/:id - Update user profile
   */
  static async updateProfile(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { firstName, lastName, phone, address, city, state } = req.body;

      // Users can only update their own profile
      if (req.user?.userId !== id && req.user?.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'You can only update your own profile'
        });
      }

      const updateData = {
        firstName,
        lastName,
        phone,
        address,
        city,
        state
      };

      const user = await User.findByIdAndUpdate(id, updateData, {
        new: true,
        runValidators: true
      }).select('-password');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      logger.info(`User profile updated: ${id}`);

      return res.json({
        success: true,
        message: 'Profile updated successfully',
        data: user
      });
    } catch (error: any) {
      logger.error('Update profile error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to update profile',
        error: error.message
      });
    }
  }

  /**
   * POST /api/v1/users/:id/change-password - Change user password
   */
  static async changePassword(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          message: 'currentPassword and newPassword are required'
        });
      }

      // Users can only change their own password
      if (req.user?.userId !== id && req.user?.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'You can only change your own password'
        });
      }

      const user = await User.findById(id);

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      // Verify current password
      const isPasswordValid = await user.verifyPassword(currentPassword);

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Current password is incorrect'
        });
      }

      // Update password
      user.password = newPassword;
      await user.save();

      logger.info(`User password changed: ${id}`);

      return res.json({
        success: true,
        message: 'Password changed successfully'
      });
    } catch (error: any) {
      logger.error('Change password error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to change password',
        error: error.message
      });
    }
  }

  /**
   * PUT /api/v1/users/:id/role - Update user role (admin only)
   */
  static async updateRole(req: Request, res: Response) {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Only admins can update user roles'
        });
      }

      const { id } = req.params;
      const { role } = req.body;

      if (!['admin', 'user', 'student', 'mentor'].includes(role)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role'
        });
      }

      const user = await User.findByIdAndUpdate(id, { role }, { new: true }).select('-password');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      logger.info(`User role updated: ${id} -> ${role}`);

      return res.json({
        success: true,
        message: 'Role updated successfully',
        data: user
      });
    } catch (error: any) {
      logger.error('Update role error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to update role',
        error: error.message
      });
    }
  }

  /**
   * DELETE /api/v1/users/:id - Deactivate user (soft delete)
   */
  static async deleteUser(req: Request, res: Response) {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Only admins can delete users'
        });
      }

      const { id } = req.params;

      const user = await User.findByIdAndUpdate(
        id,
        { isActive: false, isDeleted: true },
        { new: true }
      ).select('-password');

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      logger.info(`User deleted: ${id}`);

      return res.json({
        success: true,
        message: 'User deleted successfully'
      });
    } catch (error: any) {
      logger.error('Delete user error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to delete user',
        error: error.message
      });
    }
  }
}

export default UserController;
