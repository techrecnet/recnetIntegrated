import { parse } from 'csv-parse/sync';
import { logger } from '../utils/logger.js';

export interface UserCSVRow {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  role: 'admin' | 'mentor' | 'student';
  batchCode?: string;
}

export class CSVService {
  /**
   * Parse CSV file for user bulk import
   */
  parseUserCSV(buffer: Buffer): UserCSVRow[] {
    try {
      const records = parse(buffer, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });

      return records as UserCSVRow[];
    } catch (error) {
      logger.error('CSV parsing failed', error);
      throw new Error('Invalid CSV format');
    }
  }

  /**
   * Validate user CSV row
   */
  validateUserRow(row: UserCSVRow, index: number): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    const rowNum = index + 2; // Account for header row

    if (!row.email || !this.isValidEmail(row.email)) {
      errors.push(`Row ${rowNum}: Invalid email`);
    }

    if (!row.firstName?.trim()) {
      errors.push(`Row ${rowNum}: First name is required`);
    }

    if (!row.lastName?.trim()) {
      errors.push(`Row ${rowNum}: Last name is required`);
    }

    if (row.role && !['admin', 'mentor', 'student'].includes(row.role)) {
      errors.push(`Row ${rowNum}: Invalid role`);
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validate email format
   */
  private isValidEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  /**
   * Generate sample CSV template
   */
  generateSampleCSV(): string {
    return `email,firstName,lastName,phone,role,batchCode
student1@example.com,John,Doe,9876543210,student,BATCH001
student2@example.com,Jane,Smith,9876543211,student,BATCH001
mentor1@example.com,Robert,Johnson,9876543212,mentor,
admin1@example.com,Admin,User,9876543213,admin,
`;
  }
}

export const csvService = new CSVService();
