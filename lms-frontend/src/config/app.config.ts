/**
 * LMS Frontend Configuration
 */

export const appConfig = {
  name: 'RecNet LMS',
  version: '1.0.0',
  defaultPageSize: 10,
  features: {
    enableFullscreen: false,
    enableClipboard: true,
    enableDevtools: false
  }
} as const;

export type AppConfig = typeof appConfig;
