export interface MockCourse {
  id: string;
  shortCode: string;
  code: string;
  name: string;
  lecturer: string;
  credits: number;
  colorHex: string;
  completedMaterials: number;
  totalMaterials: number;
  attendedMeetings: number;
  totalMeetings: number;
}

export interface MockSchedule {
  id: string;
  dayIndex: number; // 0=Sen, 1=Sel, 2=Rab, 3=Kam, 4=Jum
  dayLabel: string;
  startTime: string;
  endTime: string;
  courseCode: string;
  courseName: string;
  colorHex: string;
  room: string;
  mode: "online" | "offline";
}

export interface MockMaterial {
  id: string;
  title: string;
  courseCode: string;
  courseColor: string;
  week: number;
  type: "PDF" | "Slide" | "Catatan";
  fileName: string;
  size: string;
  completed: boolean;
}

export interface MockAssignment {
  id: string;
  title: string;
  courseCode: string;
  courseColor: string;
  dueLabel: string;
  urgent: boolean;
  status: "todo" | "in_progress" | "submitted";
  platform: string;
}

export const MOCK_COURSES: MockCourse[] = [
  {
    id: "c1",
    shortCode: "ALG",
    code: "IF204",
    name: "Struktur Data & Algoritma",
    lecturer: "Dr. Hendra Wijaya",
    credits: 4,
    colorHex: "#2563EB",
    completedMaterials: 9,
    totalMaterials: 12,
    attendedMeetings: 10,
    totalMeetings: 11,
  },
  {
    id: "c2",
    shortCode: "SBD",
    code: "IF208",
    name: "Sistem Basis Data",
    lecturer: "Prof. Nadia Kusuma",
    credits: 3,
    colorHex: "#7C3AED",
    completedMaterials: 8,
    totalMaterials: 10,
    attendedMeetings: 9,
    totalMeetings: 10,
  },
  {
    id: "c3",
    shortCode: "PWB",
    code: "IF302",
    name: "Pemrograman Web Modern",
    lecturer: "Rizky Pratama, M.Kom",
    credits: 3,
    colorHex: "#10B981",
    completedMaterials: 11,
    totalMaterials: 12,
    attendedMeetings: 11,
    totalMeetings: 11,
  },
  {
    id: "c4",
    shortCode: "AI",
    code: "IF310",
    name: "Kecerdasan Buatan",
    lecturer: "Dr. Sinta Maharani",
    credits: 3,
    colorHex: "#F59E0B",
    completedMaterials: 6,
    totalMaterials: 10,
    attendedMeetings: 8,
    totalMeetings: 10,
  },
];

export const CAMPUS_LINKS = [
  { shortCode: "SIA", bgHex: "#2563EB", textHex: "#FFFFFF" },
  { shortCode: "LMS", bgHex: "#7C3AED", textHex: "#FFFFFF" },
  { shortCode: "LIB", bgHex: "#10B981", textHex: "#FFFFFF" },
  { shortCode: "ZOM", bgHex: "#0EA5E9", textHex: "#FFFFFF" },
];

export const MOCK_SCHEDULES: MockSchedule[] = [
  {
    id: "s1",
    dayIndex: 0,
    dayLabel: "Senin",
    startTime: "08:00",
    endTime: "09:40",
    courseCode: "ALG",
    courseName: "Struktur Data & Algoritma",
    colorHex: "#2563EB",
    room: "Gedung B • R.302",
    mode: "offline",
  },
  {
    id: "s2",
    dayIndex: 0,
    dayLabel: "Senin",
    startTime: "13:00",
    endTime: "14:40",
    courseCode: "PWB",
    courseName: "Pemrograman Web Modern",
    colorHex: "#10B981",
    room: "Zoom Meeting",
    mode: "online",
  },
  {
    id: "s3",
    dayIndex: 1,
    dayLabel: "Selasa",
    startTime: "10:00",
    endTime: "11:40",
    courseCode: "SBD",
    courseName: "Sistem Basis Data",
    colorHex: "#7C3AED",
    room: "Lab Basis Data 2",
    mode: "offline",
  },
  {
    id: "s4",
    dayIndex: 2,
    dayLabel: "Rabu",
    startTime: "09:00",
    endTime: "10:40",
    courseCode: "AI",
    courseName: "Kecerdasan Buatan",
    colorHex: "#F59E0B",
    room: "Zoom • Link Tersimpan",
    mode: "online",
  },
  {
    id: "s5",
    dayIndex: 3,
    dayLabel: "Kamis",
    startTime: "08:00",
    endTime: "10:30",
    courseCode: "ALG",
    courseName: "Praktikum Algoritma",
    colorHex: "#2563EB",
    room: "Lab Komputasi 1",
    mode: "offline",
  },
  {
    id: "s6",
    dayIndex: 4,
    dayLabel: "Jumat",
    startTime: "13:30",
    endTime: "15:10",
    courseCode: "PWB",
    courseName: "Studio Web & PWA",
    colorHex: "#10B981",
    room: "Gedung C • R.204",
    mode: "offline",
  },
];

export const MOCK_MATERIALS: MockMaterial[] = [
  {
    id: "m1",
    title: "Graph & Shortest Path (Dijkstra)",
    courseCode: "ALG",
    courseColor: "#2563EB",
    week: 7,
    type: "PDF",
    fileName: "Pertemuan-07-Graph.pdf",
    size: "2.4 MB",
    completed: true,
  },
  {
    id: "m2",
    title: "Normalisasi Database 1NF–BCNF",
    courseCode: "SBD",
    courseColor: "#7C3AED",
    week: 6,
    type: "Slide",
    fileName: "SBD-Normalisasi-W6.pdf",
    size: "3.1 MB",
    completed: true,
  },
  {
    id: "m3",
    title: "Server Actions & Caching di Next.js",
    courseCode: "PWB",
    courseColor: "#10B981",
    week: 7,
    type: "Catatan",
    fileName: "Catatan-NextJS-AppRouter.md",
    size: "48 KB",
    completed: false,
  },
  {
    id: "m4",
    title: "Heuristic Search & A* Algorithm",
    courseCode: "AI",
    courseColor: "#F59E0B",
    week: 6,
    type: "PDF",
    fileName: "AI-AStar-Search.pdf",
    size: "1.9 MB",
    completed: false,
  },
];

export const MOCK_ASSIGNMENTS: MockAssignment[] = [
  {
    id: "a1",
    title: "Laporan Praktikum 4 — Normalisasi SQL",
    courseCode: "SBD",
    courseColor: "#7C3AED",
    dueLabel: "Besok • 23:59",
    urgent: true,
    status: "in_progress",
    platform: "LMS Kampus",
  },
  {
    id: "a2",
    title: "Implementasi Dijkstra & BFS di TypeScript",
    courseCode: "ALG",
    courseColor: "#2563EB",
    dueLabel: "3 Hari Lagi • 21:00",
    urgent: false,
    status: "todo",
    platform: "GitHub Classroom",
  },
  {
    id: "a3",
    title: "Desain Wireframe & PWA Manifest",
    courseCode: "PWB",
    courseColor: "#10B981",
    dueLabel: "5 Hari Lagi • 17:00",
    urgent: false,
    status: "todo",
    platform: "LMS Kampus",
  },
  {
    id: "a4",
    title: "Review Paper: Transformer Attention",
    courseCode: "AI",
    courseColor: "#F59E0B",
    dueLabel: "Selesai • Kemarin",
    urgent: false,
    status: "submitted",
    platform: "Google Classroom",
  },
];
