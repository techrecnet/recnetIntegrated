import { Outlet } from "react-router-dom";

export const AuthLayout = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background-light via-primary-50 to-background-light px-4">
      <div className="w-full max-w-md rounded-lg border border-border-light bg-white p-8 shadow-lg">
        <Outlet />
      </div>
    </div>
  );
};
