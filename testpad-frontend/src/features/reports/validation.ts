/**
 * Reports Feature Validation Schemas
 */

import * as Yup from 'yup';

export const reportFilterValidationSchema = Yup.object({
  testId: Yup.string().optional(),
  studentId: Yup.string().optional(),
  batchId: Yup.string().optional(),
  dateRange: Yup.object({
    from: Yup.date().optional(),
    to: Yup.date().optional(),
  }).optional(),
});

export type ReportFilterInputs = Yup.InferType<typeof reportFilterValidationSchema>;
