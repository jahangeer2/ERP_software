import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard, ClipboardList, Truck, Scissors, Sparkles,
  Users2, ListChecks, Receipt, BookOpen, LogOut, Building2, UserCog
} from "lucide-react";
import { Button } from "@/components/ui/button";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/pos", label: "PO Master", icon: ClipboardList },
  { to: "/jobwork", label: "Fabric Job Work", icon: Truck },
  { to: "/cutting", label: "Cutting", icon: Scissors },
  { to: "/embroidery", label: "Embroidery", icon: Sparkles },
  { to: "/stitching", label: "Stitching", icon: Users2 },
  { to: "/finishing", label: "Finishing", icon: ListChecks },
  { to: "/billing", label: "Billing", icon: Receipt },
  { to: "/ledgers", label: "Ledgers", icon: BookOpen },
];

const masterItems = [
  { to: "/vendors", label: "Vendors", icon: Building2 },
  { to: "/customers", label: "Customers", icon: Building2 },
  { to: "/tailors", label: "Tailors", icon: UserCog },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex bg-slate-50" data-testid="app-layout">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-200 border-r border-slate-800 flex flex-col" data-testid="sidebar">
        <div className="h-14 px-5 flex items-center gap-2 border-b border-slate-800">
          <div className="w-8 h-8 bg-blue-600 text-white flex items-center justify-center crisp font-display font-bold">S</div>
          <div>
            <div className="font-display text-sm font-bold tracking-tight text-white leading-none">STITCHWISE</div>
            <div className="text-[10px] uppercase tracking-widest text-slate-400 mt-0.5">Garment ERP</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
          <p className="text-[10px] uppercase tracking-widest text-slate-500 px-2 mb-1.5 font-semibold">Operations</p>
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to} to={to}
              data-testid={`nav-${to.slice(1)}`}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 text-sm crisp transition-colors duration-150 ${
                  isActive ? "bg-blue-600 text-white font-medium" : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}

          <p className="text-[10px] uppercase tracking-widest text-slate-500 px-2 mb-1.5 mt-4 font-semibold">Masters</p>
          {masterItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to} to={to}
              data-testid={`nav-${to.slice(1)}`}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 text-sm crisp transition-colors duration-150 ${
                  isActive ? "bg-blue-600 text-white font-medium" : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800">
          <div className="flex items-center gap-2 px-2 py-2">
            {user?.picture ? (
              <img src={user.picture} alt="" className="w-8 h-8 crisp object-cover" />
            ) : (
              <div className="w-8 h-8 bg-slate-700 crisp flex items-center justify-center text-xs font-bold">
                {user?.name?.[0]?.toUpperCase() || "U"}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium text-white truncate">{user?.name || "User"}</div>
              <div className="text-[10px] text-slate-400 truncate">{user?.email}</div>
            </div>
          </div>
          <Button
            onClick={logout}
            variant="ghost"
            size="sm"
            data-testid="logout-btn"
            className="w-full mt-2 text-slate-300 hover:bg-slate-800 hover:text-white text-xs justify-start crisp"
          >
            <LogOut className="w-3.5 h-3.5 mr-2" /> Sign out
          </Button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
}
