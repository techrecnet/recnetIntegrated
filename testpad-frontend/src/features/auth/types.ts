/**
 * Auth Feature Types
 */

export interface ILoginPayload {
  email: string;
  password: string;
}

export interface IResetPasswordPayload {
  token: string;
  newPassword: string;
}

export interface IForgotPasswordPayload {
  email: string;
}

export interface IAuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: ICurrentUser | null;
  isLoading: boolean;
  error: string | null;
}

export interface ICurrentUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'mentor' | 'student';
  profileImage?: string;
}
