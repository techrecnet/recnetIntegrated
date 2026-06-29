/**
 * Unified HTTP Client
 * Handles all API calls with automatic token management
 */

import { apiConfig } from '../../config/api.config';
import { getLoginRedirectUrl } from '../../config/app.config';

interface RequestConfig {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  url: string;
  data?: any;
  params?: Record<string, any>;
  headers?: Record<string, string>;
}

interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

class HttpClient {
  private baseUrl: string;
  private timeout: number;
  private withCredentials: boolean;

  constructor() {
    this.baseUrl = apiConfig.baseUrl;
    this.timeout = apiConfig.timeout;
    this.withCredentials = apiConfig.withCredentials;
  }

  private redirectToLmsLogin(): void {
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

    // Don't redirect when already on testpad login page
    if (window.location.pathname === '/login') {
      return;
    }
    
    const currentUrl = window.location.href;
    window.location.href = getLoginRedirectUrl(currentUrl);
  }

  /**
   * Sleep for a given number of milliseconds (used for retry backoff)
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Make HTTP request with exponential backoff retry logic for 429 errors
   */
  private async request<T>(config: RequestConfig, retryCount = 0): Promise<T> {
    const { method, url, data, params, headers = {} } = config;
    const MAX_RETRIES = 3;

    // Build URL with query params
    let fullUrl = `${this.baseUrl}${url}`;
    if (params) {
      const queryString = new URLSearchParams(params).toString();
      fullUrl = `${fullUrl}?${queryString}`;
    }

    // Add auth token
    const token = localStorage.getItem(apiConfig.tokenKey);
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Default headers
    const finalHeaders = {
      'Content-Type': 'application/json',
      ...headers
    };

    try {
      const response = await fetch(fullUrl, {
        method,
        headers: finalHeaders,
        body: data ? JSON.stringify(data) : undefined,
        credentials: this.withCredentials ? 'include' : 'omit',
        signal: AbortSignal.timeout(this.timeout)
      });

      const json = await response.json();

      // Handle rate limiting (429) with exponential backoff
      if (response.status === 429) {
        if (retryCount < MAX_RETRIES) {
          const delayMs = Math.pow(2, retryCount) * 1000; // 1s, 2s, 4s
          console.warn(`[HttpClient] Rate limited (429), retrying after ${delayMs}ms (attempt ${retryCount + 1}/${MAX_RETRIES})`);
          await this.sleep(delayMs);
          return this.request(config, retryCount + 1);
        } else {
          throw new Error('Rate limit exceeded - max retries reached');
        }
      }

      // Handle token expiry
      if (response.status === 401) {
        // Try to refresh token
        const newToken = await this.refreshToken();
        if (newToken) {
          // Retry original request with refreshed token header.
          const retryHeaders = {
            ...finalHeaders,
            Authorization: `Bearer ${newToken}`
          };

          const retryResponse = await fetch(fullUrl, {
            method,
            headers: retryHeaders,
            body: data ? JSON.stringify(data) : undefined,
            credentials: this.withCredentials ? 'include' : 'omit',
            signal: AbortSignal.timeout(this.timeout)
          });

          const retryJson = await retryResponse.json();
          if (!retryResponse.ok) {
            throw new Error(retryJson.message || `HTTP ${retryResponse.status}`);
          }

          return retryJson;
        }

        // Clear auth and redirect to login
        this.clearAuth();
        this.redirectToLmsLogin();
        
        // For test pages that don't redirect, return a specific error that can be handled gracefully
        if (window.location.pathname.startsWith('/test/')) {
          throw new Error('SESSION_EXPIRED_NO_REDIRECT');
        }
        
        throw new Error('Session expired');
      }

      if (!response.ok) {
        throw new Error(json.message || `HTTP ${response.status}`);
      }

      return json;
    } catch (error: any) {
      console.error(`API Error [${method} ${url}]`, error);
      throw error;
    }
  }

  /**
   * Refresh authentication token
   */
  private async refreshToken(): Promise<string | null> {
    try {
      const response = await fetch(`${this.baseUrl}/auth/refresh-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: this.withCredentials ? 'include' : 'omit'
      });

      const json = await response.json();
      if (json.success && json.data?.accessToken) {
        localStorage.setItem(apiConfig.tokenKey, json.data.accessToken);
        return json.data.accessToken;
      }
    } catch (error) {
      console.error('Token refresh failed', error);
    }
    return null;
  }

  /**
   * Clear authentication
   */
  private clearAuth(): void {
    localStorage.removeItem(apiConfig.tokenKey);
    localStorage.removeItem(apiConfig.refreshTokenKey);
  }

  // HTTP Methods
  async get<T = any>(url: string, params?: Record<string, any>): Promise<ApiResponse<T>> {
    return this.request<ApiResponse<T>>({ method: 'GET', url, params });
  }

  async post<T = any>(url: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<ApiResponse<T>>({ method: 'POST', url, data });
  }

  async put<T = any>(url: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<ApiResponse<T>>({ method: 'PUT', url, data });
  }

  async delete<T = any>(url: string): Promise<ApiResponse<T>> {
    return this.request<ApiResponse<T>>({ method: 'DELETE', url });
  }

  async patch<T = any>(url: string, data?: any): Promise<ApiResponse<T>> {
    return this.request<ApiResponse<T>>({ method: 'PATCH', url, data });
  }
}

export const httpClient = new HttpClient();
