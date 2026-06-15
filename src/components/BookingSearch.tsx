/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Booking, Doctor, Department } from "../types.js";
import { getBookings, cancelBooking } from "../lib/api.js";
import { Search, Phone, CreditCard, Calendar, Clock, ChevronRight, XCircle, AlertCircle, RefreshCw } from "lucide-react";

interface BookingSearchProps {
  doctors: Doctor[];
  departments: Department[];
  onSelectReceipt: (booking: Booking) => void;
  onRefreshTrigger: () => void;
}

export function BookingSearch({ doctors, departments, onSelectReceipt, onRefreshTrigger }: BookingSearchProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const [isSearching, setIsSearching] = React.useState(false);
  const [bookingsResult, setBookingsResult] = React.useState<Booking[]>([]);
  const [hasSearched, setHasSearched] = React.useState(false);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    setIsSearching(true);
    setStatusMsg(null);
    try {
      const data = await getBookings(query);
      setBookingsResult(data);
      setHasSearched(true);
    } catch (err: any) {
      setStatusMsg(err.message || "Failed to load bookings.");
    } finally {
      setIsSearching(false);
    }
  };

  const executeCancel = async (bookingId: string) => {
    if (!window.confirm("Confirm cancellation? 退订登记后，此号源将实时返还号池供其他病人挂号预约。")) {
      return;
    }

    try {
      await cancelBooking(bookingId);
      // Re-query to refresh search list
      const data = await getBookings(searchQuery.trim());
      setBookingsResult(data);
      onRefreshTrigger(); // Notify main component to rebuild slot list quotas
      alert("Doctor reservation canceled successfully. 门诊挂号退订成功，名额已释放。");
    } catch (err: any) {
      alert(`Error during cancellation: ${err.message}`);
    }
  };

  const getDocName = (docId: string) => {
    const doc = doctors.find(d => d.id === docId);
    return doc ? `${doc.nameCn} (${doc.titleCn.split("/")[0]})` : "Unknown Consultant";
  };

  const getDeptName = (deptId: string) => {
    const dept = departments.find(d => d.id === deptId);
    return dept ? dept.nameCn : "Clinic Department";
  };

  return (
    <div id="booking-search-container" className="p-8 bg-white rounded-none border border-slate-200 space-y-5">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-lg font-black text-slate-900 uppercase">Query & Cancel Registrations / 号源检索与退号</h3>
          <p className="text-xs text-slate-400 mt-0.5 font-bold uppercase tracking-wide">Input Patient Name, mobile number or National ID Card to manage active bookings.</p>
        </div>
        <div className="flex gap-2">
          <span className="px-2.5 py-1 text-[10px] font-bold text-slate-500 bg-slate-50 border border-slate-200 rounded-none font-mono uppercase tracking-wider">EN/中 双语支持</span>
        </div>
      </div>

      {/* Query Search Form */}
      <form onSubmit={handleSearch} className="flex gap-2 max-w-lg">
        <div className="relative flex-grow">
          <input
            type="text"
            placeholder="Search patient, phone, or ticket no. (输入手机号/身份证等)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-55 bg-slate-50 border border-slate-200 rounded-none py-2.5 pl-4 pr-10 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white focus:ring-1 focus:ring-blue-600/20"
          />
          <button
            type="submit"
            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>
        <button
          type="submit"
          disabled={isSearching}
          className="px-6 bg-slate-900 hover:bg-slate-800 text-white rounded-none py-2.5 font-bold cursor-pointer transition-colors text-[10px] uppercase tracking-widest"
        >
          {isSearching ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Query (检索)"}
        </button>
      </form>

      {/* Query Error / Empty list output */}
      {statusMsg && (
        <div className="p-3 bg-rose-50 border-l-4 border-rose-500 text-rose-800 rounded-none text-xs font-bold font-sans flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 text-rose-600" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Search results container */}
      {hasSearched ? (
        <div className="space-y-3">
          {bookingsResult.length > 0 ? (
            <div id="booking-search-results-list" className="divide-y divide-slate-100 border border-slate-200 rounded-none overflow-hidden bg-slate-50/50 font-sans">
              {bookingsResult.map((bk) => {
                const isConfirmed = bk.status === "confirmed";

                return (
                  <div
                    key={bk.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white transition hover:bg-slate-50 gap-4"
                  >
                    {/* Appointment overview */}
                    <div className="flex-grow space-y-2 text-xs">
                      <div className="flex items-center space-x-2">
                        <span className="font-extrabold text-sm text-slate-850">{bk.patientName}</span>
                        <span className={`px-2 py-0.5 text-[9px] font-black rounded-none tracking-wider uppercase ${
                          isConfirmed 
                            ? "bg-blue-50 text-blue-700 border border-blue-100" 
                            : "bg-slate-50 text-slate-500 border border-slate-200"
                        }`}>
                          {bk.status === "confirmed" ? "Active (已预约)" : "Cancelled (已退号)"}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-slate-400">ID: {bk.bookingNo}</span>
                      </div>

                      {/* Outpatient time context */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-600">
                        <span className="flex items-center gap-1 font-bold text-slate-800">
                          <Calendar className="w-3.5 h-3.5 text-blue-600" />
                          {bk.date}
                        </span>
                        <span className="flex items-center gap-1 font-semibold font-mono text-slate-700 uppercase">
                          <Clock className="w-3.5 h-3.5 text-blue-600" />
                          {bk.timeRange}
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="px-1.5 py-0.5 rounded-none border border-slate-200 bg-slate-100 font-bold font-mono text-slate-600 text-[9px] uppercase tracking-wide">
                            {getDeptName(bk.deptId)}
                          </span>
                        </span>
                      </div>

                      <div className="text-slate-400 flex items-center gap-1 flex-wrap">
                        <span className="font-bold">Consultant: </span>
                        <span className="font-semibold text-slate-700">{getDocName(bk.doctorId)}</span>
                        <span className="text-slate-300">|</span>
                        <span>Phone: <span className="font-semibold text-slate-700 font-mono">{bk.patientPhone}</span></span>
                      </div>
                    </div>

                    {/* Interaction Buttons details */}
                    <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 font-bold uppercase tracking-wider text-[10px]">
                      <button
                        onClick={() => onSelectReceipt(bk)}
                        className="px-3.5 py-1.5 cursor-pointer border border-slate-200 text-slate-600 rounded-none hover:bg-slate-100 transition-all"
                      >
                        Pass (查看号票)
                      </button>

                      {isConfirmed && (
                        <button
                          onClick={() => executeCancel(bk.id)}
                          className="px-3.5 py-1.5 cursor-pointer text-rose-600 border border-rose-200 hover:bg-rose-50 rounded-none transition-all"
                        >
                          Cancel Booking (退号)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div id="booking-search-empty" className="p-8 text-center bg-slate-50 border border-slate-200 rounded-none space-y-2 font-sans">
              <XCircle className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-sm font-bold text-slate-600 uppercase tracking-wide">No appointments found matching this query.</p>
              <p className="text-xs text-slate-400">未检索到符合条件的门诊预约记录。请核对手机号码/身份证是否输入正确。</p>
            </div>
          )}
        </div>
      ) : (
        <div id="booking-search-prompt" className="p-10 border border-dashed border-slate-200 rounded-none text-center text-xs font-bold text-slate-400 uppercase tracking-wider leading-relaxed bg-slate-50/30">
          🔍 Please enter patient records inside the input above to retrieve historic list.
          <br />
          <span className="normal-case text-[11px] font-normal text-slate-400">请输入挂号留底的手机、身份证号或电子票号进行检索。系统将自动索引当前正在排队及历史取消的所有就诊凭单。</span>
        </div>
      )}
    </div>
  );
}
