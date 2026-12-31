import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'instructor' | 'staff' | 'founder' | 'admin';

export type ContentStatus = 'draft' | 'published' | 'archived';

export type TechCategory =
  | 'Cybersecurity'
  | 'Embedded & IoT'
  | 'Robotics'
  | 'Cloud & DevOps'
  | 'Software Engineering'
  | 'Applied AI';

export type KitCategory =
  | 'Electronics & IoT'
  | 'Robotics'
  | 'Cybersecurity Hardware'
  | 'Developer Toolkits';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type KitAvailability = 'in_stock' | 'preorder_interest' | 'out_of_stock';

export type EventType = 'Webinar' | 'Workshop' | 'Bootcamp' | 'Masterclass' | 'Hackathon';

export type RegistrationStatus = 'open' | 'coming_soon' | 'closed';

export type AnnouncementCategory = 'Platform' | 'Courses' | 'Kits' | 'Events';

export type ContactTopic =
  | 'General Support'
  | 'Courses & Curriculum'
  | 'Hardware Kits'
  | 'Workshops & Hackathons'
  | 'Institution / Mentorship';

export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'open' | 'in_progress' | 'completed';

export type AuditAction =
  | 'role_updated'
  | 'content_created'
  | 'content_updated'
  | 'content_published'
  | 'content_unpublished'
  | 'content_deleted'
  | 'task_created'
  | 'starter_catalog_seeded';

export type FirestoreDate = Timestamp | string | null;

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  phoneNumber?: string;
  role: UserRole;
  photoURL?: string;
  bio?: string;
  skills?: string[];
  createdAt: FirestoreDate;
  updatedAt: FirestoreDate;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: TechCategory;
  level: DifficultyLevel;
  duration: string;
  prerequisites?: string;
  outcomes?: string[];
  lessons?: string[];
  instructorName?: string;
  instructorIds?: string[];
  status: ContentStatus;
  imageUrl?: string;
  createdBy: string;
  createdAt: FirestoreDate;
  updatedAt: FirestoreDate;
  isSampleFixture?: boolean;
}

export interface ProjectGuide {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: TechCategory;
  difficulty: DifficultyLevel;
  estimatedHours: string;
  toolsRequired?: string[];
  repoUrl?: string;
  status: ContentStatus;
  imageUrl?: string;
  createdBy: string;
  createdAt: FirestoreDate;
  updatedAt: FirestoreDate;
  isSampleFixture?: boolean;
}

export interface ProductKit {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: KitCategory;
  difficulty: DifficultyLevel;
  components?: string[];
  availability: KitAvailability;
  indicativePriceInr?: number;
  status: ContentStatus;
  imageUrl?: string;
  createdBy: string;
  createdAt: FirestoreDate;
  updatedAt: FirestoreDate;
  isSampleFixture?: boolean;
}

export interface EventListing {
  id: string;
  title: string;
  slug: string;
  description: string;
  eventType: EventType;
  startTime: string;
  endTime: string;
  timeZone: string;
  location?: string;
  registrationStatus: RegistrationStatus;
  capacity?: number;
  status: ContentStatus;
  imageUrl?: string;
  createdBy: string;
  createdAt: FirestoreDate;
  updatedAt: FirestoreDate;
  isSampleFixture?: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: AnnouncementCategory;
  status: ContentStatus;
  createdBy: string;
  createdAt: FirestoreDate;
  updatedAt: FirestoreDate;
  isSampleFixture?: boolean;
}

export interface StaffTask {
  id: string;
  title: string;
  description: string;
  assigneeUid: string;
  priority: TaskPriority;
  status: TaskStatus;
  createdBy: string;
  createdAt: FirestoreDate;
  updatedAt: FirestoreDate;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
  status: 'new' | 'reviewed' | 'resolved';
  createdAt: FirestoreDate;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail?: string;
  action: AuditAction;
  targetCollection: string;
  targetId: string;
  summary: string;
  createdAt: FirestoreDate;
}

export interface CourseProgressRecord {
  courseId: string;
  userId: string;
  completedLessonIds: string[];
  totalLessons: number;
  updatedAt: FirestoreDate;
}

export type ManagedCollection =
  | 'courses'
  | 'projects'
  | 'products'
  | 'events'
  | 'announcements';
