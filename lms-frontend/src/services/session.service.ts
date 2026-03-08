/**
 * Shared Session Service
 * Manages cross-app authentication state for LMS Frontend and TestPad
 * Uses httpOnly cookies for secure token storage and localStorage as fallback
 */

import { httpClient } from './http-client';
import { apiConfig, getLoginRedirectUrl } from '@/config/api.config';

export interface SessionUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'admin' | 'user' | 'student' | 'mentor';
  phone?: string;
  isActive: boolean;
}

class SessionService {
  /**
   * Check if user has a valid session
   * Works by verifying token with backend
   * Automatically redirects to login if session is invalid
   */
  async isSessionValid(redirectOnInvalid = true): Promise<boolean> {
    try {
      // Token will be sent via cookies (httpOnly) or Authorization header
      const response = await httpClient.get<{ success: boolean; data: SessionUser }>('/auth/me');
      return response.data?.success === true;
    } catch (error) {
      if (redirectOnInvalid) {
        const currentUrl = window.location.href;
        window.location.href = getLoginRedirectUrl(currentUrl);
      }
      return false;
    }
  }

  /**
   * Get current user from session
   * Used by both LMS and TestPad to get user info
   */
  async getCurrentUser(): Promise<SessionUser | null> {
    try {
      const response = await httpClient.get<{ success: boolean; data: SessionUser }>('/auth/me');
      if (response.data?.success) {
        return response.data.data;
      }
      return null;
    } catch (error) {
      console.error('Failed to fetch current user:', error);
      return null;
    }
  }

  /**
   * Get access token from localStorage
   * Fallback for apps that need token directly
   */
  getAccessToken(): string | null {
    return localStorage.getItem(apiConfig.tokenKey);
  }

  /**
   * Store token in localStorage after login
   * Called by LMS login page after successful authentication
   */
  setAccessToken(token: string): void {
    localStorage.setItem(apiConfig.tokenKey, token);
  }

  /**
   * Clear session on logout
   * Clears both localStorage and calls backend to clear httpOnly cookies
   */
  async clearSession(): Promise<void> {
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
   * Check if token exists (may be expired)
   * Quick check without backend verification
   */
  hasToken(): boolean {
    return !!localStorage.getItem(apiConfig.tokenKey);
  }

  /**
   * Parse JWT token to get payload
   * Returns null if token is invalid
   */
  parseToken(token?: string): Record<string, any> | null {
    try {
      const jwtToken = token || this.getAccessToken();
      if (!jwtToken) return null;

      const payload = JSON.parse(atob(jwtToken.split('.')[1]));
      return payload;
    } catch (error) {
      console.error('Failed to parse token:', error);
      return null;
    }
  }

  /**
   * Get user role from token
   */
  getUserRole(): string | null {
    const payload = this.parseToken();
    return payload?.role || null;
  }

  /**
   * Check if token is expired
   */
  isTokenExpired(token?: string): boolean {
    const payload = this.parseToken(token);
    if (!payload?.exp) return true;

    // exp is in seconds, Date.now() is in milliseconds
    return Date.now() >= payload.exp * 1000;
  }
}

export const sessionService = new SessionService();
