/**
 * AuthLayout Component
 * Used for: Login, Forgot Password, Reset Password pages
 */

export interface IAuthLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

// Layout structure:
// - Full screen container
// - Two columns: Left (optional) - Right (form)
// - Left side: App branding, feature highlights, testimonials
// - Right side: Login form
// - Mobile responsive: Stack vertically
// - Dark mode support
