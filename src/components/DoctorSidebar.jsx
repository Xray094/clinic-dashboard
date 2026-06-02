import React from "react";
import { NavLink } from "react-router-dom";

export default function DoctorSidebar() {
  return (
    <aside className="w-64 bg-slate-900 text-slate-200 h-screen fixed flex flex-col justify-between border-r border-slate-800">
      <div className="p-6">
        <div className="text-xl font-bold tracking-tight text-white mb-8 flex items-center gap-2">
          🏥 <span className="text-blue-400">Med</span>Portal
        </div>

        <nav className="space-y-1">
          <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-3 mb-2">
            Core Modules
          </div>
          
          <NavLink
            to="/doctors/dashboard"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                isActive ? "bg-blue-600 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`
            }
          >
            📊 Dashboard
          </NavLink>

          <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-3 pt-4 mb-2">
            Patient Specifications
          </div>

          {/* Primary Patient tab stack */}
          <NavLink
            to="/doctors/medical-tests"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                isActive ? "bg-emerald-600 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`
            }
          >
            🧪 Medical Tests
          </NavLink>

          <NavLink
            to="/doctors/x-rays"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                isActive ? "bg-indigo-600 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`
            }
          >
            🩻 X-Ray Folders
          </NavLink>

          {/* Profile Tab sitting directly beneath the primary Patient stack */}
          <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider px-3 pt-6 mb-2">
            Account Management
          </div>
          <NavLink
            to="/doctors/profile"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                isActive ? "bg-blue-600 text-white font-semibold" : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`
            }
          >
            👤 Doctor Profile
          </NavLink>
        </nav>
      </div>

      <div className="p-4 border-t border-slate-800 text-xs text-slate-500 text-center">
        Logged in as Authorized Practitioner
      </div>
    </aside>
  );
}