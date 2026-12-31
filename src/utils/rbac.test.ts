import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAssignRole,
  canEditCourse,
  canManageCollection,
  canManageGlobalContent,
  canManageUsersAndRoles,
  canPublishContent,
  canViewAuditLogs,
  getDashboardTabsForRole,
  isValidRole,
} from './rbac';

test('validates only the five defined roles', () => {
  assert.equal(isValidRole('student'), true);
  assert.equal(isValidRole('instructor'), true);
  assert.equal(isValidRole('staff'), true);
  assert.equal(isValidRole('founder'), true);
  assert.equal(isValidRole('admin'), true);
  assert.equal(isValidRole('superadmin'), false);
  assert.equal(isValidRole(''), false);
});

test('students cannot publish content, manage collections, or manage users', () => {
  assert.equal(canManageGlobalContent('student'), false);
  assert.equal(canPublishContent('student'), false);
  assert.equal(canManageUsersAndRoles('student'), false);
  assert.equal(canViewAuditLogs('student'), false);
  assert.equal(canManageCollection('student', 'courses'), false);
  assert.equal(canEditCourse('student', 'u1', { instructorIds: ['u1'] }), false);
});

test('instructors can edit only explicitly assigned courses and cannot publish globally', () => {
  assert.equal(canEditCourse('instructor', 'inst-1', { instructorIds: ['inst-1'] }), true);
  assert.equal(canEditCourse('instructor', 'inst-2', { instructorIds: ['inst-1'] }), false);
  assert.equal(canPublishContent('instructor'), false);
  assert.equal(canManageUsersAndRoles('instructor'), false);
});

test('staff can manage operational collections but cannot publish global courses or assign roles', () => {
  assert.equal(canManageCollection('staff', 'projects'), true);
  assert.equal(canManageCollection('staff', 'products'), true);
  assert.equal(canManageCollection('staff', 'events'), true);
  assert.equal(canManageCollection('staff', 'courses'), false);
  assert.equal(canPublishContent('staff'), false);
  assert.equal(canManageUsersAndRoles('staff'), false);
});

test('founders can publish global content and inspect audit logs, but only admins manage user roles', () => {
  assert.equal(canManageGlobalContent('founder'), true);
  assert.equal(canPublishContent('founder'), true);
  assert.equal(canViewAuditLogs('founder'), true);
  assert.equal(canManageUsersAndRoles('founder'), false);
  assert.equal(canAssignRole('founder', 'f1', 'u2'), false);
});

test('admins can assign roles to other users but cannot modify their own role', () => {
  assert.equal(canManageUsersAndRoles('admin'), true);
  assert.equal(canAssignRole('admin', 'admin-1', 'user-2'), true);
  assert.equal(canAssignRole('admin', 'admin-1', 'admin-1'), false);
});

test('dashboard navigation tabs strictly match least-privilege role capabilities', () => {
  const studentTabs = getDashboardTabsForRole('student').map((t) => t.id);
  assert.deepEqual(studentTabs, ['overview', 'profile', 'security']);

  const adminTabs = getDashboardTabsForRole('admin').map((t) => t.id);
  assert.equal(adminTabs.includes('users'), true);
  assert.equal(adminTabs.includes('audit'), true);
  assert.equal(adminTabs.includes('content'), true);
});
