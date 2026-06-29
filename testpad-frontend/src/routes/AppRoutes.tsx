import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";
import { RoleRoute } from "./RoleRoute";
import { AuthLayout } from "../layouts/AuthLayout";
import { AdminLayout } from "../layouts/AdminLayout";
import { StudentLayout } from "../layouts/StudentLayout";
import { ExamLayout } from "../layouts/ExamLayout";
import { Login } from "../pages/auth/Login";
import { AdminDashboard } from "../pages/dashboard/AdminDashboard";
import { StudentDashboard } from "../pages/dashboard/StudentDashboard";
import { NotFound } from "../pages/common/NotFound";
import { QuestionsPage } from "../features/questions/pages/QuestionsPage";
import { QuestionEditorPage } from "../features/questions/pages/QuestionEditorPage";
import { TestsPage } from "../features/tests/pages/TestsPage";
import { TestBasicInfoPage } from "../features/tests/pages/TestBasicInfoPage";
import { TestEditPage } from "../features/tests/pages/TestEditPage";
import { TestSectionsPage } from "../features/tests/pages/TestSectionsPage";
import { LiveMonitoringPage } from "../features/tests/pages/LiveMonitoringPage";
import { AdminReportsPage } from "../features/reports/pages/AdminReportsPage";
import { AdminTestReportsPage } from "../features/reports/pages/AdminTestReportsPage";
import { AdminStudentReportPage } from "../features/reports/pages/AdminStudentReportPage";
import { TestAttemptPage } from "../features/tests/pages/TestAttemptPage";
import { TestLaunchPage } from "../features/tests/pages/TestLaunchPage";
import { ExamEntryPage } from "../features/exam/pages/ExamEntryPage";
import { ExamQuestionPage } from "../features/exam/pages/ExamQuestionPage";
import { MyTestsPage } from "../features/tests/pages/MyTestsPage";
import { StudentTestReportPage } from "../features/reports/pages/StudentTestReportPage";
import { useAuth } from "../app/hooks";
import { LmsLoginRedirect } from "./LmsLoginRedirect";

const HomeRedirect = () => {
  const { role } = useAuth();
  return <Navigate to={role === "student" ? "/student/dashboard" : "/admin/dashboard"} replace />;
};

export const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/auth-redirect" element={<LmsLoginRedirect />} />

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
      </Route>

      <Route path="/test/:shortLink" element={<TestLaunchPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute allowed={["admin", "mentor"]} redirectTo="/auth-redirect" />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/questions" element={<QuestionsPage />} />
            <Route path="/admin/questions/new" element={<QuestionEditorPage />} />
            <Route path="/admin/questions/:id" element={<QuestionEditorPage />} />
            <Route path="/admin/tests" element={<TestsPage />} />
            <Route path="/admin/tests/new" element={<TestBasicInfoPage />} />
            <Route path="/admin/tests/:id/edit" element={<TestEditPage />} />
            <Route path="/admin/tests/:id/sections" element={<TestSectionsPage />} />
            <Route path="/admin/tests/:id/live" element={<LiveMonitoringPage />} />
            <Route path="/admin/reports" element={<AdminReportsPage />} />
            <Route path="/admin/tests/:testId/reports" element={<AdminTestReportsPage />} />
            <Route
              path="/admin/tests/:testId/reports/student/:studentId"
              element={<AdminStudentReportPage />}
            />
          </Route>
        </Route>

        <Route element={<RoleRoute allowed={["student"]} redirectTo="/auth-redirect" />}>
          <Route element={<ExamLayout />}>
            <Route path="/exam/:testId" element={<ExamEntryPage />} />
            <Route path="/exam/:testId/question/:questionId" element={<ExamQuestionPage />} />
          </Route>
          <Route element={<StudentLayout />}>
            <Route path="/student" element={<Navigate to="/student/dashboard" replace />} />
            <Route path="/student/dashboard" element={<StudentDashboard />} />
            <Route path="/student/tests" element={<MyTestsPage />} />
            <Route path="/student/tests/:testId/report" element={<StudentTestReportPage />} />
            <Route path="/student/tests/attempt/:testId" element={<TestAttemptPage />} />
            <Route path="/student/tests/:testId/attempt" element={<TestAttemptPage />} />
            <Route path="/student/tests/:testId" element={<TestAttemptPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};
