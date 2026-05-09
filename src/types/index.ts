export type AttendanceStatus = 'scheduled' | 'checked_in' | 'absent' | 'cancelled' | 'makeup';

export type CourseType = 'piano' | 'guitar' | 'violin' | 'vocals' | 'drums' | 'other';

export interface Student {
  id: number;
  name: string;
  phone: string;
  birthDate?: string;
  createdAt: string;
  totalClasses: number;
  usedClasses: number;
}

export interface Course {
  id: number;
  name: string;
  instructor: string;
  courseType: CourseType;
  capacity: number;
  startTime: string;
  date: string;
  enrolledCount: number;
}

export interface Attendance {
  id: number;
  studentId: number;
  courseId: number;
  status: AttendanceStatus;
  signedInAt?: string;
  notes?: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}
