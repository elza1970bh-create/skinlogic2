
export type UserRole = 'STUDENT' | 'TEACHER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  class?: string;
  school?: string;
  password?: string; // In a real app, this would be hashed on the server
}

export interface Question {
  table: number;
  multiplier: number;
  answer: number;
  userAnswer?: number;
  isCorrect?: boolean;
  timeTaken?: number; // in seconds
}

export interface TestAttempt {
  id: string;
  userId: string;
  date: string;
  score: number;
  totalQuestions: number;
  timeSpent: number; // total seconds
  questions: Question[];
  mode: 'PRACTICE' | 'ASSESSMENT';
}

export interface TableStats {
  table: number;
  accuracy: number;
  avgTime: number;
  totalAttempts: number;
}

export interface PerformanceAlert {
  id: string;
  studentId: string;
  studentName: string;
  table: number;
  accuracy: number;
  date: string;
  class?: string;
}
