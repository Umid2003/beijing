/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Department, Doctor, TimeSlot, Booking, SystemStats } from "../types.js";

const API_BASE = ""; // Relative routes allow Express-Vite unified proxying

export async function getDepartments(): Promise<Department[]> {
  const res = await fetch(`${API_BASE}/api/departments`);
  if (!res.ok) throw new Error("Failed to load clinical departments.");
  return res.json();
}

export async function getDoctors(deptId?: string): Promise<Doctor[]> {
  const query = deptId ? `?deptId=${encodeURIComponent(deptId)}` : "";
  const res = await fetch(`${API_BASE}/api/doctors${query}`);
  if (!res.ok) throw new Error("Failed to load doctor rosters.");
  return res.json();
}

export async function getDoctorDetail(id: string): Promise<Doctor> {
  const res = await fetch(`${API_BASE}/api/doctors/${id}`);
  if (!res.ok) throw new Error("Doctor detail not found.");
  return res.json();
}

export async function getTimeSlots(doctorId: string, date?: string): Promise<TimeSlot[]> {
  let url = `${API_BASE}/api/slots?doctorId=${encodeURIComponent(doctorId)}`;
  if (date) {
    url += `&date=${encodeURIComponent(date)}`;
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to retrieve medical time slots.");
  return res.json();
}

export async function createBooking(params: {
  patientName: string;
  patientIdCard: string;
  patientPhone: string;
  symptoms: string;
  deptId: string;
  doctorId: string;
  slotId: string;
}): Promise<Booking> {
  const res = await fetch(`${API_BASE}/api/book`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Reservation failed due to server error.");
  }
  return res.json();
}

export async function getBookings(searchQuery?: string): Promise<Booking[]> {
  const query = searchQuery ? `?searchQuery=${encodeURIComponent(searchQuery)}` : "";
  const res = await fetch(`${API_BASE}/api/bookings${query}`);
  if (!res.ok) throw new Error("Failed to query appointments list.");
  return res.json();
}

export async function cancelBooking(bookingId: string): Promise<{ message: string; booking: Booking }> {
  const res = await fetch(`${API_BASE}/api/bookings/${bookingId}/cancel`, {
    method: "POST",
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Failed to cancel appointment.");
  }
  return res.json();
}

export async function getSystemStats(): Promise<SystemStats> {
  const res = await fetch(`${API_BASE}/api/stats`);
  if (!res.ok) throw new Error("Failed to access performance diagnostics.");
  return res.json();
}

export interface ParallelTestResult {
  testSlotId: string;
  originalBookedCount: number;
  maxCapacity: number;
  successesCount: number;
  conflictsCount: number;
  detailedBreakdown: Array<{
    patientName: string;
    statusCode: number;
    data: any;
  }>;
}

export async function runConcurrencyTest(slotId: string): Promise<ParallelTestResult> {
  const res = await fetch(`${API_BASE}/api/concurrency-test`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slotId }),
  });
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error || "Concurrency simulation request failed.");
  }
  return res.json();
}
