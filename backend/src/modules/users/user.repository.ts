import { User, type IUser } from '../../db/models/lms/User.js';
import { logger } from '../../utils/logger.js';

export class UserRepository {
  /**
   * Create new user
   */
  async create(userData: Partial<IUser>): Promise<IUser> {
    try {
      const user = new User(userData);
      await user.save();
      return user;
    } catch (error) {
      logger.error('Failed to create user', error);
      throw error;
    }
  }

  /**
   * Find user by ID
   */
  async findById(id: string): Promise<IUser | null> {
    try {
      return await User.findOne({ _id: id, isDeleted: false });
    } catch (error) {
      logger.error('Failed to find user by ID', error);
      throw error;
    }
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string): Promise<IUser | null> {
    try {
      return await User.findOne({ email, isDeleted: false });
    } catch (error) {
      logger.error('Failed to find user by email', error);
      throw error;
    }
  }

  /**
   * Find all users with pagination
   */
  async findAll(page: number = 1, limit: number = 20, role?: string): Promise<{ users: IUser[]; total: number }> {
    try {
      const skip = (page - 1) * limit;
      const query: any = { isDeleted: false };

      if (role) {
        query.role = role;
      }

      const [users, total] = await Promise.all([User.find(query).skip(skip).limit(limit).sort({ createdAt: -1 }), User.countDocuments(query)]);

      return { users, total };
    } catch (error) {
      logger.error('Failed to find users', error);
      throw error;
    }
  }

  /**
   * Update user
   */
  async update(id: string, updates: Partial<IUser>): Promise<IUser | null> {
    try {
      return await User.findByIdAndUpdate(id, updates, { new: true });
    } catch (error) {
      logger.error('Failed to update user', error);
      throw error;
    }
  }

  /**
   * Soft delete user
   */
  async softDelete(id: string): Promise<boolean> {
    try {
      const result = await User.updateOne({ _id: id }, { isDeleted: true });
      return result.modifiedCount > 0;
    } catch (error) {
      logger.error('Failed to delete user', error);
      throw error;
    }
  }

  /**
   * Search users
   */
  async search(query: string, role?: string): Promise<IUser[]> {
    try {
      const searchQuery: any = {
        isDeleted: false,
        $or: [
          { email: { $regex: query, $options: 'i' } },
          { firstName: { $regex: query, $options: 'i' } },
          { lastName: { $regex: query, $options: 'i' } },
        ],
      };

      if (role) {
        searchQuery.role = role;
      }

      return await User.find(searchQuery).limit(50);
    } catch (error) {
      logger.error('Failed to search users', error);
      throw error;
    }
  }
}

export const userRepository = new UserRepository();
