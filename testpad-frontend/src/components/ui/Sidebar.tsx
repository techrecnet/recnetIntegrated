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
}

export const Sidebar = ({ title, items }: SidebarProps) => {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) => ({
      ...prev,
      [label]: !prev[label]
    }));
  };

  return (
    <aside className="w-[260px] flex h-screen flex-col bg-[#fbf8f3] text-black border-r border-border-light shadow-lg">
      <div className="flex items-center justify-between px-4 py-5 border-b border-border-light">
        <span className="text-sm font-bold font-heading text-text-primary">
          {title}
        </span>
      </div>
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 pb-6">
        {items.map((item) =>
          item.children && item.children.length > 0 ? (
            <div key={item.label} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleGroup(item.label)}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-xs font-bold uppercase tracking-wide text-text-secondary transition hover:bg-background-light hover:text-primary"
                aria-expanded={Boolean(openGroups[item.label])}
              >
                <span className="flex items-center gap-3">
                  <span className="text-base normal-case">{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                <span className="text-xs">{openGroups[item.label] ? "▾" : "▸"}</span>
              </button>
              {openGroups[item.label] && (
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
                        <span className="text-base">{child.icon}</span>
                        <span>{child.label}</span>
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
                  isActive
                    ? "bg-primary-100 text-primary shadow-sm"
                    : "text-text-secondary hover:bg-background-light hover:text-primary"
                }`
              }
            >
              <span className="text-base">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          )
        )}
      </nav>
    </aside>
  );
};
