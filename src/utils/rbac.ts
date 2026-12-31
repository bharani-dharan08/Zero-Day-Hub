import type { Course, ManagedCollection, UserRole } from '../types/models';

export const BOOTSTRAP_ADMIN_EMAIL = 'ashwinsivasamy08@gmail.com';

export const ALL_ROLES: readonly UserRole[] = [
  'student',
  'instructor',
  'staff',
  'founder',
  'admin',
] as const;

export interface RoleMetadata {
  role: UserRole;
  label: string;
  summary: string;
  dashboardSubtitle: string;
}

export const ROLE_METADATA: Record<UserRole, RoleMetadata> = {
  student: {
    role: 'student',
    label: 'Student',
    summary: 'Access public learning tracks, manage your personal profile, and track upcoming events.',
    dashboardSubtitle: 'Learner Workspace',
  },
  instructor: {
    role: 'instructor',
    label: 'Instructor',
    summary: 'Maintain explicitly assigned courses, syllabi, and learning outcomes.',
    dashboardSubtitle: 'Instructor & Mentor Workspace',
  },
  staff: {
    role: 'staff',
    label: 'Staff',
    summary: 'Execute assigned operational tasks and maintain authorized kit, project, and event listings.',
    dashboardSubtitle: 'Operations Workspace',
  },
  founder: {
    role: 'founder',
    label: 'Founder',
    summary: 'Publish and organize courses, projects, kits, events, and platform announcements with live inventory summaries.',
    dashboardSubtitle: 'Executive & Content Overview',
  },
  admin: {
    role: 'admin',
    label: 'Administrator',
    summary: 'Manage users, assign roles, govern platform content, review inquiries, and inspect audit logs.',
    dashboardSubtitle: 'System & Access Administration',
  },
};

export interface PermissionMatrixRow {
  capability: string;
  student: boolean;
  instructor: boolean;
  staff: boolean;
  founder: boolean;
  admin: boolean;
}

export const PERMISSIONS_MATRIX: readonly PermissionMatrixRow[] = [
  {
    capability: 'Browse published courses, projects, kits & events',
    student: true,
    instructor: true,
    staff: true,
    founder: true,
    admin: true,
  },
  {
    capability: 'Edit permitted personal profile fields (never role)',
    student: true,
    instructor: true,
    staff: true,
    founder: true,
    admin: true,
  },
  {
    capability: 'Edit explicitly assigned courses',
    student: false,
    instructor: true,
    staff: false,
    founder: true,
    admin: true,
  },
  {
    capability: 'View & update status on assigned operational tasks',
    student: false,
    instructor: false,
    staff: true,
    founder: true,
    admin: true,
  },
  {
    capability: 'Create, preview, publish & unpublish global content',
    student: false,
    instructor: false,
    staff: false,
    founder: true,
    admin: true,
  },
  {
    capability: 'Review contact inquiries & audit logs',
    student: false,
    instructor: false,
    staff: false,
    founder: true,
    admin: true,
  },
  {
    capability: 'Manage user accounts & assign privileged roles',
    student: false,
    instructor: false,
    staff: false,
    founder: false,
    admin: true,
  },
];

export type DashboardTabId =
  | 'overview'
  | 'profile'
  | 'content'
  | 'tasks'
  | 'inquiries'
  | 'users'
  | 'audit'
  | 'security';

export interface DashboardNavItem {
  id: DashboardTabId;
  label: string;
}

export function isValidRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (ALL_ROLES as readonly string[]).includes(value);
}

export function canManageGlobalContent(role: UserRole): boolean {
  return role === 'founder' || role === 'admin';
}

export function canManageCollection(role: UserRole, collection: ManagedCollection): boolean {
  if (role === 'admin' || role === 'founder') return true;
  if (role === 'staff') {
    return collection === 'projects' || collection === 'products' || collection === 'events';
  }
  return false;
}

export function canPublishContent(role: UserRole): boolean {
  return role === 'founder' || role === 'admin';
}

export function canEditCourse(role: UserRole, uid: string, course: Pick<Course, 'instructorIds'>): boolean {
  if (role === 'admin' || role === 'founder') return true;
  if (role === 'instructor') {
    return Array.isArray(course.instructorIds) && course.instructorIds.includes(uid);
  }
  return false;
}

export function canManageUsersAndRoles(role: UserRole): boolean {
  return role === 'admin';
}

export function canAssignRole(actorRole: UserRole, actorUid: string, targetUid: string): boolean {
  if (actorRole !== 'admin') return false;
  if (actorUid === targetUid) return false;
  return true;
}

export function canViewAuditLogs(role: UserRole): boolean {
  return role === 'admin' || role === 'founder';
}

export function canViewInquiries(role: UserRole): boolean {
  return role === 'admin' || role === 'founder' || role === 'staff';
}

export function canCreateTasks(role: UserRole): boolean {
  return role === 'admin' || role === 'founder';
}

export function canViewTasks(role: UserRole): boolean {
  return role === 'admin' || role === 'founder' || role === 'staff';
}

export function getDashboardTabsForRole(role: UserRole): DashboardNavItem[] {
  const tabs: DashboardNavItem[] = [{ id: 'overview', label: 'Overview' }];

  if (role === 'admin' || role === 'founder' || role === 'staff' || role === 'instructor') {
    tabs.push({
      id: 'content',
      label: role === 'instructor' ? 'Assigned Courses' : 'Content CMS',
    });
  }

  if (canViewTasks(role)) {
    tabs.push({ id: 'tasks', label: 'Operations Tasks' });
  }

  if (canViewInquiries(role)) {
    tabs.push({ id: 'inquiries', label: 'Inquiries' });
  }

  if (canManageUsersAndRoles(role)) {
    tabs.push({ id: 'users', label: 'Users & Roles' });
  }

  if (canViewAuditLogs(role)) {
    tabs.push({ id: 'audit', label: 'Audit Log' });
  }

  tabs.push({ id: 'profile', label: 'Profile & Auth' });
  tabs.push({ id: 'security', label: 'Access Matrix' });

  return tabs;
}
