import { Outlet } from "react-router-dom";
import { Sidebar } from "../components/ui/Sidebar";
import { Navbar } from "../components/ui/Navbar";

const studentItems = [
  { label: "Dashboard", path: "/student/dashboard", icon: "🏠" },
  { label: "My Tests", path: "/student/tests", icon: "📝" },
  { label: "Reports", path: "/student/reports", icon: "📈" },
  { label: "Profile", path: "/student/profile", icon: "👤" }
];

export const StudentLayout = () => {
  return (
    <div className="flex h-screen overflow-hidden bg-background-light">
      <Sidebar title="Student" items={studentItems} />
      <div className="flex min-h-0 flex-1 flex-col">
        <Navbar title="Student Dashboard" />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
