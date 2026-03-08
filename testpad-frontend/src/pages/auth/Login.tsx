import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { useAppDispatch } from "../../app/hooks";
import { setCredentials, type UserRole } from "../../app/store";
import { appConfig } from "../../config/app.config";
import { authService } from "../../services/auth.service";

export const Login = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const normalizeRole = (value?: string | null): UserRole => {
    if (!value) return "student";
    const normalized = value.toLowerCase();
    if (normalized === "student") return "student";
    if (normalized === "mentor") return "mentor";
    return "admin";
  };

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await authService.login(email, password);
      
      if (!response.success || !response.data) {
        setError(response.message || 'Login failed');
        return;
      }
      
      const payload = response.data;
      const role = normalizeRole(payload?.user?.role);
      const fullName = `${payload?.user?.firstName ?? ""} ${payload?.user?.lastName ?? ""}`.trim();

      dispatch(
        setCredentials({
          user: {
            id: payload?.user?.id ?? "",
            name: fullName || payload?.user?.email || email,
            email: payload?.user?.email ?? email
          },
          role,
          token: payload?.accessToken ?? "",
          refreshToken: payload?.refreshToken ?? ""
        })
      );

      const from = (location.state as { from?: string } | null)?.from;
      if (from && from !== "/login") {
        navigate(from);
      } else {
        navigate(role === "student" ? "/student" : "/admin");
      }
    } catch (err: any) {
      setError(err?.message ?? "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg">
          OA
        </div>
        <h1 className="text-xl font-semibold text-slate-800">{appConfig.name}</h1>
        <p className="text-sm text-slate-500">Welcome back. Sign in to continue.</p>
      </div>

      <form className="space-y-4" onSubmit={handleLogin}>
        <Input
          label="Email or Roll Number"
          type="text"
          placeholder="you@company.com or STU-1001"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <label className="block space-y-2 text-sm">
          <span className="text-xs font-semibold text-slate-600">Password</span>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 pr-12 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 transition hover:text-slate-700"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </label>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="flex items-center justify-between text-xs text-slate-500">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200"
            />
            Remember me
          </label>
          <button type="button" className="font-semibold text-blue-600 hover:text-blue-700">
            Forgot password?
          </button>
        </div>

        <Button className="w-full" type="submit" disabled={isLoading}>
          {isLoading ? "Signing In..." : "Sign In"}
        </Button>
      </form>

      <p className="text-center text-xs text-slate-500">
        By signing in you agree to our <span className="text-slate-700">Terms</span> and
        <span className="text-slate-700"> Privacy Policy</span>.
      </p>
    </div>
  );
};
