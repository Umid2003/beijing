/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { 
  getDepartments, 
  getDoctors, 
  getTimeSlots, 
  getSystemStats, 
  createBooking, 
  cancelBooking 
} from "./lib/api.js";
import { Department, Doctor, TimeSlot, Booking, SystemStats } from "./types.js";
import { DepartmentSelector, DoctorList, SlotPicker } from "./components/ClinicalComponents.js";
import { BookingForm, BookingReceipt } from "./components/BookingFlow.js";
import { BookingSearch } from "./components/BookingSearch.js";
import { ConcurrencyTester } from "./components/ConcurrencyTester.js";
import { StatsDashboard } from "./components/StatsDashboard.js";
import { 
  Stethoscope, 
  Activity, 
  ShieldCheck, 
  RefreshCw, 
  ClipboardCheck,
  Building,
  UserCheck
} from "lucide-react";

export default function App() {
  // Global Data States
  const [departments, setDepartments] = React.useState<Department[]>([]);
  const [doctors, setDoctors] = React.useState<Doctor[]>([]);
  const [allDoctorsList, setAllDoctorsList] = React.useState<Doctor[]>([]); // Copy for lookups
  const [slots, setSlots] = React.useState<TimeSlot[]>([]);
  const [stats, setStats] = React.useState<SystemStats | null>(null);

  // Selected State
  const [selectedDeptId, setSelectedDeptId] = React.useState<string | null>(null);
  const [selectedDoctor, setSelectedDoctor] = React.useState<Doctor | null>(null);
  const [selectedSlot, setSelectedSlot] = React.useState<TimeSlot | null>(null);

  // Overlay / Display state
  const [showForm, setShowForm] = React.useState(false);
  const [activeReceipt, setActiveReceipt] = React.useState<Booking | null>(null);

  // System Loading state
  const [loading, setLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  // Load system parameters
  const loadSystemData = React.useCallback(async () => {
    try {
      setErrorMsg(null);
      const [deptList, docList, sysStats] = await Promise.all([
        getDepartments(),
        getDoctors(), // Retrieves all doctors
        getSystemStats()
      ]);

      setDepartments(deptList);
      setAllDoctorsList(docList);
      setStats(sysStats);

      // Restore and maintain doctor filter if a department was already active
      if (selectedDeptId) {
        setDoctors(docList.filter(d => d.deptId === selectedDeptId));
      } else {
        setDoctors([]);
      }
    } catch (err: any) {
      console.error("Initialization failure:", err);
      setErrorMsg("Failed to communicate with Express full-stack API server. 请检查后端是否处于运行状态。");
    } finally {
      setLoading(false);
    }
  }, [selectedDeptId]);

  // Handle Initial Boot load
  React.useEffect(() => {
    loadSystemData();
  }, []);

  // Poll stats and reload slots helper for active actions (like stress test successes or cancels)
  const handleSystemRefresh = async () => {
    try {
      const refreshedStats = await getSystemStats();
      setStats(refreshedStats);
      
      // If a doctor is actively being viewed, reload their appointments schedule
      if (selectedDoctor) {
        const freshSlots = await getTimeSlots(selectedDoctor.id);
        setSlots(freshSlots);
      }
    } catch (error) {
      console.error("System statistics polling failed:", error);
    }
  };

  // Change active clinical department
  const handleDeptSelect = async (deptId: string) => {
    setSelectedDeptId(deptId);
    setSelectedDoctor(null);
    setSelectedSlot(null);
    setShowForm(false);
    setActiveReceipt(null);

    // Sync doctor details
    const filteredDocs = allDoctorsList.filter(d => d.deptId === deptId);
    setDoctors(filteredDocs);
    setSlots([]);
  };

  // Change active medical specialist
  const handleDoctorSelect = async (doc: Doctor) => {
    setSelectedDoctor(doc);
    setSelectedSlot(null);
    setShowForm(false);
    setActiveReceipt(null);

    try {
      setLoading(true);
      const medicalSlots = await getTimeSlots(doc.id);
      setSlots(medicalSlots);
    } catch (err: any) {
      setErrorMsg("Failed to fetch slots for selected physician.");
    } finally {
      setLoading(false);
    }
  };

  // Select specific slot
  const handleSlotSelect = (slot: TimeSlot) => {
    setSelectedSlot(slot);
    setShowForm(true); // Reveal Patient Information registry flow
    setActiveReceipt(null);
  };

  // Cancel Patient Registry flow
  const handleCancelForm = () => {
    setShowForm(false);
    setSelectedSlot(null);
  };

  // Book action callback on submission
  const handleBookingSubmit = async (formData: {
    patientName: string;
    patientIdCard: string;
    patientPhone: string;
    symptoms: string;
  }) => {
    if (!selectedDeptId || !selectedDoctor || !selectedSlot) {
      throw new Error("Missing assignment data.");
    }

    // Call REST endpoint
    const responseBooking = await createBooking({
      patientName: formData.patientName,
      patientIdCard: formData.patientIdCard,
      patientPhone: formData.patientPhone,
      symptoms: formData.symptoms,
      deptId: selectedDeptId,
      doctorId: selectedDoctor.id,
      slotId: selectedSlot.id
    });

    // Handle Success
    setActiveReceipt(responseBooking);
    setShowForm(false);
    setSelectedSlot(null); // Clear selected slot view parameters

    // Refresh slots & stats on server db to show newly decremented count live
    await handleSystemRefresh();
  };

  // Cancel dynamic booking from receipt
  const handleCancelBooking = async (bookingId: string) => {
    await cancelBooking(bookingId);
    
    // Refresh states and schedules
    await handleSystemRefresh();
    
    // Close active receipt detail overlay if cancelling it
    if (activeReceipt && activeReceipt.id === bookingId) {
      setActiveReceipt((prevReceipt) => {
        if (!prevReceipt) return null;
        return {
          ...prevReceipt,
          status: "cancelled"
        };
      });
    }
  };

  // Direct Selection lookup pass from search results to receipt visualization
  const handleLookupReceipt = (bookingObj: Booking) => {
    setActiveReceipt(bookingObj);
    // Auto populate doctor and department details if we have them
    const foundDoc = allDoctorsList.find(d => d.id === bookingObj.doctorId) || null;
    setSelectedDoctor(foundDoc);
    
    // Standardize selected dept if needed
    if (foundDoc) {
      setSelectedDeptId(foundDoc.deptId);
    }
  };

  const getSelectedDeptName = () => {
    const dept = departments.find(d => d.id === selectedDeptId);
    return dept ? dept.nameCn : "";
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      
      {/* 1. Global Header Navigation Section */}
      <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white px-8 py-4 shrink-0">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-none bg-blue-600 text-white">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg flex items-center gap-2 uppercase">
                <span>
                  北京同仁医院</span>
              </h1>
              <p className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-widest">Beijing Tongren Hospital</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="hidden md:flex items-center space-x-1.5 text-xs text-slate-500 font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>Mutex Concurrency Guard: <strong>Active</strong></span>
            </div>
            <button
              onClick={loadSystemData}
              disabled={loading}
              className="p-2 text-slate-500 hover:text-slate-850 rounded-none hover:bg-slate-100 transition cursor-pointer"
              title="Sync overall system components"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </header>

      {/* 2. Primary Page Layout Container */}
      <main className="mx-auto max-w-7xl px-8 py-8 space-y-6">
        
        {errorMsg && (
          <div className="p-4 bg-rose-50 border-l-4 border-rose-500 border border-slate-200 text-rose-800 rounded-none text-xs sm:text-sm font-bold flex items-center gap-2">
            <Activity className="w-5 h-5 text-rose-600 flex-shrink-0" />
            <div>
              <strong>Service Offline:</strong> {errorMsg}
            </div>
          </div>
        )}

        {/* Master Bento Layout Split Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column (65% width): Main Patient Booking Portal Flow */}
          <section className="lg:col-span-8 space-y-6">
            
            {/* Overlay Active Print-Ticket Receipt */}
            {activeReceipt ? (
              <div className="relative animate-fade-in">
                <BookingReceipt
                  booking={activeReceipt}
                  doctor={selectedDoctor}
                  department={departments.find(d => d.id === selectedDeptId) || null}
                  onCancelBooking={handleCancelBooking}
                  onClose={() => setActiveReceipt(null)}
                />
              </div>
            ) : showForm ? (
              /* Booking Input form */
              <div className="relative animate-fade-in">
                <BookingForm
                  selectedDept={departments.find(d => d.id === selectedDeptId) || null}
                  selectedDoctor={selectedDoctor}
                  selectedSlot={selectedSlot}
                  onSubmit={handleBookingSubmit}
                  onCancel={handleCancelForm}
                />
              </div>
            ) : (
              /* Traditional Step Booking Interface selectors */
              <div className="bg-white rounded-none border border-slate-200 p-8 space-y-8">
                <div className="border-b border-slate-100 pb-5">
                  <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded-none font-bold text-slate-500 uppercase tracking-widest">
                    Outpatient Services (普通门诊/专家门诊)
                  </span>
                  <h2 className="text-xl font-bold text-slate-900 mt-2 flex items-center gap-2 uppercase tracking-wide">
                    <ClipboardCheck className="w-5.5 h-5.5 text-blue-600" />
                    临床挂号预约挂号池
                  </h2>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                    Choose clinical departments, clinicians and active booking slots in the form below. Real-time mutex safety mechanisms coordinate reservations to guarantee slots allocations.
                  </p>
                </div>

                {/* Step 1: Department Selector */}
                <DepartmentSelector
                  departments={departments}
                  selectedId={selectedDeptId}
                  onSelect={handleDeptSelect}
                />

                {/* Step 2: Doctor list selector */}
                <DoctorList
                  doctors={doctors}
                  selectedId={selectedDoctor?.id || null}
                  onSelect={handleDoctorSelect}
                  selectedDeptName={getSelectedDeptName()}
                />

                {/* Step 3: Slot Picker */}
                <SlotPicker
                  slots={slots}
                  selectedId={selectedSlot?.id || null}
                  onSelect={handleSlotSelect}
                  selectedDoctor={selectedDoctor}
                />
              </div>
            )}
          </section>

          {/* Right Column (35% width): Administrations, Inquiry lookup and Concurrency test tools */}
          <aside className="lg:col-span-4 space-y-6">
            
            {/* System Administrative monitoring dashboard */}
            <StatsDashboard
              stats={stats}
              onRefresh={handleSystemRefresh}
            />

            {/* Concurrency stress execution suite */}
            <ConcurrencyTester
              doctors={allDoctorsList}
              slots={slots.length > 0 ? slots : (loading ? [] : slots)} // fallback mapping
              onTestSuccess={handleSystemRefresh}
            />

            {/* Registrations lookup index Inquiry Search page */}
            <BookingSearch
              doctors={allDoctorsList}
              departments={departments}
              onSelectReceipt={handleLookupReceipt}
              onRefreshTrigger={handleSystemRefresh}
            />
          </aside>
        </div>
      </main>

      {/* Modern, clean, simple footer credit */}
      <footer className="bg-white py-10 border-t border-slate-200 mt-20 text-center text-xs text-slate-400 space-y-2 select-none">
        <p className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">© 2026
          北京同仁医院</p>
      </footer>
    </div>
  );
}
