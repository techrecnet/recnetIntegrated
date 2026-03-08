import { Link } from "react-router-dom";

export const NotFound = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-4">
      <h1 className="text-2xl font-semibold text-slate-800">Page Not Found</h1>
      <p className="text-sm text-slate-500">The page you are looking for does not exist.</p>
      <Link
        to="/auth-redirect"
        className="rounded-md bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700"
      >
        Go to Login
      </Link>
    </div>
  );
};
