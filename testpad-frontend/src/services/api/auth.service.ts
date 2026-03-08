/**
 * Auth Service - TestPad Frontend
 * Handles authentication REST API calls
 */

import { httpClient } from './http-client';
import { apiConfig } from '../../config/api.config';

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
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken?: string;
}

class AuthService {
  /**
   * Register new user
   */
  async register(data: RegisterRequest): Promise<AuthResponse> {
    const response = await httpClient.post<AuthResponse>('/auth/register', data);
    if (response.success && response.data?.accessToken) {
      localStorage.setItem(apiConfig.tokenKey, response.data.accessToken);
      if (response.data?.refreshToken) {
        localStorage.setItem(apiConfig.refreshTokenKey, response.data.refreshToken);
      }
      return response.data;
    }
    throw new Error(response.message || 'Registration failed');
  }

  /**
   * Login user
   */
  async login(data: LoginRequest): Promise<AuthResponse> {
    const response = await httpClient.post<AuthResponse>('/auth/login', data);
    if (response.success && response.data?.accessToken) {
      localStorage.setItem(apiConfig.tokenKey, response.data.accessToken);
      if (response.data?.refreshToken) {
        localStorage.setItem(apiConfig.refreshTokenKey, response.data.refreshToken);
      }
      return response.data;
    }
    throw new Error(response.message || 'Login failed');
  }

  /**
   * Get current user
   */
  async getCurrentUser(): Promise<User | null> {
    try {
      const response = await httpClient.get<User>('/users/me');
      return response.data || null;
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
