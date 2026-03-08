import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../../app/hooks";
import { useAppDispatch } from "../../../app/hooks";
import { setCredentials, type UserRole } from "../../../app/store";
import { testsService } from "../services/tests.service";
import { authService } from "../../../services/auth.service";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { appConfig } from "../../../config/app.config";
import type { ITest } from "../types";

export const TestLaunchPage = () => {
  const { shortLink } = useParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  
  const [error, setError] = useState<string | null>(null);
  const [showUnauthorizedModal, setShowUnauthorizedModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [testDetails, setTestDetails] = useState<ITest | null>(null);
  const [loadingTest, setLoadingTest] = useState(true);
  
  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const normalizeRole = (value?: string | null): UserRole => {
    if (!value) return "student";
    const normalized = value.toLowerCase();
    if (normalized === "user") return "student";
    if (normalized === "student") return "student";
    if (normalized === "mentor") return "mentor";
    return "admin";
  };

  const formatDate = (value: string) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  };

  const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError(null);
    setIsLoading(true);

    try {
      const response = await authService.login(email, password);
      
      if (!response.success || !response.data) {
        setLoginError(response.message || 'Login failed');
        setIsLoading(false);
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

      // After successful login, use window.location to force reload with new auth state
      if (testDetails) {
        window.location.href = `/exam/${testDetails.id}`;
      }
    } catch (err: any) {
      setLoginError(err?.message ?? "Login failed. Please try again.");
      setIsLoading(false);
    }
  };

  // Load test details on mount
  useEffect(() => {
    if (!shortLink) return;
    
    setLoadingTest(true);
    testsService
      .getTestByShortLink(shortLink)
      .then((test) => {
        if (!test) {
          setError("Test not found");
          setLoadingTest(false);
          return;
        }
        setTestDetails(test);
        setLoadingTest(false);
        
        // If already authenticated, navigate directly
        if (isAuthenticated) {
          navigate(`/exam/${test.id}`);
        }
      })
      .catch((err: any) => {
        const message = String(err?.message || "").toLowerCase();
        if (message.includes("unauthorized") || message.includes("forbidden")) {
          setShowUnauthorizedModal(true);
        } else {
          setError("Unable to load test");
        }
        setLoadingTest(false);
      });
  }, [shortLink, isAuthenticated, navigate]);

  // If already authenticated, show loading state
  if (isAuthenticated && loadingTest) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div style={{
            width: '40px',
            height: '40px',
            border: '4px solid #f3f3f3',
            borderTop: '4px solid #007bff',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }}/>
          <p className="text-sm text-gray-600">Loading test...</p>
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      </div>
    );
  }

  // Show unauthorized modal
  if (showUnauthorizedModal) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="mx-4 w-full max-w-md rounded-xl bg-white p-6 text-center shadow-lg border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Access Denied</h2>
          <p className="mt-2 text-sm text-gray-600">You are not authorized for this test.</p>
        </div>
      </div>
    );
  }

  // Show error
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="mx-4 w-full max-w-md rounded-xl bg-white p-6 text-center shadow-lg border border-red-200">
          <p className="text-sm text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  // Loading test details
  if (loadingTest) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="text-center">
          <div style={{
            width: '40px',
            height: '40px',
            border: '4px solid #f3f3f3',
            borderTop: '4px solid #007bff',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px'
          }}/>
          <p className="text-sm text-gray-600">Loading test details...</p>
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      </div>
    );
  }

  // Show split-screen: test details on left, login on right
  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Side - Test Details */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 to-blue-800 p-12 flex-col justify-center">
        <div className="max-w-lg">
          <div className="mb-8">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-lg mb-4 text-xl font-bold">
              OA
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">{appConfig.name}</h1>
            <p className="text-blue-100">Online Assessment Platform</p>
          </div>

          {testDetails && (
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
              <h2 className="text-2xl font-bold text-white mb-4">{testDetails.title}</h2>
              
              {testDetails.description && (
                <p className="text-blue-50 mb-6 leading-relaxed">{testDetails.description}</p>
              )}

              <div className="space-y-3">
                <div className="flex items-center text-white">
                  <span className="text-2xl mr-3">📅</span>
                  <div>
                    <div className="text-xs text-blue-200 uppercase tracking-wide">Start Date</div>
                    <div className="font-semibold">{formatDate(testDetails.startDateTime)}</div>
                  </div>
                </div>

                <div className="flex items-center text-white">
                  <span className="text-2xl mr-3">⏰</span>
                  <div>
                    <div className="text-xs text-blue-200 uppercase tracking-wide">Duration</div>
                    <div className="font-semibold">{testDetails.duration} minutes</div>
                  </div>
                </div>

                <div className="flex items-center text-white">
                  <span className="text-2xl mr-3">📝</span>
                  <div>
                    <div className="text-xs text-blue-200 uppercase tracking-wide">Total Questions</div>
                    <div className="font-semibold">{testDetails.totalQuestions || 0}</div>
                  </div>
                </div>

                {testDetails.shortLink && (
                  <div className="flex items-center text-white">
                    <span className="text-2xl mr-3">🔗</span>
                    <div>
                      <div className="text-xs text-blue-200 uppercase tracking-wide">Test Code</div>
                      <div className="font-semibold font-mono">{testDetails.shortLink}</div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md">
          {/* Mobile - Show mini test info */}
          <div className="lg:hidden mb-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg mb-3">
              OA
            </div>
            {testDetails && (
              <div>
                <h2 className="text-xl font-bold text-gray-900">{testDetails.title}</h2>
                <p className="text-sm text-gray-500 mt-1">{testDetails.duration} minutes</p>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white p-8 shadow-lg border border-gray-200">
            <div className="space-y-6">
              <div className="space-y-2">
                <h1 className="text-2xl font-bold text-gray-900">Sign In</h1>
                <p className="text-sm text-gray-500">Enter your credentials to access the test</p>
              </div>

              {loginError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {loginError}
                </div>
              )}

              <form className="space-y-4" onSubmit={handleLogin}>
                <Input
                  label="Email or Roll Number"
                  type="text"
                  placeholder="you@company.com or STU-1001"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  disabled={isLoading}
                />
                
                <label className="block space-y-2 text-sm">
                  <span className="text-xs font-semibold text-gray-600">Password</span>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      required
                      disabled={isLoading}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 pr-12 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 hover:border-gray-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      tabIndex={-1}
                      disabled={isLoading}
                    >
                      {showPassword ? "👁️" : "👁️‍🗨️"}
                    </button>
                  </div>
                </label>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                >
                  {isLoading ? "Signing in..." : "Sign In & Start Test"}
                </Button>
              </form>

              <div className="text-center text-xs text-gray-500">
                <p>Need help? Contact your administrator</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
