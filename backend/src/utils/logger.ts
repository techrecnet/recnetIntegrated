import winston from 'winston';
import { appConfig } from '../config/app.config.js';
import fs from 'fs';
import path from 'path';

// Create logs directory if it doesn't exist
const logDir = path.dirname(appConfig.logging.file);
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true });
}

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
};

winston.addColors(colors);

const format = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  winston.format.colorize({ all: true }),
  winston.format.printf((info) => {
    const { timestamp, level, message, ...args } = info;
    const ts = typeof timestamp === 'string' ? timestamp.slice(0, 19).replace('T', ' ') : timestamp;

    return `${ts} [${level}]: ${message} ${Object.keys(args).length ? JSON.stringify(args, null, 2) : ''}`;
  }),
);

const transports = [
  // Console transport
  new winston.transports.Console(),
  // File transport for errors
  new winston.transports.File({
    filename: appConfig.logging.file,
    level: 'error',
    format: winston.format.uncolorize(),
  }),
  // File transport for all logs
  new winston.transports.File({
    filename: appConfig.logging.file,
    format: winston.format.uncolorize(),
  }),
];

export const logger = winston.createLogger({
  level: appConfig.logging.level,
  levels,
  format,
  transports,
});
