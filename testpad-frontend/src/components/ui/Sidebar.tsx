import { useState, type ReactNode } from "react";
import { NavLink } from "react-router-dom";

export interface SidebarItem {
  label: string;
  path?: string;
  icon?: ReactNode;
  children?: SidebarItem[];
}

interface SidebarProps {
  title: string;
  items: SidebarItem[];
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export const Sidebar = ({ title, items, isCollapsed = false, onToggleCollapse }: SidebarProps) => {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) => ({
      ...prev,
      [label]: !prev[label]
    }));
  };

  return (
    <aside className={`flex h-screen flex-col bg-[#fbf8f3] text-black border-r border-border-light shadow-lg transition-all duration-300 ease-in-out ${
      isCollapsed ? "w-[80px]" : "w-[260px]"
    }`}>
      <div className="flex items-center justify-between px-4 py-5 border-b border-border-light">
        {!isCollapsed && (
          <span className="text-sm font-bold font-heading text-text-primary">
            {title}
          </span>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          className="flex-shrink-0 rounded-md p-2 text-lg font-bold text-primary bg-primary-50 hover:bg-primary-100 transition"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={isCollapsed ? "Expand" : "Collapse"}
          style={{ fontSize: "24px", fontWeight: "900", letterSpacing: "-2px" }}
        >
          {isCollapsed ? "→" : "←"}
        </button>
      </div>
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 pb-6">
        {items.map((item) =>
          item.children && item.children.length > 0 ? (
            <div key={item.label} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleGroup(item.label)}
                className={`flex w-full items-center transition rounded-md px-3 py-2 text-xs font-bold uppercase tracking-wide text-text-secondary hover:bg-background-light hover:text-primary ${
                  isCollapsed ? "justify-center" : "justify-between"
                }`}
                aria-expanded={Boolean(openGroups[item.label])}
                title={isCollapsed ? item.label : undefined}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <span className="text-base normal-case flex-shrink-0">{item.icon}</span>
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!isCollapsed && <span className="text-xs flex-shrink-0">{openGroups[item.label] ? "▾" : "▸"}</span>}
              </button>
              {!isCollapsed && openGroups[item.label] && (
                <div className="flex flex-col gap-1">
                  {item.children.map((child) =>
                    child.path ? (
                      <NavLink
                        key={child.path}
                        to={child.path}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition ${
                            isActive
                              ? "bg-primary-100 text-primary shadow-sm"
                              : "text-text-secondary hover:bg-background-light hover:text-primary"
                          }`
                        }
                      >
                        <span className="text-base flex-shrink-0">{child.icon}</span>
                        <span className="truncate">{child.label}</span>
                      </NavLink>
                    ) : null
                  )}
                </div>
              )}
            </div>
          ) : (
            <NavLink
              key={item.path ?? item.label}
              to={item.path!}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition ${
                  isCollapsed ? "justify-center" : ""
                } ${
                  isActive
                    ? "bg-primary-100 text-primary shadow-sm"
                    : "text-text-secondary hover:bg-background-light hover:text-primary"
                }`
              }
              title={isCollapsed ? item.label : undefined}
            >
              <span className="text-base flex-shrink-0">{item.icon}</span>
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          )
        )}
      </nav>
    </aside>
  );
};
