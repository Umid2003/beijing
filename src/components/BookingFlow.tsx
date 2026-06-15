/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Doctor, Department, TimeSlot, Booking } from "../types.js";
import { 
  User, 
  CreditCard, 
  Phone, 
  FileText, 
  Check, 
  Copy, 
  Calendar, 
  Clock, 
  AlertCircle,
  X,
  Stethoscope,
  Printer
} from "lucide-react";

interface BookingFormProps {
  selectedDept: Department | null;
  selectedDoctor: Doctor | null;
  selectedSlot: TimeSlot | null;
  onSubmit: (formData: {
    patientName: string;
    patientIdCard: string;
    patientPhone: string;
    symptoms: string;
  }) => Promise<void>;
  onCancel: () => void;
}

export function BookingForm({ selectedDept, selectedDoctor, selectedSlot, onSubmit, onCancel }: BookingFormProps) {
  const [formData, setFormData] = React.useState({
    patientName: "",
    patientIdCard: "",
    patientPhone: "",
    symptoms: "",
  });
  
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    if (!formData.patientName.trim()) return "Please enter the patient's name (请输入就诊人姓名).";
    if (!formData.patientIdCard.trim()) return "Please enter the patient's ID Card number (请输入身份证号).";
    
    // Support either general testing length or 18 digit Chinese State ID specs
    const idLen = formData.patientIdCard.trim().length;
    if (idLen < 8) return "ID card holds invalid length. Please double check (身份证号格式不正确)。";

    if (!formData.patientPhone.trim()) return "Please enter the mobile phone number (请输入手机号码).";
    if (formData.patientPhone.trim().length < 10) return "Phone number should be at least 10 numbers (手机号格式不正确)。";

    return null;
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const validationError = validate();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(formData);
    } catch (err: any) {
      setErrorMsg(err.message || "An unexpected error occurred during database allocation.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!selectedDept || !selectedDoctor || !selectedSlot) {
    return (
      <div id="booking-incomplete-alert" className="p-6 rounded-2xl border bg-amber-50 border-amber-200 text-amber-800 flex items-start space-x-3 text-sm">
        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-bold block">Selection Incomplete / 未选择完整号源</span>
          <span className="block mt-1">Please make sure you have fully chosen a clinical unit, Doctor, and specific time slot to proceed.</span>
          <span className="block mt-1 text-xs">您须依次选好预约的科室、主治医师及具体就诊时段，系统方能加载预留挂号单。</span>
        </div>
      </div>
    );
  }

  return (
    <div id="booking-form-box" className="p-8 bg-white rounded-none border border-slate-200 space-y-6">
      <div className="border-b border-slate-100 pb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-900 uppercase">4. Confirm Medical Ticket / 第四步：确认就诊挂号单</h3>
          <p className="text-xs text-slate-400 mt-0.5 font-bold uppercase tracking-wide">Please provide patient identification for registration records.</p>
        </div>
        <button
          id="abort-flow-btn"
          onClick={onCancel}
          className="p-1 cursor-pointer text-slate-400 hover:text-slate-600 rounded-none hover:bg-slate-50 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Ticket Allocation Details summary banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-none bg-slate-50 text-xs border border-slate-200">
        <div className="space-y-1">
          <span className="text-slate-400 block uppercase font-bold text-[9px] tracking-wider">Clinical Department / 科室</span>
          <span className="font-bold text-slate-800 text-sm flex items-center gap-1">
            <Stethoscope className="w-4 h-4 text-blue-600" />
            {selectedDept.nameCn}
          </span>
        </div>
        <div className="space-y-1">
          <span className="text-slate-400 block uppercase font-bold text-[9px] tracking-wider">Assigned Doctor / 门诊医师</span>
          <span className="font-bold text-slate-800 text-sm">
            {selectedDoctor.nameCn} ({selectedDoctor.titleCn.split("/")[0].trim()})
          </span>
        </div>
        <div className="space-y-1">
          <span className="text-slate-400 block uppercase font-bold text-[9px] tracking-wider">Time Slot / 预约时段</span>
          <span className="font-bold text-blue-600 text-sm flex items-center gap-1 font-mono uppercase">
            <Calendar className="w-3.5 h-3.5" />
            {selectedSlot.date} {selectedSlot.timeRange}
          </span>
        </div>
      </div>

      {/* Input Fields Form */}
      <form onSubmit={handleFormSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 bg-rose-50 border-l-4 border-rose-500 text-rose-800 rounded-none text-xs font-bold flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Patient Name */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
              Patient Name / 就诊人姓名 <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                name="patientName"
                id="patientName"
                required
                placeholder="e.g. John Doe / 张明"
                value={formData.patientName}
                onChange={handleChange}
                className="w-full bg-white border border-slate-200 rounded-none py-2.5 pl-10 pr-4 text-sm text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600/20 font-sans"
              />
            </div>
          </div>

          {/* Patient ID Card */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
              ID Card Number / 身份证号码 <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <CreditCard className="w-4 h-4" />
              </span>
              <input
                type="text"
                name="patientIdCard"
                id="patientIdCard"
                required
                placeholder="18-digit identity number"
                value={formData.patientIdCard}
                onChange={handleChange}
                className="w-full bg-white border border-slate-200 rounded-none py-2.5 pl-10 pr-4 text-sm text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600/20 font-mono"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Mobile Phone */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
              Contact Phone / 手机号码 <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                <Phone className="w-4 h-4" />
              </span>
              <input
                type="tel"
                name="patientPhone"
                id="patientPhone"
                required
                placeholder="11-digit mobile phone"
                value={formData.patientPhone}
                onChange={handleChange}
                className="w-full bg-white border border-slate-200 rounded-none py-2.5 pl-10 pr-4 text-sm text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600/20 font-mono"
              />
            </div>
          </div>

          {/* Registration Charge Info */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
              Registration Fee Payment / 挂号费用交付
            </label>
            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-none px-4 py-2.5">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Outpatient booking fee</span>
              <span className="text-base font-black text-blue-600 font-mono">¥{selectedDoctor.fee}</span>
            </div>
          </div>
        </div>

        {/* Symptoms Textarea */}
        <div className="space-y-1.5">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
            Patient Symptoms / 主诉及病情简述 (选填)
          </label>
          <div className="relative">
            <span className="absolute top-3 left-3.5 text-slate-400">
              <FileText className="w-4 h-4" />
            </span>
            <textarea
              name="symptoms"
              id="symptoms"
              rows={2}
              placeholder="Briefly state symptoms or medical history to help doctors pre-diagnose..."
              value={formData.symptoms}
              onChange={handleChange}
              className="w-full bg-white border border-slate-200 rounded-none py-2.5 pl-10 pr-4 text-sm text-slate-800 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600/20 font-sans"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 border border-slate-200 text-slate-600 rounded-none py-3 font-bold hover:bg-slate-50 hover:text-slate-850 cursor-pointer text-[10px] uppercase tracking-widest transition-all text-center"
          >
            Go Back (返回上步)
          </button>
          <button
            type="submit"
            id="submit-booking-btn"
            disabled={isSubmitting}
            className={`flex-[2] rounded-none py-3 cursor-pointer font-bold text-white transition-all text-center text-[10px] uppercase tracking-[0.15em] ${
              isSubmitting ? "bg-blue-400 cursor-not-allowed" : "bg-slate-900 hover:bg-slate-800"
            }`}
          >
            {isSubmitting ? "Book-Locking Slot..." : "Confirm Booking (确认预约挂号)"}
          </button>
        </div>
      </form>
    </div>
  );
}

interface BookingReceiptProps {
  booking: Booking;
  doctor: Doctor | null;
  department: Department | null;
  onCancelBooking: (bookingId: string) => Promise<void>;
  onClose: () => void;
}

export function BookingReceipt({ booking, doctor, department, onCancelBooking, onClose }: BookingReceiptProps) {
  const [copied, setCopied] = React.useState(false);
  const [isCancelling, setIsCancelling] = React.useState(false);
  const [cancelError, setCancelError] = React.useState<string | null>(null);

  const handleCopy = () => {
    try {
      navigator.clipboard.writeText(booking.bookingNo);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error(err);
    }
  };

  const executeCancel = async () => {
    if (!window.confirm("Are you sure you want to cancel this hospital appointment slot? 取消挂号后名额将立刻释放回就诊号池。 是否确认取消?")) {
      return;
    }
    
    setIsCancelling(true);
    setCancelError(null);
    try {
      await onCancelBooking(booking.id);
    } catch (err: any) {
      setCancelError(err.message || "Cancellation failed.");
    } finally {
      setIsCancelling(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const isCancelled = booking.status === "cancelled";

  return (
    <div id="booking-receipt-box" className="p-8 bg-white rounded-none border border-slate-200 max-w-lg mx-auto relative overflow-hidden">
      {/* Decorative colored top header bar */}
      <div className={`absolute top-0 inset-x-0 h-1.5 ${
        isCancelled ? "bg-rose-500" : "bg-blue-600"
      }`} />

      {/* Booking State header */}
      <div className="flex flex-col items-center justify-center text-center py-4">
        <div className={`w-12 h-12 rounded-none flex items-center justify-center mb-2 border ${
          isCancelled ? "bg-rose-50 text-rose-600 border-rose-200" : "bg-blue-50 text-blue-600 border-blue-200"
        }`}>
          <Check className="w-5 h-5 animate-pulse" />
        </div>
        <h4 className={`text-base font-black uppercase tracking-wide ${isCancelled ? "text-rose-600" : "text-blue-600"}`}>
          {isCancelled ? "Appointment Cancelled (预约已取消)" : "Appointments Succesfully Slotted! (预约挂号成功)"}
        </h4>
        <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
          {isCancelled ? "This slot reservation has been freed successfully" : "Please save your outpatient ticket number below"}
        </p>
      </div>

      {/* Ticket Body - Structured as traditional physical receipt */}
      <div className="border border-slate-200 rounded-none p-5 bg-slate-50 space-y-4">
        {/* Reservation ID & Date row */}
        <div className="flex justify-between items-center pb-3 border-b border-dashed border-slate-200">
          <div>
            <span className="text-[9px] block font-black text-slate-400 uppercase leading-none tracking-wider">Register ID / 挂号凭证单</span>
            <div className="mt-1 flex items-center space-x-1.5">
              <span className="text-sm font-extrabold text-slate-800 font-mono leading-none">{booking.bookingNo}</span>
              <button
                id="copy-booking-no-btn"
                onClick={handleCopy}
                className="text-slate-400 hover:text-blue-600 p-0.5 rounded-none cursor-pointer"
                title="Copy ticket ID"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-blue-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[9px] block font-black text-slate-400 uppercase leading-none tracking-wider">Status / 就诊状态</span>
            <span className={`inline-block mt-1.5 px-2 py-0.5 text-[9px] font-black rounded-none uppercase tracking-wider ${
              isCancelled 
                ? "bg-rose-100 text-rose-700" 
                : "bg-blue-100 text-blue-800"
            }`}>
              {booking.status}
            </span>
          </div>
        </div>

        {/* Doctor and Department */}
        <div className="grid grid-cols-2 gap-4 pb-3 border-b border-dashed border-slate-200 text-xs font-bold text-slate-800">
          <div>
            <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Department / 预约科室</span>
            <span className="mt-0.5 block text-sm">
              {department ? department.nameCn : "Cardiology (心血管内科)"}
            </span>
          </div>
          <div>
            <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Specialist Doctor / 接诊医生</span>
            <span className="mt-0.5 block text-sm">
              {doctor ? doctor.nameCn : "Dr. Alexander Chen"}
              <span className="text-xs font-semibold text-slate-400 ml-1">
                {doctor ? doctor.titleCn.split("/")[0].trim() : "Chief Physician"}
              </span>
            </span>
          </div>
        </div>

        {/* Appointment Time range and Calendar day */}
        <div className="grid grid-cols-2 gap-4 pb-3 border-b border-dashed border-slate-200 text-xs">
          <div>
            <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Appointment Date / 就诊日期</span>
            <span className="font-extrabold text-slate-800 mt-0.5 block font-mono text-sm">
              {booking.date}
            </span>
          </div>
          <div>
            <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Time Slot / 接诊时段</span>
            <span className="font-extrabold text-blue-600 mt-0.5 block font-mono text-sm leading-none">
              {booking.timeRange}
            </span>
          </div>
        </div>

        {/* Patient registration detail */}
        <div className="grid grid-cols-2 gap-4 pb-3 border-b border-dashed border-slate-200 text-xs">
          <div>
            <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Patient Name / 患者姓名</span>
            <span className="font-extrabold text-slate-800 mt-0.5 block text-sm">
              {booking.patientName}
            </span>
          </div>
          <div>
            <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Queue Position / 排队号</span>
            <span className="font-black text-amber-600 mt-0.5 block font-mono text-sm">
              No.{booking.queueNumber} 号 <span className="text-[10px] font-bold text-slate-400">({booking.timeRange.split("-")[0].trim()})</span>
            </span>
          </div>
        </div>

        {/* Symptoms block */}
        <div className="text-xs pb-1">
          <span className="text-[9px] font-black text-slate-400 block uppercase tracking-wider">Stated Symptoms / 病情主诉</span>
          <p className="text-slate-600 mt-1 italic font-semibold line-clamp-2">
            "{booking.symptoms}"
          </p>
        </div>

        {/* Real-time QR scanner visual mock using pure HTML elements */}
        {!isCancelled && (
          <div className="flex flex-col items-center justify-center p-3.5 bg-white border border-dashed border-slate-200 gap-1.5">
            <div className="w-24 h-24 border border-blue-600/30 p-1 flex items-center justify-center bg-slate-50 relative">
              {/* Outer decorative corner crosshairs */}
              <div className="absolute top-1 left-1 w-2 h-2 border-t border-l border-blue-600" />
              <div className="absolute top-1 right-1 w-2 h-2 border-t border-r border-blue-600" />
              <div className="absolute bottom-1 left-1 w-2 h-2 border-b border-l border-blue-600" />
              <div className="absolute bottom-1 right-1 w-2 h-2 border-b border-r border-blue-600" />

              {/* Styled CSS Matrix box mocking barcode */}
              <div className="grid grid-cols-7 gap-1 w-16 h-16 opacity-80">
                {Array.from({ length: 49 }).map((_, i) => {
                  const isActive = (i * 7 + (i % 3) * 5 + 3) % 2 === 0;
                  const isCorner = 
                    (i < 3 && i % 7 < 3) || 
                    (i < 3 && i % 7 > 3) || 
                    (i > 41 && i % 7 < 3);
                  return (
                    <div 
                      key={i} 
                      className={`rounded-none ${
                        isCorner 
                          ? "bg-blue-800" 
                          : isActive 
                          ? "bg-slate-700" 
                          : "bg-transparent"
                      }`} 
                    />
                  );
                })}
              </div>
            </div>
            <span className="text-[9px] font-bold text-slate-400 font-mono tracking-widest uppercase">PATIENT_PASS_GH_{booking.bookingNo}</span>
          </div>
        )}
      </div>

      {cancelError && (
        <div className="mt-3 p-3 bg-rose-50 text-rose-800 border-l-4 border-rose-500 rounded-none text-xs font-bold">
          {cancelError}
        </div>
      )}

      {/* Footer Instructions / Action Triggers */}
      <div className="mt-5 space-y-3">
        {!isCancelled ? (
          <div className="p-4 rounded-none bg-blue-50/50 border border-blue-100 text-[11px] text-blue-900 leading-normal">
            <span className="font-extrabold block uppercase tracking-wide text-[9px] text-blue-700">📌 Guideline for Arrival / 挂号预约就诊提示：</span>
            <span className="block mt-1">Please arrive 15 minutes prior to the queue time. Present this outpatient pass at the clinical nurse triage desk of {department?.nameCn || "the selected clinical unit"} for QR-ticket activation.</span>
            <span className="block mt-1 font-bold">请于就诊时段前15分钟，凭此电子凭证或挂号号牌到【{department?.nameCn || "所挂科室"}】前台扫码核销。</span>
          </div>
        ) : (
          <div className="p-4 rounded-none bg-rose-50/55 border border-rose-100 text-[11px] text-rose-900 leading-normal">
            <span className="font-extrabold block uppercase tracking-wide text-[9px] text-rose-700">🚫 Registration Canceled / 门诊挂号退订提示：</span>
            <span className="block mt-1">We have successfully canceled this outpatient booking spot and immediately released the quota back to the department directory. You are welcome to search and re-schedule as needed.</span>
            <span className="block mt-1">此预约号源已全额释放，不可再用于门诊就医签到。如需看诊，请重新选择时段。</span>
          </div>
        )}

        <div className="flex gap-2 text-[10px] font-bold uppercase tracking-wider">
          {!isCancelled && (
            <button
              id="cancel-booking-btn"
              disabled={isCancelling}
              onClick={executeCancel}
              className={`flex-1 border text-rose-600 border-rose-200 cursor-pointer rounded-none py-2.5 hover:bg-rose-50 transition-colors ${
                isCancelling ? "opacity-40 cursor-not-allowed" : ""
              }`}
            >
              {isCancelling ? "Cancelling..." : "Cancel Appointment (退号)"}
            </button>
          )}

          {!isCancelled && (
            <button
              onClick={handlePrint}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 border border-slate-200 text-slate-600 rounded-none hover:bg-slate-100 cursor-pointer"
              title="Print Outpatient Pass Line Ticket"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
          )}

          <button
            onClick={onClose}
            className="flex-1 bg-slate-900 hover:bg-slate-800 cursor-pointer text-white rounded-none py-2.5 transition-colors text-center"
          >
            Finished (完成)
          </button>
        </div>
      </div>
    </div>
  );
}
