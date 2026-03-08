/**
 * Auth Service - LMS Frontend
 * REST API authentication service
 */

import { httpClient } from './http-client';
import { apiConfig } from '@/config/api.config';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  instituteId?: string;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'admin' | 'user' | 'student' | 'mentor';
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  batchIds?: string[];
  instituteId?: string;
  isActive: boolean;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    accessToken: string;
    refreshToken?: string;
  };
}

class AuthService {
  /**
   * Register new user
   */
  async register(data: RegisterRequest): Promise<AuthResponse> {
    try {
      const response = await httpClient.post<AuthResponse>('/auth/register', data);
      const authData = response.data;

      if (authData.success && authData.data?.accessToken) {
        localStorage.setItem(apiConfig.tokenKey, authData.data.accessToken);
        if (authData.data?.refreshToken) {
          localStorage.setItem(apiConfig.refreshTokenKey, authData.data.refreshToken);
        }
      }

      return authData;
    } catch (error: any) {
      throw error.response?.data || error;
    }
  }

  /**
   * Login user
   */
  async login(data: LoginRequest): Promise<AuthResponse> {
    try {
      const response = await httpClient.post<AuthResponse>('/auth/login', data);
      const authData = response.data;

      if (authData.success && authData.data?.accessToken) {
        localStorage.setItem(apiConfig.tokenKey, authData.data.accessToken);
        if (authData.data?.refreshToken) {
          localStorage.setItem(apiConfig.refreshTokenKey, authData.data.refreshToken);
        }
      }

      return authData;
    } catch (error: any) {
      console.error('Login error:', error);
      throw error.response?.data || { success: false, message: 'Login failed' };
    }
  }

  /**
   * Get current user
   */
  async getCurrentUser(): Promise<User | null> {
    try {
      const response = await httpClient.get<{ success: boolean; data: User }>('/users/me');
      return response.data?.data || null;
    } catch (error) {
      console.error('Failed to fetch current user:', error);
      return null;
    }
  }

  /**
   * Logout
   */
  async logout(): Promise<void> {
    try {
      await httpClient.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem(apiConfig.tokenKey);
      localStorage.removeItem(apiConfig.refreshTokenKey);
    }
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!localStorage.getItem(apiConfig.tokenKey);
  }

  /**
   * Get stored token
   */
  getToken(): string | null {
    return localStorage.getItem(apiConfig.tokenKey);
  }
}

export const authService = new AuthService();
