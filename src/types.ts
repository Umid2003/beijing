/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Shared models for Hospital Booking System (挂号系统)

export interface Department {
  id: string;
  name: string;
  nameCn: string;
  description: string;
  descriptionCn: string;
  icon: string; // Lucide icon name
}

export interface Doctor {
  id: string;
  deptId: string;
  name: string;
  nameCn: string;
  title: string;
  titleCn: string;
  specialty: string;
  specialtyCn: string;
  fee: number;
  rating: number;
  bio: string;
  bioCn: string;
  avatar: string; // Base64 or icon/color representation
}

export interface TimeSlot {
  id: string;
  doctorId: string;
  date: string; // YYYY-MM-DD
  timeRange: string; // e.g., "08:30 - 09:30"
  period: "morning" | "afternoon";
  maxCapacity: number;
  bookedCount: number;
}

export interface Booking {
  id: string;
  bookingNo: string; // Format: GHYYYYMMDDXXXX
  patientName: string;
  patientIdCard: string;
  patientPhone: string;
  symptoms: string;
  deptId: string;
  doctorId: string;
  date: string;
  timeRange: string;
  slotId: string;
  createdAt: string;
  status: "confirmed" | "cancelled";
  queueNumber: number; // e.g., 5 (5th patient of this slot)
}

// Stats representation
export interface SystemStats {
  totalBookings: number;
  activeBookings: number;
  cancelledBookings: number;
  concurrencyCollisionsBlocked: number;
  departmentsCount: number;
  doctorsCount: number;
}
