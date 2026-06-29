import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "../components/ui/Sidebar";
import { Navbar } from "../components/ui/Navbar";

const adminItems = [
  { label: "Dashboard", path: "/admin/dashboard", icon: "📊" },
  { label: "Questions", path: "/admin/questions", icon: "❓" },
  { label: "Tests", path: "/admin/tests", icon: "📝" },
  { label: "Reports", path: "/admin/reports", icon: "📈" }
];

export const AdminLayout = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background-light">
      <Sidebar
        title="Admin Panel"
        items={adminItems}
        isCollapsed={isCollapsed}
        onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
      />
      <div className="flex min-h-0 flex-1 flex-col">
        <Navbar title="Admin Dashboard" />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
