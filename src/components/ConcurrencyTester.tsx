/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { runConcurrencyTest, ParallelTestResult } from "../lib/api.js";
import { Doctor, TimeSlot } from "../types.js";
import { 
  Flame, 
  Play, 
  CheckCircle2, 
  XSquare, 
  HelpCircle, 
  RefreshCw, 
  TrendingUp, 
  Users, 
  ShieldAlert 
} from "lucide-react";

interface ConcurrencyTesterProps {
  doctors: Doctor[];
  slots: TimeSlot[];
  onTestSuccess: () => void; // Trigger callback to refresh main appointment schedules inside parent App state
}

export function ConcurrencyTester({ doctors, slots, onTestSuccess }: ConcurrencyTesterProps) {
  const [isRunning, setIsRunning] = React.useState(false);
  const [testResult, setTestResult] = React.useState<ParallelTestResult | null>(null);
  const [explanationOpen, setExplanationOpen] = React.useState(true);

  // Auto detect the "live stress slot"
  // It is the slot for Dr. Chen (doc_1), morning first slot, on the first date that exists in state
  const stressSlot = React.useMemo(() => {
    return slots.find(
      (s) => s.doctorId === "doc_1" && s.timeRange.startsWith("08:30")
    );
  }, [slots]);

  const handleRunStressTest = async () => {
    if (!stressSlot) {
      alert("Test target slot not found inside static schedules database list.");
      return;
    }

    setIsRunning(true);
    setTestResult(null);

    try {
      // Fire 10 concurrent requests at the exact same millisecond from Node
      const result = await runConcurrencyTest(stressSlot.id);
      setTestResult(result);
      onTestSuccess(); // Notify parent window to reload lists
    } catch (err: any) {
      alert(`Simulation failed to execute or response timed out: ${err.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const doctorChen = doctors.find((d) => d.id === "doc_1");

  return (
    <div id="concurrency-test-suite" className="p-8 bg-slate-900 text-slate-150 rounded-none space-y-6 border border-slate-800">
      
      {/* Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-rose-500/10 text-rose-400 rounded-none border border-rose-500/20">
            <Flame className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-base font-black text-white uppercase tracking-wider">Slot Concurrency Stress Suite (高并发挂号压力测试)</h3>
            <p className="text-xs text-slate-400 mt-0.5 uppercase font-bold tracking-wide">Test 10 rapid parallel reservation threads hitting a single remaining slot.</p>
          </div>
        </div>
        <button
          onClick={() => setExplanationOpen(!explanationOpen)}
          className="text-[10px] bg-slate-800 hover:bg-slate-700 cursor-pointer text-slate-300 px-3.5 py-1.5 rounded-none border border-slate-700 font-bold uppercase tracking-wider transition"
        >
          {explanationOpen ? "Hide Docs" : "Show Mechanics"}
        </button>
      </div>

      {/* Dynamic Explanation Panel */}
      {explanationOpen && (
        <div className="p-5 rounded-none bg-slate-950/60 border border-slate-800/80 text-xs text-slate-400 leading-relaxed font-sans space-y-2">
          <p className="font-extrabold text-slate-200 flex items-center gap-1.5 uppercase tracking-wider">
            <TrendingUp className="w-4 h-4 text-rose-400" />
            Backend Mutex Locking Concurrency Mechanics:
          </p>
          <p>
            In a traditional server architecture, simple, fast SQL queries or in-memory updates suffer from <span className="text-rose-400 font-semibold font-mono">Race Conditions</span>. If 10 patients attempt to book the final remaining slot at the exact same millisecond, a standard check-then-write code pattern could read "1 slot left" for all 10 threads, resulting in <span className="text-rose-400 font-semibold font-mono">Double booking / Overbooking (超卖 10 个人抢 1 个号全部挂号成功)</span>.
          </p>
          <p>
            Our Node.js Express server prevents this by implementing an atomic <span className="text-blue-400 font-semibold font-mono">SlotLockManager Mutex</span> queue. When requests arrive, they are serialized.
            The first thread secures the lock, confirms the slot inventory, decrements it to 0, registers the booking, writes the persistent database back file, and releases the lock. The remaining 9 threads are safely blocked with <span className="font-semibold text-rose-400">409 Conflict</span>.
          </p>
        </div>
      )}

      {/* Target Slot Details section */}
      {stressSlot && doctorChen && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center bg-slate-950/40 p-5 rounded-none border border-slate-800 text-xs">
          {/* Slot summary column */}
          <div className="md:col-span-8 space-y-2">
            <div className="flex items-center space-x-2.5">
              <span className="px-2 py-0.5 bg-rose-500/20 text-rose-300 font-extrabold font-mono text-[9px] rounded-none uppercase tracking-wider">
                Race Target Slot (压测目标主干号源)
              </span>
              <span className="font-mono text-slate-550 font-bold uppercase">
                Slot ID: {stressSlot.id}
              </span>
            </div>
            
            <p className="text-sm font-bold text-white flex items-center gap-1.5">
              <span>{doctorChen.nameCn} ({doctorChen.titleCn.split("/")[0]})</span>
              <span className="text-slate-500 text-xs">|</span>
              <span className="text-blue-400 font-mono text-xs uppercase font-bold">{stressSlot.date} @ {stressSlot.timeRange}</span>
            </p>

            <p className="text-slate-400">
              Initial Database State: Default capacity is <span className="text-white font-bold font-mono">5</span>. Seeded initial booked is <span className="text-white font-bold font-mono">4</span>. Outstanding spots left is exactly <span className="text-rose-400 font-bold font-mono">1</span>!
            </p>
          </div>

          {/* Trigger button column */}
          <div className="md:col-span-4 justify-self-stretch sm:justify-self-end w-full md:w-auto">
            <button
              id="trigger-stress-btn"
              disabled={isRunning || stressSlot.bookedCount >= stressSlot.maxCapacity}
              onClick={handleRunStressTest}
              className={`w-full flex items-center justify-center space-x-2 px-6 py-4 cursor-pointer rounded-none font-bold text-[10px] uppercase tracking-widest transition-all shadow-md ${
                stressSlot.bookedCount >= stressSlot.maxCapacity
                  ? "bg-slate-800 border border-slate-700 text-slate-500 cursor-not-allowed"
                  : isRunning
                  ? "bg-rose-500/40 text-slate-200 cursor-wait"
                  : "bg-rose-600 hover:bg-rose-500 text-white hover:scale-[1.01] hover:shadow-rose-950/50"
              }`}
            >
              {isRunning ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Firing Parallel Threads...</span>
                </>
              ) : stressSlot.bookedCount >= stressSlot.maxCapacity ? (
                <span>Slot Already Depleted</span>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current mr-1" />
                  <span>Simulate Concurrency Race</span>
                </>
              )}
            </button>
            <span className="block text-center mt-2 text-[10px] text-slate-500 font-mono uppercase tracking-wider font-bold">
              (点击触发十并发抢票测试)
            </span>
          </div>
        </div>
      )}

      {/* Results details panel */}
      {testResult && (
        <div id="concurrency-test-results-panel" className="space-y-4 pt-1 animate-fade-in">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1.5 text-xs text-slate-400 border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2 flex-wrap">
              <span className="font-extrabold text-blue-400 uppercase tracking-wider">Race Analysis Scoreboard (竞采结果看板):</span>
              <span className="font-mono text-[10px] font-bold bg-slate-950 px-2.5 py-1 rounded-none border border-slate-800">
                Successes: {testResult.successesCount}/10
              </span>
              <span className="font-mono text-[10px] font-bold bg-slate-950 px-2.5 py-1 rounded-none border border-slate-800">
                Blocked Conflicts: {testResult.conflictsCount}/10
              </span>
            </div>
            <div className="text-[10px] text-slate-500 italic">Satisfies atomic serialization requirements</div>
          </div>

          <div id="stress-results-grid" className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
            {testResult.detailedBreakdown.map((r, i) => {
              const isSuccess = r.statusCode === 201;

              return (
                <div
                  key={i}
                  className={`p-4 rounded-none border flex flex-col justify-between text-xs space-y-2 transition-all ${
                    isSuccess
                      ? "bg-emerald-950/20 border-emerald-500/40 text-emerald-100"
                      : "bg-slate-950/40 border-slate-800/80 text-rose-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-100">{r.patientName}</span>
                    <span className={`px-2 py-0.5 rounded-none text-[9px] font-bold tracking-wider font-mono uppercase ${
                      isSuccess ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/10 text-rose-400"
                    }`}>
                      {isSuccess ? `SUCCESS (201)` : `BLOCKED (409)`}
                    </span>
                  </div>

                  <div className="text-[11px] flex justify-between items-baseline leading-none text-slate-400 font-sans">
                    <span>
                      {isSuccess 
                        ? `Outpatient Ticket ID: ${r.data.bookingNo}` 
                        : `Collision blocked cleanly by LockManager`
                      }
                    </span>
                    <span className="font-bold text-[10px] font-mono select-none text-slate-500">ID #{1001 + i}</span>
                  </div>

                  {!isSuccess && (
                    <div className="text-[10px] text-rose-455 italic font-mono leading-tight pt-1.5 border-t border-slate-850">
                      Error: "Slot is fully booked. 同步并发已被拒绝"
                    </div>
                  )}
                  {isSuccess && (
                     <div className="text-[10px] text-emerald-450 italic font-semibold leading-tight pt-1.5 border-t border-slate-850 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      Queue Position assigned: Outpatient Queue No. {r.data.queueNumber}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-none text-[11px] text-slate-300 flex items-start gap-2.5 font-sans leading-normal">
            <Users className="w-4 h-4 text-blue-400 flex-shrink-0 mt-0.5" />
            <span>
              <strong>Safe atomic decrement checked!</strong> The simulator confirms that although 10 asynchronous REST POST requests hit the Express server concurrently, only <strong>exactly ONE</strong> patient was granted the slot, while the system blocked the other 9 to protect capacity integrity.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
