import { connectDatabase, disconnectDatabase } from '../db/connection.js';
import { User } from '../db/models/lms/User.js';
import { logger } from '../utils/logger.js';
import bcrypt from 'bcryptjs';

/**
 * Simple Admin Creation Script (Non-interactive)
 * Creates a dummy admin user without prompts
 */

const ADMIN_CREDENTIALS = {
  email: process.env.ADMIN_EMAIL || 'admin@recnet.com',
  password: process.env.ADMIN_PASSWORD || 'Admin@123',
  firstName: process.env.ADMIN_FIRST_NAME || 'Super',
  lastName: process.env.ADMIN_LAST_NAME || 'Admin',
  phone: process.env.ADMIN_PHONE || '+91-9999999999',
};

async function createAdminSimple() {
  try {
    logger.info('🔌 Connecting to database...');
    await connectDatabase();

    // Check if admin exists
    const existingAdmin = await User.findOne({ 
      email: ADMIN_CREDENTIALS.email 
    });

    if (existingAdmin) {
      logger.info(`ℹ️  Admin already exists: ${ADMIN_CREDENTIALS.email}`);
      
      // Force update if FORCE_UPDATE=true
      if (process.env.FORCE_UPDATE === 'true') {
        const salt = await bcrypt.genSalt(10);
        existingAdmin.password = await bcrypt.hash(ADMIN_CREDENTIALS.password, salt);
        existingAdmin.isActive = true;
        existingAdmin.isDeleted = false;
        existingAdmin.role = 'admin';
        await existingAdmin.save();
        logger.info('✅ Admin user updated successfully!');
      } else {
        logger.info('💡 Use FORCE_UPDATE=true to update existing admin');
      }
    } else {
      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(ADMIN_CREDENTIALS.password, salt);

      // Create new admin
      const admin = await User.create({
        email: ADMIN_CREDENTIALS.email,
        password: hashedPassword,
        firstName: ADMIN_CREDENTIALS.firstName,
        lastName: ADMIN_CREDENTIALS.lastName,
        phone: ADMIN_CREDENTIALS.phone,
        role: 'admin',
        isActive: true,
        isDeleted: false,
        isVerified: true,
      });

      logger.info('✅ Admin user created successfully!');
      logger.info('═══════════════════════════════════════');
      logger.info(`   Email:    ${ADMIN_CREDENTIALS.email}`);
      logger.info(`   Password: ${ADMIN_CREDENTIALS.password}`);
      logger.info(`   Role:     ${admin.role}`);
      logger.info(`   ID:       ${admin._id}`);
      logger.info('═══════════════════════════════════════');
    }

    await disconnectDatabase();
    logger.info('✅ Done!');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Error creating admin:', error);
    await disconnectDatabase();
    process.exit(1);
  }
}

// Run the script
createAdminSimple();
