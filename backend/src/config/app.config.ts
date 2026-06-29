import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Ensure all required env vars are present
const requiredEnvVars = [
  'DATABASE_TYPE',
  'JWT_SECRET',
  'JWT_REFRESH_SECRET',
  'SMTP_HOST',
  'SMTP_USER',
  'SMTP_PASS',
];

requiredEnvVars.forEach((envVar) => {
  if (!process.env[envVar]) {
    console.warn(`Warning: ${envVar} not set in environment variables`);
  }
});

export const appConfig = {
  // Server
  nodeEnv: process.env.NODE_ENV || 'development',
  serverPort: parseInt(process.env.SERVER_PORT || '7001', 10),
  baseAppUrl: process.env.BASE_APP_URL || 'http://localhost:7001',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  isDevelopment: process.env.NODE_ENV === 'development',
  isProduction: process.env.NODE_ENV === 'production',

  // Database
  database: {
    type: (process.env.DATABASE_TYPE || 'mongodb') as 'mongodb' | 'postgresql',
    mongodbUri: 'mongodb+srv://baljeetmatta_db_user:Password4001@cluster0.jbjd8fy.mongodb.net/ELMS',
    postgresUrl: process.env.DATABASE_URL || '',
  },

  // JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'your_jwt_secret_key_change_in_production',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'your_refresh_secret_key_change_in_production',
    expiresIn: process.env.JWT_EXPIRE || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRE || '7d',
  },

  // Redis
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || '',
    db: parseInt(process.env.REDIS_DB || '0', 10),
  },

  // Email
  email: {
    smtpHost: process.env.SMTP_HOST || 'smtp.gmail.com',
    smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
    fromEmail: process.env.SMTP_FROM || 'noreply@exams.com',
    fromName: 'Exam Management System',
  },

  // File Upload
  upload: {
    path: process.env.UPLOAD_PATH
      ? path.resolve(process.env.UPLOAD_PATH)
      : path.resolve(process.cwd(), 'uploads'),
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '5242880', 10), // 5MB
    allowedMimes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'debug',
    file: process.env.LOG_FILE || './logs/app.log',
  },

  // Pagination
  pagination: {
    defaultPage: parseInt(process.env.DEFAULT_PAGE || '1', 10),
    defaultLimit: parseInt(process.env.DEFAULT_LIMIT || '20', 10),
    maxLimit: parseInt(process.env.MAX_LIMIT || '100', 10),
  },

  // Features
  features: {
    allowStudentSignup: process.env.ALLOW_STUDENT_SIGNUP === 'true',
    graceTimeMinutes: parseInt(process.env.GRACE_TIME_MINUTES || '5', 10),
    autosaveIntervalSeconds: parseInt(process.env.AUTOSAVE_INTERVAL || '5', 10),
  },
};

export type AppConfig = typeof appConfig;
