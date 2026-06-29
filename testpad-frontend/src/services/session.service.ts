/**
 * Session Service for TestPad
 * Manages shared session authentication with LMS Frontend
 * Uses shared httpClient for session validation
 */

import { getLoginRedirectUrl } from '../config/app.config';
import { apiConfig } from '../config/api.config';
import { httpClient } from './api/http-client';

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
   * Check if user has valid session by calling backend /auth/me endpoint
   * Automatically redirects to LMS login if session is invalid
   */
  async isSessionValid(redirectOnInvalid = true): Promise<boolean> {
    try {
      const response = await httpClient.get<SessionUser>('/auth/me');
      return response?.success === true;
    } catch (error) {
      console.error('Session validation error:', error);
      if (redirectOnInvalid) {
        this.redirectToLogin();
      }
      return false;
    }
  }

  /**
   * Get current user information from session
   */
  async getCurrentUser(): Promise<SessionUser | null> {
    try {
      const response = await httpClient.get<SessionUser>('/auth/me');
      if (response?.success) {
        return response.data || null;
      }
      return null;
    } catch (error: any) {
      // Don't log rate limiting errors as aggressively - they'll be retried
      if (error.message?.includes('Rate limit exceeded')) {
        console.debug('Session service: Rate limited, abandoning auth check');
        return null;
      }
      
      console.error('Failed to fetch current user:', error);
      
      // Handle session expired without redirect (for test pages)
      if (error.message === 'SESSION_EXPIRED_NO_REDIRECT') {
        console.log('Session expired on test page, user needs to login');
        return null;
      }
      
      throw error;
    }
  }

  /**
   * Redirect to LMS login page with return URL
   */
  private redirectToLogin(): void {
    // Prevent redirect loop if already on auth-redirect
    if (window.location.pathname === '/auth-redirect') {
      console.error('Already on auth-redirect, not redirecting again');
      return;
    }
    
    // Don't redirect from test launch pages - they have their own login
    if (window.location.pathname.startsWith('/test/')) {
      console.log('Test launch page detected, skipping LMS redirect');
      return;
    }
    
    const returnUrl = window.location.href;
    const loginUrl = getLoginRedirectUrl(returnUrl);
    window.location.href = loginUrl;
  }

  /**
   * Logout - calls backend logout endpoint and redirects to login
   */
  async logout(): Promise<void> {
    try {
      await httpClient.post('/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem(apiConfig.tokenKey);
      localStorage.removeItem(apiConfig.refreshTokenKey);
      // Redirect to LMS login
      this.redirectToLogin();
    }
  }

  /**
   * Check if token exists in localStorage (fallback check)
   */
  hasToken(): boolean {
    return !!localStorage.getItem(apiConfig.tokenKey);
  }

  /**
   * Get token from localStorage
   */
  getToken(): string | null {
    return localStorage.getItem(apiConfig.tokenKey);
  }

  /**
   * Store token in localStorage (called after login)
   */
  setToken(token: string): void {
    localStorage.setItem(apiConfig.tokenKey, token);
  }

  /**
   * Clear token from localStorage
   */
  clearToken(): void {
    localStorage.removeItem(apiConfig.tokenKey);
    localStorage.removeItem(apiConfig.refreshTokenKey);
  }

  /**
   * Parse JWT token to get payload
   */
  parseToken(token?: string): Record<string, any> | null {
    try {
      const jwtToken = token || this.getToken();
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
