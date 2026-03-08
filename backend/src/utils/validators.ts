import * as Yup from 'yup';
import { logger } from './logger.js';

/**
 * User validation schemas
 */
export const userValidationSchema = Yup.object({
  email: Yup.string().email('Invalid email format').required('Email is required'),
  password: Yup.string().min(6, 'Password must be at least 6 characters').required('Password is required'),
  firstName: Yup.string().min(2, 'First name must be at least 2 characters').required('First name is required'),
  lastName: Yup.string().min(2, 'Last name must be at least 2 characters').required('Last name is required'),
  phone: Yup.string().optional(),
  role: Yup.string().oneOf(['admin', 'mentor', 'student']).required('Role is required'),
});

export const loginValidationSchema = Yup.object({
  email: Yup.string().email('Invalid email format').required('Email is required'),
  password: Yup.string().required('Password is required'),
});

/**
 * Question validation schema
 */
export const questionValidationSchema = Yup.object({
  title: Yup.string().min(5, 'Title must be at least 5 characters').required('Title is required'),
  content: Yup.string().min(10, 'Content must be at least 10 characters').required('Content is required'),
  difficulty: Yup.string().oneOf(['easy', 'medium', 'hard']),
  marks: Yup.number().min(1, 'Marks must be at least 1').required('Marks is required'),
  negativeMarks: Yup.number().min(0).optional(),
  options: Yup.array(
    Yup.object({
      label: Yup.string().required(),
      value: Yup.string().required(),
      isCorrect: Yup.boolean().required(),
      explanation: Yup.string().optional(),
    }),
  ).min(2, 'Minimum 2 options required'),
  tags: Yup.array(Yup.string()).optional(),
});

/**
 * Test validation schema
 */
export const testValidationSchema = Yup.object({
  title: Yup.string().min(5, 'Title must be at least 5 characters').required('Title is required'),
  description: Yup.string().optional(),
  startDateTime: Yup.date().required('Start date is required'),
  endDateTime: Yup.date().required('End date is required'),
  duration: Yup.number().min(1, 'Duration must be at least 1 minute').required('Duration is required'),
  allowedBatchIds: Yup.array(Yup.string()).optional(),
});

/**
 * Batch validation schema
 */
export const batchValidationSchema = Yup.object({
  name: Yup.string().min(3, 'Name must be at least 3 characters').required('Name is required'),
  code: Yup.string()
    .matches(/^[A-Z0-9]{6,10}$/, 'Code must be 6-10 uppercase alphanumeric characters')
    .required('Code is required'),
  startDate: Yup.date().required('Start date is required'),
  endDate: Yup.date().required('End date is required'),
  course: Yup.string().optional(),
  capacity: Yup.number().min(1).optional(),
});

/**
 * Validate using schema
 */
export async function validate<T>(schema: Yup.Schema, data: unknown): Promise<{ isValid: boolean; errors: Record<string, string> | null; data?: T }> {
  try {
    const validated = await schema.validate(data, { abortEarly: false });
    return {
      isValid: true,
      errors: null,
      data: validated as T,
    };
  } catch (error) {
    const validationError = error as Yup.ValidationError;
    const errors: Record<string, string> = {};

    validationError.inner.forEach((err: Yup.ValidationError) => {
      if (err.path) {
        errors[err.path] = err.message;
      }
    });

    logger.warn('Validation failed', { errors });

    return {
      isValid: false,
      errors,
    };
  }
}
