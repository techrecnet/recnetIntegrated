/**
 * Student Feature Validation Schemas
 */

import * as Yup from 'yup';

export const submitAttemptValidationSchema = Yup.object({
  answers: Yup.array().required('Answers are required'),
});

export type SubmitAttemptInputs = Yup.InferType<typeof submitAttemptValidationSchema>;
