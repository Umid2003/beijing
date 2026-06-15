/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { Department, Doctor, TimeSlot, Booking, SystemStats } from "./src/types.js";

// Multi-threaded/multi-request concurrency solution using Mutex
class Mutex {
  private queue: (() => void)[] = [];
  private isLocked = false;

  async acquire(): Promise<void> {
    if (!this.isLocked) {
      this.isLocked = true;
      return;
    }
    return new Promise<void>((resolve) => {
      this.queue.push(resolve);
    });
  }

  release(): void {
    if (this.queue.length > 0) {
      const nextInQueue = this.queue.shift();
      if (nextInQueue) {
        nextInQueue();
        return;
      }
    }
    this.isLocked = false;
  }
}

class SlotLockManager {
  private locks = new Map<string, Mutex>();

  getLock(slotId: string): Mutex {
    let lock = this.locks.get(slotId);
    if (!lock) {
      lock = new Mutex();
      this.locks.set(slotId, lock);
    }
    return lock;
  }
}

// Global Slot Concurrency Lock Manager
const slotLockManager = new SlotLockManager();

// Configure __dirname since we are in ES Module context
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_FILE_PATH = path.join(process.cwd(), "data_db.json");

// Local variable to store stats counter for concurrency collision
let concurrencyCollisionsBlockedCount = 0;

// Seed Initial Data
function getInitialData() {
  const departments: Department[] = [
    {
      id: "cardi",
      name: "Cardiology",
      nameCn: "心血管内科",
      description: "Diagnosis and treatment of heart and vascular disorders, hypertension, and coronary disease.",
      descriptionCn: "专门诊断与治疗心脏病、高血压、冠心病、心肌炎等血管及循环系统疾病。",
      icon: "Heart"
    },
    {
      id: "pedia",
      name: "Pediatrics",
      nameCn: "儿科",
      description: "Comprehensive medical care for infants, children, and adolescents, specializing in development.",
      descriptionCn: "全面关注婴幼儿、儿童和青少年的健康成长，精治小儿呼吸道、哮喘及发育异常等健康问题。",
      icon: "Baby"
    },
    {
      id: "neuro",
      name: "Neurology",
      nameCn: "神经内科",
      description: "Specialized treatment for disorders of the nervous system, including stroke, migraines, and epilepsy.",
      descriptionCn: "专治由神经系统病变引起的头痛、眩晕、中风肢体不便、癫痫及睡眠障碍等病症。",
      icon: "Brain"
    },
    {
      id: "ortho",
      name: "Orthopedics",
      nameCn: "骨科",
      description: "Correction of deformities or functional impairments of the skeletal system, joints, and injuries.",
      descriptionCn: "矫治骨骼肌肉系统病变与损伤，方向涵盖骨折复位、关节置换术及运动医学康复治疗。",
      icon: "Activity" // Stand-in for bone/motor activity
    },
    {
      id: "genmed",
      name: "General Medicine",
      nameCn: "全科医学科",
      description: "Primary healthcare, preventive medicine, routing checkups, and common adult acute illnesses.",
      descriptionCn: "首诊疾病筛查、慢性病日常随访、健康预防检查、多系统常见病综合诊治服务。",
      icon: "Stethoscope"
    }
  ];

  const doctors: Doctor[] = [
    // Cardiology
    {
      id: "doc_1",
      deptId: "cardi",
      name: "Dr. Alexander Chen",
      nameCn: "陈明才",
      title: "Chief Physician",
      titleCn: "主任医师 / 教授",
      specialty: "Coronary Heart Disease & Hypertension",
      specialtyCn: "冠心病微创介入治疗、难治性高血压、心肌肥厚",
      fee: 100,
      rating: 4.9,
      bio: "Dr. Chen has over 25 years of cardiovascular experience, pioneering complex stents & coronary care.",
      bioCn: "陈教授从事心血管内科临床工作25余年，在冠心病介入手术及难治性高血压等方面造诣深厚。",
      avatar: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=256&q=80"
    },
    {
      id: "doc_2",
      deptId: "cardi",
      name: "Dr. Helen Wang",
      nameCn: "王海莉",
      title: "Associate Chief Physician",
      titleCn: "副主任医师",
      specialty: "Arrythmia & Chronic Heart Failure",
      specialtyCn: "心律失常药物调节、慢性心力衰竭、房颤精细化管理",
      fee: 50,
      rating: 4.8,
      bio: "Dr. Wang is focused on non-invasive diagnostic techniques and long-term cardiac rehabilitation care.",
      bioCn: "王医生专注于无创影像心脏诊断技术与慢病长期康复，提供极具亲和力的人性化医疗看护。",
      avatar: "https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&w=256&q=80"
    },
    // Pediatrics
    {
      id: "doc_3",
      deptId: "pedia",
      name: "Dr. Lucas Zhang",
      nameCn: "张少华",
      title: "Chief Physician",
      titleCn: "主任医师",
      specialty: "Pediatric Respiratory & Allergies",
      specialtyCn: "小儿反复发热、慢性哮喘咳嗽、过敏性疾病筛查及干预",
      fee: 80,
      rating: 4.9,
      bio: "Dr. Zhang helps parents navigate pediatric asthmas, building strong defense systems for delicate lungs.",
      bioCn: "张主任在儿童呼吸疾病与严重过敏原管理方面极富权威，致力于为脆弱的新生肺泡撑起保护伞。",
      avatar: "https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=256&q=80"
    },
    {
      id: "doc_4",
      deptId: "pedia",
      name: "Dr. Sophia Liu",
      nameCn: "刘晓梅",
      title: "Associate Chief Physician",
      titleCn: "副主任医师",
      specialty: "Growth & Nutritional Counseling",
      specialtyCn: "婴幼儿喂养困难、生长停滞、早产儿追赶生长发育评估",
      fee: 50,
      rating: 4.7,
      bio: "Specializes in developmental checks, early child dietary guidelines, and adolescent endocrine balance.",
      bioCn: "刘医生擅长儿童早教发育指标评测评估、小儿微量元素缺陷干预、学龄期营养障碍疾病指导。",
      avatar: "https://images.unsplash.com/photo-1614608682850-e0d6ed316d47?auto=format&fit=crop&w=256&q=80"
    },
    // Neurology
    {
      id: "doc_5",
      deptId: "neuro",
      name: "Dr. Arthur Xu",
      nameCn: "徐建国",
      title: "Chief Physician",
      titleCn: "主任医师 / 硕士生导师",
      specialty: "Cerebrovascular Disease & Stroke Prevention",
      specialtyCn: "脑脊髓血管病早期干预、急性脑梗死救治溶栓、偏头痛机制",
      fee: 100,
      rating: 5.0,
      bio: "A highly acclaimed neurologist dedicated to stroke diagnostics and advanced brain circulation therapies.",
      bioCn: "徐教授曾前往国际顶尖脑血管科学习交流，主导过多项脑血管闭塞再通及卒中抢救尖端课题。",
      avatar: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=256&q=80"
    },
    {
      id: "doc_6",
      deptId: "neuro",
      name: "Dr. Chloe Gao",
      nameCn: "高颖兰",
      title: "Attending Physician",
      titleCn: "主治医师",
      specialty: "Sleep Disorders & Chronic Anxiety",
      specialtyCn: "顽固性失眠行为疗法、帕金森早期运动迟缓筛查、认知退化",
      fee: 30,
      rating: 4.6,
      bio: "An compassionate doctor utilizing combined neuro-therapy models to handle sleep disturbances and mood disorders.",
      bioCn: "高医生主攻失眠诱发的睡眠结构重塑多功能检测，提供神经医学调适与心理健康双重指导方案。",
      avatar: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=256&q=80" // Backup avatar
    },
    // Orthopedics
    {
      id: "doc_7",
      deptId: "ortho",
      name: "Dr. Marc Zhao",
      nameCn: "赵长青",
      title: "Chief Physician",
      titleCn: "主任医师",
      specialty: "Joint Replacement & Spine Deformities",
      specialtyCn: "人工膝髋关节微创置换、颈椎椎管狭窄减压术、严重脊柱侧弯",
      fee: 120,
      rating: 4.9,
      bio: "Possesses vast expert surgical precision in minimally invasive orthopedic and articular reconstruction.",
      bioCn: "赵主任是国内顶尖骨关节外科学家，累计成功主刀复杂人工皮肉关节置换及翻修手术逾三千例。",
      avatar: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=256&q=80"
    },
    {
      id: "doc_8",
      deptId: "ortho",
      name: "Dr. Emma Yang",
      nameCn: "杨丽欣",
      title: "Associate Chief Physician",
      titleCn: "副主任医师",
      specialty: "Sports Medicine & Ligament Repair",
      specialtyCn: "膝负重前交叉韧带断裂重建、肩袖撕裂显微修复、软骨损伤",
      fee: 60,
      rating: 4.8,
      bio: "Active consultant for athletic squads, implementing arthroscopic surgeries with fast outpatient recoveries.",
      bioCn: "杨医生擅长高级关节镜微创技术，曾担任省级体育代表队特邀康复骨科医疗保障顾问。",
      avatar: "https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&w=256&q=80"
    },
    // General Medicine
    {
      id: "doc_9",
      deptId: "genmed",
      name: "Dr. Robert Wu",
      nameCn: "吴国胜",
      title: "Chief Physician",
      titleCn: "主任医师",
      specialty: "Geriatric Chronic Multidisease & Health Optimization",
      specialtyCn: "老年多系统多病共存联合干预、心功能/呼吸联合筛查、代谢调理",
      fee: 40,
      rating: 4.8,
      bio: "Over 30 years of primary prevention expertise, providing deep diagnostic triage and medication reviews.",
      bioCn: "吴医生擅长全套体检报告精准解读，为慢病病患提供多科室服药冲突排查及精简化用药建议。",
      avatar: "https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=256&q=80"
    },
    {
      id: "doc_10",
      deptId: "genmed",
      name: "Dr. Iris Lin",
      nameCn: "林静姿",
      title: "Attending Physician",
      titleCn: "主治医师",
      specialty: "Acute Infections & Metabolic Syndrome",
      specialtyCn: "呼吸道季节性感冒感染、二型糖尿病血糖控制、全身体检初审",
      fee: 20,
      rating: 4.7,
      bio: "Committed to delivering efficient primary diagnostics and early signs screen for hyperlipidemia and diabetes.",
      bioCn: "林医生擅长各类常发急症的首诊分流指导，提供精细而全面的新陈代谢评估及饮食行为规划。",
      avatar: "https://images.unsplash.com/photo-1594824813573-246434de83fb?auto=format&fit=crop&w=256&q=80"
    }
  ];

  // Generate date strings dynamically for the next 5 days (e.g. 2026-06-08, 06-09, etc.)
  const slots: TimeSlot[] = [];
  const daysToShow = 5;
  const today = new Date();

  doctors.forEach((doc) => {
    for (let i = 0; i < daysToShow; i++) {
      const scheduleDate = new Date();
      scheduleDate.setDate(today.getDate() + i);
      const dateStr = scheduleDate.toISOString().split("T")[0];

      // Define standard shifts
      const timeSlotsConfig = [
        { idSuffix: "s1", range: "08:30 - 09:30", period: "morning" as const, capacity: 5 },
        { idSuffix: "s2", range: "10:00 - 11:00", period: "morning" as const, capacity: 5 },
        { idSuffix: "s3", range: "14:00 - 15:00", period: "afternoon" as const, capacity: 5 },
        { idSuffix: "s4", range: "15:30 - 16:30", period: "afternoon" as const, capacity: 5 },
      ];

      timeSlotsConfig.forEach((config) => {
        const slotId = `${doc.id}_${dateStr}_${config.idSuffix}`;
        
        // Define a specialty setup for of Concurrency Stress Testing
        // If it's today (i = 0), Dr. Alexander Chen (doc_1), Slot 1: set booked count to 4 (1 left!)
        // This is the ideal slot to test parallel reservations.
        let booked = 0;
        if (doc.id === "doc_1" && i === 0 && config.idSuffix === "s1") {
          booked = 4; // Only 1 spot remaining! Highly contested.
        }

        slots.push({
          id: slotId,
          doctorId: doc.id,
          date: dateStr,
          timeRange: config.range,
          period: config.period,
          maxCapacity: config.capacity,
          bookedCount: booked
        });
      });
    }
  });

  const bookings: Booking[] = [
    {
      id: "bk_1",
      bookingNo: "GH202606080001",
      patientName: "John Doe (张大伟)",
      patientIdCard: "110101199003072314",
      patientPhone: "13800138000",
      symptoms: "Mild hypertension and palpitations (轻微心慌高血压三年，需定期开药评估)",
      deptId: "cardi",
      doctorId: "doc_1",
      date: today.toISOString().split("T")[0],
      timeRange: "08:30 - 09:30",
      slotId: "doc_1_" + today.toISOString().split("T")[0] + "_s1",
      createdAt: new Date(today.getTime() - 200000000).toISOString(),
      status: "confirmed",
      queueNumber: 1
    },
    {
      id: "bk_2",
      bookingNo: "GH202606080002",
      patientName: "Sarah Connor (康纳)",
      patientIdCard: "320101199205128091",
      patientPhone: "13912345678",
      symptoms: "Flu-like fever and dry throat for children (孩子低烧，流鼻涕、喉咙干痒咳)",
      deptId: "pedia",
      doctorId: "doc_3",
      date: today.toISOString().split("T")[0],
      timeRange: "10:00 - 11:00",
      slotId: "doc_3_" + today.toISOString().split("T")[0] + "_s2",
      createdAt: new Date(today.getTime() - 100000000).toISOString(),
      status: "confirmed",
      queueNumber: 1
    }
  ];

  return {
    departments,
    doctors,
    slots,
    bookings
  };
}

// Load DB helper
function readDB(): { departments: Department[]; doctors: Doctor[]; slots: TimeSlot[]; bookings: Booking[] } {
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const data = fs.readFileSync(DB_FILE_PATH, "utf8");
      const parsed = JSON.parse(data);
      
      // Keep static departments and doctors fresh, but load bookings & slots dynamically.
      // Additionally, if the dates inside stored slots are older than today, refresh slot dates
      // to keep the app working gracefully for the future days.
      const initial = getInitialData();
      const todayStr = new Date().toISOString().split("T")[0];
      
      // Let's verify if the stored slots contain current Dates
      const hasFreshSlots = parsed.slots && parsed.slots.some((s: TimeSlot) => s.date >= todayStr);
      
      if (!hasFreshSlots) {
        // If slots are stale (e.g. from a past run weeks ago), reset slots & merge bookings
        console.log("Stale slot dates detected. Regenerating current slots database...");
        parsed.slots = initial.slots;
      }
      
      // Maintain departments and doctors schemas
      parsed.departments = initial.departments;
      parsed.doctors = initial.doctors;
      
      return parsed;
    }
  } catch (err) {
    console.error("Error reading database file, starting fresh:", err);
  }

  // Generate first-time database structure & write to disk
  const freshData = getInitialData();
  writeDB(freshData);
  return freshData;
}

// Write DB helper
function writeDB(data: any) {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to write to database file:", err);
  }
}

// Start Server Boot
async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to support JSON parsing
  app.use(express.json());

  // CORS support
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, DELETE");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  // REST API Routes
  
  // 1. Get Departments
  app.get("/api/departments", (req, res) => {
    const db = readDB();
    res.json(db.departments);
  });

  // 2. Get Doctors
  app.get("/api/doctors", (req, res) => {
    const db = readDB();
    const { deptId } = req.query;
    if (deptId) {
      const filtered = db.doctors.filter(doc => doc.deptId === deptId);
      return res.json(filtered);
    }
    res.json(db.doctors);
  });

  // 3. Get Specific Doctor Detail
  app.get("/api/doctors/:id", (req, res) => {
    const db = readDB();
    const doctor = db.doctors.find(doc => doc.id === req.params.id);
    if (!doctor) {
      return res.status(404).json({ error: "Doctor not found (找不到该医生)" });
    }
    res.json(doctor);
  });

  // 4. Get Available Slots for a Doctor
  app.get("/api/slots", (req, res) => {
    const db = readDB();
    const { doctorId, date } = req.query;
    
    let filtered = db.slots;
    if (doctorId) {
      filtered = filtered.filter(slot => slot.doctorId === doctorId);
    }
    if (date) {
      filtered = filtered.filter(slot => slot.date === date);
    }
    
    res.json(filtered);
  });

  // 5. Create a Booking (With concurrency protection)
  app.post("/api/book", async (req, res) => {
    const { patientName, patientIdCard, patientPhone, symptoms, deptId, doctorId, slotId } = req.body;

    // Validate inputs
    if (!patientName || !patientIdCard || !patientPhone || !deptId || !doctorId || !slotId) {
      return res.status(400).json({ 
        error: "Required fields are missing. 请填写完整的就诊人及号源信息。" 
      });
    }

    // Acquire lock for this specific slot to prevent double allocation/overbooking races!
    const lock = slotLockManager.getLock(slotId);
    await lock.acquire();

    try {
      // Perform database operations within critical region
      const db = readDB();
      
      const slotIndex = db.slots.findIndex(s => s.id === slotId);
      if (slotIndex === -1) {
        lock.release();
        return res.status(404).json({ error: "Selected time slot does not exist (预约号源已下架)." });
      }

      const slot = db.slots[slotIndex];

      // CRITICAL CHECK: Concurrency Race Condition Guard
      if (slot.bookedCount >= slot.maxCapacity) {
        concurrencyCollisionsBlockedCount++; // Increment collision stats
        console.warn(`[CONCURRENCY WARN] Locked-Collision Blocked on slot: ${slotId}. Target: ${slot.bookedCount}/${slot.maxCapacity}`);
        lock.release();
        return res.status(409).json({ 
          error: "Booking failed. Slot was fully booked in a split-second race! (号源已满：同步排队人数过多，号源已被瞬间抢占！)" 
        });
      }

      // Decrement the slot inventory (Increase the booked counter)
      const newBookedCount = slot.bookedCount + 1;
      db.slots[slotIndex].bookedCount = newBookedCount;

      // Create a booking record
      const todayStr = new Date().toISOString().split("T")[0].replace(/-/g, "");
      const bookingSequence = String(db.bookings.length + 1).padStart(4, "0");
      const bookingNo = `GH${todayStr}${bookingSequence}`;
      
      const newBooking: Booking = {
        id: `bk_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        bookingNo,
        patientName,
        patientIdCard,
        patientPhone,
        symptoms: symptoms || "General Consultation (常规诊疗咨询)",
        deptId,
        doctorId,
        date: slot.date,
        timeRange: slot.timeRange,
        slotId,
        createdAt: new Date().toISOString(),
        status: "confirmed",
        queueNumber: newBookedCount
      };

      db.bookings.push(newBooking);
      writeDB(db);

      // Successfully reserved! Release lock and respond.
      lock.release();
      return res.status(201).json(newBooking);

    } catch (err: any) {
      // In case of fatal errors, release slot lock to avoid deadlock
      lock.release();
      console.error("Booking handler error:", err);
      return res.status(500).json({ error: "Internal booking mechanism error." });
    }
  });

  // 6. View All Bookings (Searchable by phone or ID card for patient convenience)
  app.get("/api/bookings", (req, res) => {
    const db = readDB();
    const { searchQuery } = req.query;

    if (searchQuery) {
      const queryStr = String(searchQuery).trim();
      const filtered = db.bookings.filter(bk => 
        bk.patientPhone.includes(queryStr) || 
        bk.patientIdCard.includes(queryStr) ||
        bk.patientName.toLowerCase().includes(queryStr.toLowerCase()) ||
        bk.bookingNo.includes(queryStr)
      );
      return res.json(filtered);
    }

    // Default return all sorted by date desc
    const sorted = [...db.bookings].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json(sorted);
  });

  // 7. Cancel a Booking
  app.post("/api/bookings/:id/cancel", (req, res) => {
    const db = readDB();
    const { id } = req.params;

    const bookingIndex = db.bookings.findIndex(bk => bk.id === id);
    if (bookingIndex === -1) {
      return res.status(404).json({ error: "Booking record index not found (预约记录不存在)." });
    }

    const booking = db.bookings[bookingIndex];
    if (booking.status === "cancelled") {
      return res.status(400).json({ error: "Booking is already cancelled (该预约已是在取消状态)." });
    }

    // Recover the slot count
    const slotIndex = db.slots.findIndex(s => s.id === booking.slotId);
    if (slotIndex !== -1) {
      const currentBooked = db.slots[slotIndex].bookedCount;
      db.slots[slotIndex].bookedCount = Math.max(0, currentBooked - 1);
    }

    // Mark booking cancel status
    db.bookings[bookingIndex].status = "cancelled";
    writeDB(db);

    res.json({ message: "Appointment cancelled successfully (预约取消成功，号源已释出)", booking: db.bookings[bookingIndex] });
  });

  // 8. Stats & Performance Diagnostics Panel
  app.get("/api/stats", (req, res) => {
    const db = readDB();
    
    const activeBookings = db.bookings.filter(b => b.status === "confirmed").length;
    const cancelledBookings = db.bookings.filter(b => b.status === "cancelled").length;

    const stats: SystemStats = {
      totalBookings: db.bookings.length,
      activeBookings,
      cancelledBookings,
      concurrencyCollisionsBlocked: concurrencyCollisionsBlockedCount,
      departmentsCount: db.departments.length,
      doctorsCount: db.doctors.length
    };

    res.json(stats);
  });

  // 9. Automated Parallel Concurrency Test trigger
  // Simulates 10 patients hitting the `/api/book` route in parallel for a single remaining slot.
  app.post("/api/concurrency-test", async (req, res) => {
    const { slotId } = req.body;
    if (!slotId) {
      return res.status(400).json({ error: "Target Slot ID required." });
    }

    const db = readDB();
    const targetSlot = db.slots.find(s => s.id === slotId);
    if (!targetSlot) {
      return res.status(440).json({ error: "Slot not found" });
    }

    // Let's create mock patient parameters for 10 parallel requests
    const simulatedPatients = Array.from({ length: 10 }).map((_, index) => ({
      patientName: `Stress Patient ${String.fromCharCode(65 + index)} (模拟病患 ${index + 1})`,
      patientIdCard: `11010119900101${String(1000 + index).substr(1, 4)}`,
      patientPhone: `188000000${String(10 + index)}`,
      symptoms: `Stress test trigger. Parallel execution thread ${index + 1}.`,
      deptId: "cardi",
      doctorId: "doc_1",
      slotId: slotId
    }));

    console.log(`[CONCURRENCY TEST] Spawning 10 parallel fetch requests on highly-contested slot: ${slotId}`);

    // Call locally inside the router to trigger parallel bookings
    // This is asynchronous, but all started concurrently with Promise.all
    const promises = simulatedPatients.map(async (patient) => {
      // Standardize the fetch structure
      const mockReq = {
        body: patient
      };
      
      let mockResStatus = 200;
      let mockResData: any = {};

      const mockRes = {
        status: (code: number) => {
          mockResStatus = code;
          return mockRes;
        },
        json: (data: any) => {
          mockResData = data;
          return mockRes;
        }
      };

      // Manually trigger endpoint handle in parallel
      // We wrap the callback to simulate Express runtime
      try {
        // Express route handler simulation
        // Because node has async/await yields during readDB / lock.acquire,
        // we can see our Mutex synchronization mechanism work perfectly!
        await app._router.stack
          .find((layer: any) => layer.route && layer.route.path === "/api/book")
          .route.stack[0].handle(mockReq, mockRes);
      } catch (e: any) {
        mockResStatus = 500;
        mockResData = { error: e.message };
      }

      return {
        patientName: patient.patientName,
        statusCode: mockResStatus,
        data: mockResData
      };
    });

    const results = await Promise.all(promises);

    // Sum up the successful results vs locked status
    const successes = results.filter(r => r.statusCode === 201);
    const conflicts = results.filter(r => r.statusCode === 409);

    res.json({
      testSlotId: slotId,
      originalBookedCount: targetSlot.bookedCount,
      maxCapacity: targetSlot.maxCapacity,
      successesCount: successes.length,
      conflictsCount: conflicts.length,
      detailedBreakdown: results
    });
  });

  // Integrating Vite in Dev mode
  if (process.env.NODE_ENV !== "production") {
    console.log("Vite integrating as middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Statics for Cloud Run
    const distPath = path.join(process.cwd(), "dist");
    app.get("/assets/*", (req, res, next) => {
      // Express Static serves assets
      next();
    });
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Bind server port
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[HOSPITAL SYSTEM] Express + Vite backend listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Critical server bootstrap failure:", error);
});
