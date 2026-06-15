/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { SystemStats } from "../types.js";
import { getSystemStats } from "../lib/api.js";
import { 
  TrendingUp, 
  ShieldAlert, 
  CheckCircle, 
  XOctagon, 
  RefreshCw,
  Building2,
  Users
} from "lucide-react";

interface StatsDashboardProps {
  stats: SystemStats | null;
  onRefresh: () => void;
}

export function StatsDashboard({ stats, onRefresh }: StatsDashboardProps) {
  const [loading, setLoading] = React.useState(false);

  const triggerRefresh = async () => {
    setLoading(true);
    await onRefresh();
    // Simulate slight delay to make user feel the active request polling state
    setTimeout(() => setLoading(false), 500);
  };

  if (!stats) {
    return (
      <div id="stats-fallback" className="bg-slate-50 border border-slate-200 rounded-none p-4 flex items-center justify-between text-xs font-mono font-bold uppercase tracking-wider">
        <span className="text-slate-500">Loading server statistics diagnostics dashboard...</span>
        <RefreshCw className="w-4 h-4 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div id="stats-dashboard-panel" className="bg-white rounded-none border border-slate-200 p-6 space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 pb-3">
        <div className="space-y-0.5">
          <h4 className="text-xs font-black text-slate-800 tracking-wider uppercase">
            Administrative Diagnostics / 门诊配额监控
          </h4>
          <p className="text-slate-400 text-[9px] uppercase tracking-wide font-bold">Active REST server parameters from database persistence disk logs.</p>
        </div>
        <button
          onClick={triggerRefresh}
          disabled={loading}
          className="flex items-center gap-1.5 text-[9px] text-blue-600 hover:text-blue-700 bg-blue-50 px-3 py-1.5 rounded-none border border-blue-200 font-extrabold font-mono transition cursor-pointer uppercase tracking-wider"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh stats</span>
        </button>
      </div>

      <div id="stats-grid" className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs font-sans">
        {/* Total bookings processed */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-none space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[9px] uppercase font-black tracking-wider text-slate-400">Total Registers</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="flex items-baseline space-x-1">
            <span className="text-xl font-black text-slate-900 font-mono">{stats.totalBookings}</span>
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wide">tickets</span>
          </div>
          <span className="text-[10px] text-slate-400 block font-mono">累计挂号总数</span>
        </div>

        {/* Active reservations */}
        <div className="p-4 bg-blue-50/30 border border-blue-200 rounded-none space-y-1 text-slate-950">
          <div className="flex items-center justify-between text-blue-600">
            <span className="text-[9px] uppercase font-black tracking-wider text-slate-400">Active Bookings</span>
            <CheckCircle className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-baseline space-x-1">
            <span className="text-xl font-black text-blue-700 font-mono">{stats.activeBookings}</span>
            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wide">active</span>
          </div>
          <span className="text-[10px] text-slate-500 block font-mono font-semibold">当前有效排队号</span>
        </div>

        {/* Cancelled releases */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-none space-y-1">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[9px] uppercase font-black tracking-wider text-slate-400">Freed & Cancelled</span>
            <XOctagon className="w-4 h-4 text-slate-400" />
          </div>
          <div className="flex items-baseline space-x-1">
            <span className="text-xl font-black text-slate-700 font-mono">{stats.cancelledBookings}</span>
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wide">released</span>
          </div>
          <span className="text-[10px] text-slate-400 block font-mono">退号释出名额</span>
        </div>

        {/* Parallel races blocked (Crucial Concurrency Indicator) */}
        <div id="metric-blocked-collisions" className="p-4 bg-rose-50/30 border border-rose-200 rounded-none space-y-1 text-rose-955">
          <div className="flex items-center justify-between text-rose-600">
            <span className="text-[9px] uppercase font-black tracking-wider text-slate-400">Races Prevented</span>
            <ShieldAlert className="w-4 h-4 text-rose-500 animate-pulse" />
          </div>
          <div className="flex items-baseline space-x-1">
            <span className="text-xl font-black text-rose-600 font-mono">{stats.concurrencyCollisionsBlocked}</span>
            <span className="text-[9px] text-rose-500 font-bold uppercase tracking-wide">blocked</span>
          </div>
          <span className="text-[10px] text-rose-500 block font-mono font-semibold">并发冲突拦截数</span>
        </div>
      </div>

      {/* Database/Network Health Indicator Block */}
      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-none text-[9px] font-bold uppercase tracking-wide text-slate-400 leading-normal flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center space-x-1.5">
          <div className="w-1.5 h-1.5 rounded-none bg-emerald-500 animate-pulse" />
          <span className="font-extrabold text-slate-600">Unified Express Server Active</span>
          <span className="text-slate-300">|</span>
          <span className="font-mono">JSON Disk DB Sync Ready</span>
        </div>
        <div className="flex items-center space-x-2 font-bold select-none text-slate-400">
          <Building2 className="w-3.5 h-3.5 text-slate-400" />
          <span>Configured Units: <strong className="text-slate-700 font-mono">{stats.departmentsCount}</strong></span>
          <span className="text-slate-300">•</span>
          <span>Doctors Online: <strong className="text-slate-700 font-mono">{stats.doctorsCount}</strong></span>
        </div>
      </div>
    </div>
  );
}
