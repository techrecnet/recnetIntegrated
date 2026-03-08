/**
 * StudentLayout Component
 * Used for: Student dashboard, tests, reports pages
 */

export interface IStudentLayoutProps {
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
//   - My Tests
//   - Reports
//   - Profile
// - Main content area
//   - Breadcrumbs
//   - Page title
//   - Content
// - Mobile responsive: Hamburger menu
