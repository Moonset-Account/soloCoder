export type UserRole = 'INTERNAL' | 'EXTERNAL';
export type MediaType = 'IMAGE' | 'VIDEO';
export type MediaStatus = 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'SUBMITTED' | 'NEEDS_REVIEW';
export type ProgressStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'DELAYED';
export type FeedbackStatus = 'PENDING' | 'RESOLVED' | 'CLOSED' | 'REOPENED';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface Site {
  id: string;
  name: string;
  address: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  userId: string;
  description: string;
  status: ProgressStatus;
  isActive: boolean;
  startDate: Date;
  expectedEndDate: Date;
  actualEndDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProgressStage {
  id: string;
  siteId: string;
  name: string;
  description: string;
  orderIndex: number;
  status: ProgressStatus;
  startDate: Date | null;
  endDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProgressEntry {
  id: string;
  siteId: string;
  stageId: string | null;
  userId: string;
  title: string;
  description: string;
  entryDate: Date;
  location: string | null;
  notes: string | null;
  status: ProgressStatus;
  isDraft: boolean;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface MediaItem {
  id: string;
  siteId: string;
  entryId: string | null;
  stageId?: string | null;
  title: string;
  description: string | null;
  fileName: string;
  fileSize: number;
  mimeType: string;
  type: MediaType;
  width: number;
  height: number;
  userId: string;
  url: string;
  thumbnailUrl: string | null;
  tags: string[];
  location: string | null;
  notes: string | null;
  version?: number;
  versionNumber: number;
  parentId: string | null;
  isLatest: boolean;
  status: MediaStatus;
  capturedBy: string;
  capturedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface MediaVersion {
  id: string;
  mediaItemId: string;
  version: number;
  url: string;
  changeLog: string;
  createdBy: string;
  createdAt: Date;
}

export interface Feedback {
  id: string;
  siteId: string;
  entryId: string | null;
  userId: string;
  title: string;
  content: string;
  priority: number;
  status: FeedbackStatus;
  assigneeId: string | null;
  createdBy: string;
  response: string | null;
  responseDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export const PrismaClient = class {
  constructor() {}
  $connect() {}
  $disconnect() {}
};
