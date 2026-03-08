/**
 * Tests Feature Validation Schemas
 */

import * as Yup from 'yup';

export const testValidationSchema = Yup.object({
  title: Yup.string()
    .min(5, 'Title must be at least 5 characters')
    .required('Title is required'),
  description: Yup.string().optional(),
  startDateTime: Yup.string().required('Start date/time is required'),
  endDateTime: Yup.string()
    .required('End date/time is required')
    .test('endAfterStart', 'End date must be after start date', (value, context) => {
      const start = context.parent.startDateTime;
      if (!start || !value) return true;
      return new Date(value).getTime() > new Date(start).getTime();
    }),
  duration: Yup.number()
    .min(1, 'Duration must be at least 1 minute')
    .required('Duration is required'),
  shortLink: Yup.string().min(4, 'Unique link must be at least 4 characters').required('Unique link is required'),
  visibilityType: Yup.string().oneOf(['all', 'specific']).required('Visibility is required'),
  allowedBatchIds: Yup.array(Yup.string()).when('visibilityType', {
    is: 'specific',
    then: (schema) => schema.min(1, 'Select at least one batch').required('Select at least one batch'),
    otherwise: (schema) => schema.optional()
  }),
  sections: Yup.array().min(1, 'At least one section is required'),
});

export const testBasicInfoValidationSchema = Yup.object({
  title: Yup.string()
    .min(5, 'Title must be at least 5 characters')
    .required('Title is required'),
  description: Yup.string().optional(),
  startDateTime: Yup.string().required('Start date/time is required'),
  endDateTime: Yup.string()
    .required('End date/time is required')
    .test('endAfterStart', 'End date must be after start date', (value, context) => {
      const start = context.parent.startDateTime;
      if (!start || !value) return true;
      return new Date(value).getTime() > new Date(start).getTime();
    }),
  duration: Yup.number()
    .min(1, 'Duration must be at least 1 minute')
    .required('Duration is required'),
  shortLink: Yup.string().min(4, 'Unique link must be at least 4 characters').required('Unique link is required'),
  visibilityType: Yup.string().oneOf(['all', 'specific']).required('Visibility is required'),
  allowedBatchIds: Yup.array(Yup.string()).when('visibilityType', {
    is: 'specific',
    then: (schema) => schema.min(1, 'Select at least one batch').required('Select at least one batch'),
    otherwise: (schema) => schema.optional()
  })
});

export const testSecurityValidationSchema = Yup.object({
  settings: Yup.object({
    fullscreenOnly: Yup.boolean(),
    shuffleQuestions: Yup.boolean(),
    shuffleOptions: Yup.boolean(),
    negativeMarking: Yup.boolean(),
    sectionalTimer: Yup.boolean(),
    resumeAllowed: Yup.boolean(),
    autoSubmit: Yup.boolean(),
    showMarksInstant: Yup.boolean(),
    gracePeriodMinutes: Yup.number()
      .min(0, 'Grace time must be 0 or more')
      .required('Grace time is required'),
    maxFullscreenViolations: Yup.number()
      .min(0, 'Must be 0 or more')
      .required('Max fullscreen violations is required'),
    maxTabSwitchViolations: Yup.number()
      .min(0, 'Must be 0 or more')
      .required('Max tab switch violations is required')
  })
});

export type TestFormInputs = Yup.InferType<typeof testValidationSchema>;
