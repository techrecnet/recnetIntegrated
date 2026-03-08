/**
 * Auth Feature Validation Schemas
 */

import * as Yup from 'yup';

export const loginValidationSchema = Yup.object({
  email: Yup.string()
    .email('Invalid email address')
    .required('Email is required'),
  password: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
});

export const forgotPasswordValidationSchema = Yup.object({
  email: Yup.string()
    .email('Invalid email address')
    .required('Email is required'),
});

export const resetPasswordValidationSchema = Yup.object({
  newPassword: Yup.string()
    .min(6, 'Password must be at least 6 characters')
    .required('Password is required'),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref('newPassword')], 'Passwords must match')
    .required('Confirm password is required'),
});

export type LoginFormInputs = Yup.InferType<typeof loginValidationSchema>;
export type ForgotPasswordFormInputs = Yup.InferType<typeof forgotPasswordValidationSchema>;
export type ResetPasswordFormInputs = Yup.InferType<typeof resetPasswordValidationSchema>;
