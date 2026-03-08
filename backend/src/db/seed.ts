import { connectDatabase } from './connection.js';
import { User } from './models/lms/User.js';
import { authService } from '../services/auth.service.js';
import { logger } from '../utils/logger.js';

interface SeedUser {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: 'admin' | 'mentor' | 'student';
  rollNumber?: string;
}

const dummyUsers: SeedUser[] = [
  {
    email: 'admin@example.com',
    password: 'admin123',
    firstName: 'Admin',
    lastName: 'User',
    phone: '+91-9999999999',
    role: 'admin',
  },
  {
    email: 'mentor@example.com',
    password: 'mentor123',
    firstName: 'Mentor',
    lastName: 'User',
    phone: '+91-8888888888',
    role: 'mentor',
  },
  {
    email: 'student@example.com',
    password: 'student123',
    firstName: 'Student',
    lastName: 'User',
    phone: '+91-7777777777',
    role: 'student',
    rollNumber: 'STU-1001',
  },
  {
    email: 'student2@example.com',
    password: 'student123',
    firstName: 'John',
    lastName: 'Doe',
    phone: '+91-6666666666',
    role: 'student',
    rollNumber: 'STU-1002',
  },
];

export async function seedDatabase(): Promise<void> {
  try {
    await connectDatabase();
    logger.info('Database connected for seeding');

    let createdCount = 0;

    for (const userData of dummyUsers) {
      const existingUser = await User.findOne({ email: userData.email });

      if (!existingUser) {
        const hashedPassword = await authService.hashPassword(userData.password);

        await User.create({
          email: userData.email,
          rollNumber: userData.rollNumber,
          password: hashedPassword,
          firstName: userData.firstName,
          lastName: userData.lastName,
          phone: userData.phone,
          role: userData.role,
          isActive: true,
          isDeleted: false,
        });

        logger.info(`Created user: ${userData.email} (${userData.role})`);
        createdCount++;
      } else {
        logger.info(`User already exists: ${userData.email}`);
      }
    }

    logger.info(`Seeding completed. Created ${createdCount} new users.`);
    process.exit(0);
  } catch (error) {
    logger.error('Seeding failed', error);
    process.exit(1);
  }
}

// Run seed if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedDatabase();
}
