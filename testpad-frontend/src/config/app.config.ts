/**
 * TestPad Specific Configuration
 */

// Create a minimal appConfig that works during build time
export const appConfig = {
  name: 'RecNet TestPad',
  version: '1.0.0',
  defaultPageSize: 10,
  
  // API Configuration (env-driven in production builds)
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'https://testapi.recnetai.in/api/v1',
  apiUrl: import.meta.env.VITE_API_BASE_URL || 'https://testapi.recnetai.in/api/v1',
  graphqlUrl: import.meta.env.VITE_GRAPHQL_URL || 'https://testapi.recnetai.in/graphql',
  uploadUrl: import.meta.env.VITE_UPLOAD_URL || 'https://testapi.recnetai.in/api/upload',
  
  // LMS Frontend URL
  lmsUrl: import.meta.env.VITE_LMS_URL || 'https://test.recnetai.in',
  
  // TestPad URL
  testpadUrl: import.meta.env.VITE_TESTPAD_URL || 'https://test.recnetai.in',
  
  features: {
    enableFullscreen: true,
    enableClipboard: true,
    enableDevtools: false
  }
} as const;

export type AppConfig = typeof appConfig;

/**
 * Get login redirect URL for shared authentication
 * @param returnUrl - Optional URL to redirect back to after login
 */
export function getLoginRedirectUrl(returnUrl?: string): string {
  let loginUrl = `${appConfig.lmsUrl}/login`;
  if (returnUrl) {
    loginUrl += `?redirect=${encodeURIComponent(returnUrl)}`;
  }
  return loginUrl;
}
