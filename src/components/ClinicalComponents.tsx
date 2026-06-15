/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Department, Doctor, TimeSlot } from "../types.js";
import { motion } from "motion/react";
import { 
  Heart, 
  Baby, 
  Brain, 
  Activity, 
  Stethoscope, 
  Star, 
  Calendar, 
  Clock, 
  ChevronRight, 
  AlertCircle 
} from "lucide-react";

// Department Icons Mapper
const DEPT_ICONS: Record<string, React.ComponentType<any>> = {
  cardi: Heart,
  pedia: Baby,
  neuro: Brain,
  ortho: Activity,
  genmed: Stethoscope,
};

interface DepartmentSelectorProps {
  departments: Department[];
  selectedId: string | null;
  onSelect: (deptId: string) => void;
}

export function DepartmentSelector({ departments, selectedId, onSelect }: DepartmentSelectorProps) {
  return (
    <div id="dept-selector-container" className="space-y-4">
      <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
        1. Select Clinical Unit / 第一步：选择科室
      </h3>
      <div id="dept-grid" className="grid grid-cols-1 md:grid-cols-5 gap-3">
        {departments.map((dept) => {
          const IconComponent = DEPT_ICONS[dept.id] || Stethoscope;
          const isSelected = selectedId === dept.id;

          return (
            <button
              key={dept.id}
              id={`dept-btn-${dept.id}`}
              onClick={() => onSelect(dept.id)}
              className={`relative flex flex-col justify-between p-4 rounded-none border text-left transition-all duration-200 cursor-pointer overflow-hidden ${
                isSelected
                  ? "bg-white border-l-4 border-l-blue-600 border-y-slate-200 border-r-slate-200 shadow-xs"
                  : "bg-white border-slate-200 hover:bg-slate-100"
              }`}
            >
              <div className="flex items-start justify-between">
                <div className={`p-2 rounded-none ${
                  isSelected ? "bg-blue-600 text-white" : "bg-slate-50 text-slate-600"
                }`}>
                  <IconComponent className="w-5 h-5" />
                </div>
                {isSelected && (
                  <span className="flex w-2 h-2 bg-blue-600 rounded-full animate-pulse" />
                )}
              </div>
              <div className="mt-4">
                <span className="block text-[9px] font-bold text-slate-400 font-mono tracking-wider">
                  {dept.id.toUpperCase()}
                </span>
                <span className="block text-base font-bold text-slate-900 mt-0.5">
                  {dept.nameCn}
                </span>
                <span className="block text-xs font-semibold text-slate-500 mt-1 line-clamp-1">
                  {dept.name}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface DoctorListProps {
  doctors: Doctor[];
  selectedId: string | null;
  onSelect: (doc: Doctor) => void;
  selectedDeptName: string;
}

export function DoctorList({ doctors, selectedId, onSelect, selectedDeptName }: DoctorListProps) {
  if (doctors.length === 0) {
    return (
      <div id="no-doctors-alert" className="p-8 rounded-none border border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-center">
        <AlertCircle className="w-8 h-8 text-slate-400 mb-2" />
        <p className="text-sm font-bold text-slate-600 uppercase tracking-wide">Please choose a department first to browse specialists.</p>
        <p className="text-xs text-slate-400 mt-1">请先选择一个临床科室以加载出诊医生名册。</p>
      </div>
    );
  }

  return (
    <div id="doctor-selector-container" className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
          2. Select Practitioner / 第二步：选择主治医生
        </h3>
        <span className="px-2.5 py-1 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-100 rounded-none uppercase tracking-wider">
          {selectedDeptName} Specialist Team
        </span>
      </div>

      <div id="doctor-grid" className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {doctors.map((doc) => {
          const isSelected = selectedId === doc.id;
          return (
            <div
              key={doc.id}
              id={`doctor-card-${doc.id}`}
              onClick={() => onSelect(doc)}
              className={`flex flex-col md:flex-row p-6 rounded-none border text-left transition-all duration-200 cursor-pointer ${
                isSelected
                  ? "bg-white border-blue-600 ring-1 ring-blue-600/30 shadow-sm"
                  : "bg-white border-slate-200 hover:border-slate-350 hover:bg-slate-50/50"
              }`}
            >
              {/* Profile Image */}
              <div className="flex-shrink-0 mb-4 md:mb-0 md:mr-4 self-start">
                <div className="relative">
                  <img
                    src={doc.avatar}
                    alt={doc.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 rounded-none object-cover border border-slate-200"
                  />
                  <div className="absolute -bottom-1 -right-1 bg-amber-550 bg-amber-500 text-slate-950 rounded-none px-1 py-0.5 text-[9px] font-black flex items-center shadow-none border border-amber-600">
                    <Star className="w-2 h-2 fill-current mr-0.5" />
                    {doc.rating.toFixed(1)}
                  </div>
                </div>
              </div>

              {/* Doctor Details */}
              <div className="flex-grow space-y-1">
                <div className="flex items-baseline justify-between flex-wrap gap-1">
                  <span className="text-lg font-bold text-slate-900 leading-tight">
                    {doc.nameCn}{" "}
                    <span className="text-xs font-semibold text-slate-400 tracking-wide">
                      ({doc.name})
                    </span>
                  </span>
                  <span className="text-base font-bold text-blue-600 font-mono">
                    ¥{doc.fee} <span className="text-[10px] font-bold text-slate-400">挂号费</span>
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">
                    {doc.titleCn}
                  </span>
                </div>

                <p className="text-xs font-bold text-blue-700 tracking-wide font-mono">
                  擅长：{doc.specialtyCn}
                </p>
                <p className="text-xs text-slate-400 line-clamp-2 pt-1 border-t border-slate-100">
                  {doc.bioCn}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface SlotPickerProps {
  slots: TimeSlot[];
  selectedId: string | null;
  onSelect: (slot: TimeSlot) => void;
  selectedDoctor: Doctor | null;
}

export function SlotPicker({ slots, selectedId, onSelect, selectedDoctor }: SlotPickerProps) {
  const [selectedDate, setSelectedDate] = React.useState<string | null>(null);

  // Generate date filters from the loaded slots list uniquely
  const uniqueDates = React.useMemo(() => {
    const dates = new Set<string>();
    slots.forEach((s) => dates.add(s.date));
    return Array.from(dates).sort();
  }, [slots]);

  // Sync state initially
  React.useEffect(() => {
    if (uniqueDates.length > 0 && !selectedDate) {
      setSelectedDate(uniqueDates[0]);
    }
  }, [uniqueDates, selectedDate]);

  if (!selectedDoctor) {
    return (
      <div id="no-doctor-selected-slots" className="p-8 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-center">
        <Calendar className="w-8 h-8 text-slate-400 mb-2" />
        <p className="text-sm font-medium text-slate-600">Please select a doctor to visualize calendar slots.</p>
        <p className="text-xs text-slate-400 mt-1">请选择主治医生以检索其出诊日历及号源余量。</p>
      </div>
    );
  }

  // Filter slots for current selected date
  const filteredSlots = slots.filter((slot) => slot.date === selectedDate);
  const morningSlots = filteredSlots.filter((slot) => slot.period === "morning");
  const afternoonSlots = filteredSlots.filter((slot) => slot.period === "afternoon");

  const getDayName = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const days = ["Sun (周日)", "Mon (周一)", "Tue (周二)", "Wed (周三)", "Thu (周四)", "Fri (周五)", "Sat (周六)"];
      return days[date.getDay()];
    } catch {
      return dateStr;
    }
  };

  const getShortDate = (dateStr: string) => {
    try {
      const parts = dateStr.split("-");
      return `${parts[1]}/${parts[2]}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <div id="slot-picker-container" className="space-y-4">
      <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
        3. Schedule Appointment Time / 第三步：选择预约时间
      </h3>

      {/* Date Navigation Carousel Row */}
      <div id="date-selector" className="flex overflow-x-auto space-x-2 pb-1 scrollbar-thin">
        {uniqueDates.map((dateVal) => {
          const isDateSelected = selectedDate === dateVal;
          const isToday = dateVal === new Date().toISOString().split("T")[0];

          return (
            <button
              key={dateVal}
              id={`date-pill-${dateVal}`}
              onClick={() => {
                setSelectedDate(dateVal);
              }}
              className={`flex-shrink-0 flex flex-col items-center p-3 w-28 rounded-none border text-center transition-all cursor-pointer ${
                isDateSelected
                  ? "bg-blue-600 border-blue-600 text-white shadow-none"
                  : "bg-white border-slate-200 hover:border-slate-300 text-slate-800"
              }`}
            >
              <span className={`text-[9px] font-bold uppercase tracking-wider ${
                isDateSelected ? "text-blue-200" : "text-slate-400"
              }`}>
                {isToday ? "Today (今天)" : getDayName(dateVal).split(" ")[0]}
              </span>
              <span className="text-base font-bold font-mono mt-0.5">{getShortDate(dateVal)}</span>
              <span className={`text-[10px] uppercase font-bold mt-1 ${isDateSelected ? "text-blue-100" : "text-slate-500"}`}>
                {getDayName(dateVal).split(" ")[1]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Time Slot Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Morning Slots */}
        <div className="bg-slate-50 p-4 rounded-none border border-slate-250 border-slate-200 space-y-3">
          <div className="flex items-center space-x-2 text-slate-700 font-bold text-xs uppercase tracking-wider">
            <Clock className="w-4 h-4 text-blue-600" />
            <span>Morning Sessions / 上午门诊</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {morningSlots.map((slot) => {
              const spotsLeft = slot.maxCapacity - slot.bookedCount;
              const isFull = spotsLeft <= 0;
              const isSelected = selectedId === slot.id;
              
              // Concurrency stress test highlights
              const isContested = slot.id.includes("s1") && slot.bookedCount === 4;

              return (
                <button
                  key={slot.id}
                  id={`slot-${slot.id}`}
                  disabled={isFull}
                  onClick={() => onSelect(slot)}
                  className={`flex flex-col items-start p-3 rounded-none border text-left transition-all ${
                    isFull
                      ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60"
                      : isSelected
                      ? "bg-blue-600 border-blue-600 text-white shadow-none cursor-pointer"
                      : "bg-white border-slate-200 hover:border-slate-400 cursor-pointer"
                  }`}
                >
                  <span className="text-sm font-bold font-mono">{slot.timeRange}</span>
                  <div className="mt-1 flex items-center justify-between w-full">
                    <span className={`text-[10px] font-bold font-mono uppercase ${
                      isFull 
                        ? "text-slate-400" 
                        : isSelected 
                        ? "text-blue-100" 
                        : isContested 
                        ? "text-amber-600 font-bold"
                        : "text-slate-500"
                    }`}>
                      {isFull ? "Fully Booked" : `${spotsLeft} left`}
                    </span>
                    {isContested && !isFull && !isSelected && (
                      <span className="inline-flex w-1.5 h-1.5 rounded-full bg-amber-505 bg-amber-500 animate-ping" />
                    )}
                  </div>
                </button>
              );
            })}
            {morningSlots.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-4 col-span-2">No morning sessions scheduled.</p>
            )}
          </div>
        </div>

        {/* Afternoon Slots */}
        <div className="bg-slate-50 p-4 rounded-none border border-slate-250 border-slate-200 space-y-3">
          <div className="flex items-center space-x-2 text-slate-700 font-bold text-xs uppercase tracking-wider">
            <Clock className="w-4 h-4 text-amber-500" />
            <span>Afternoon Sessions / 下午门诊</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {afternoonSlots.map((slot) => {
              const spotsLeft = slot.maxCapacity - slot.bookedCount;
              const isFull = spotsLeft <= 0;
              const isSelected = selectedId === slot.id;

              return (
                <button
                  key={slot.id}
                  id={`slot-${slot.id}`}
                  disabled={isFull}
                  onClick={() => onSelect(slot)}
                  className={`flex flex-col items-start p-3 rounded-none border text-left transition-all ${
                    isFull
                      ? "bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60"
                      : isSelected
                      ? "bg-blue-600 border-blue-600 text-white shadow-none cursor-pointer"
                      : "bg-white border-slate-200 hover:border-slate-400 cursor-pointer"
                  }`}
                >
                  <span className="text-sm font-bold font-mono">{slot.timeRange}</span>
                  <span className={`text-[10px] font-bold mt-1 font-mono uppercase ${
                    isFull ? "text-slate-400" : isSelected ? "text-blue-100" : "text-slate-500"
                  }`}>
                    {isFull ? "Fully Booked" : `${spotsLeft} left`}
                  </span>
                </button>
              );
            })}
            {afternoonSlots.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-4 col-span-2">No afternoon sessions scheduled.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
