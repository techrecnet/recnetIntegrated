import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../db/connection.js';
import { User } from '../db/models/lms/User.js';
import { logger } from '../utils/logger.js';

interface AdminData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

const ADMIN_DATA: AdminData = {
  email: 'student@recnet.com',
  password: 'Student@123',
  firstName: 'Student',
  lastName: 'renet',
  phone: '+91-9999999999',
};

async function createAdmin() {
  try {
    logger.info('🔌 Connecting to database...');
    await connectDatabase();

    // Check if admin already exists
    const existingAdmin = await User.findOne({ 
      email: ADMIN_DATA.email 
    });

    if (existingAdmin) {
      logger.warn(`⚠️  Admin user already exists: ${ADMIN_DATA.email}`);
      logger.info(`   Role: ${existingAdmin.role}`);
      logger.info(`   Active: ${existingAdmin.isActive}`);
      
      // Optionally reset password
      const readline = await import('readline');
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      });

      await new Promise<void>((resolve) => {
        rl.question('\nDo you want to reset the password? (yes/no): ', async (answer) => {
          if (answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y') {
            // Password will be hashed by pre-save hook
            existingAdmin.password = ADMIN_DATA.password;
            await existingAdmin.save();
            logger.info(`✅ Password reset successfully for ${ADMIN_DATA.email}`);
          } else {
            logger.info('❌ Password reset cancelled');
          }
          rl.close();
          resolve();
        });
      });
    } else {
      // Create admin user - password will be hashed by pre-save hook
      const admin = await User.create({
        email: ADMIN_DATA.email,
        password: ADMIN_DATA.password,
        firstName: ADMIN_DATA.firstName,
        lastName: ADMIN_DATA.lastName,
        phone: ADMIN_DATA.phone,
        role: 'admin',
        isActive: true,
        isDeleted: false,
        isVerified: true,
      });

      logger.info('✅ Admin user created successfully!');
      logger.info('═══════════════════════════════════════');
      logger.info(`   Email:    ${ADMIN_DATA.email}`);
      logger.info(`   Password: ${ADMIN_DATA.password}`);
      logger.info(`   Role:     ${admin.role}`);
      logger.info(`   Name:     ${admin.firstName} ${admin.lastName}`);
      logger.info('═══════════════════════════════════════');
      logger.warn('⚠️  Please change the password after first login!');
    }

    await disconnectDatabase();
    process.exit(0);
  } catch (error) {
    logger.error('❌ Failed to create admin user:', error);
    await disconnectDatabase();
    process.exit(1);
  }
}

// Run the script
createAdmin();
