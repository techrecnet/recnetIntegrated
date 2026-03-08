/**
 * AdminLayout Component
 * Used for: Admin dashboard, users, batches, questions, tests, reports pages
 */

export interface IAdminLayoutProps {
  children: React.ReactNode;
  pageTitle?: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
}

// Layout structure:
// - Header
//   - Logo/App name
//   - Search bar
//   - Theme toggle
//   - Notifications
//   - User dropdown
// - Sidebar (collapsible)
//   - Dashboard
//   - Users
//   - Batches
//   - Questions
//   - Tests
//   - Live Monitor
//   - Reports
//   - Settings
// - Main content area
//   - Breadcrumbs
//   - Page title
//   - Content
// - Mobile responsive: Hamburger menu
