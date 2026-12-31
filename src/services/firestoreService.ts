import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  OperationType,
  db,
  handleFirestoreError,
  requireFirebase,
} from '../firebase';
import type {
  Announcement,
  AuditAction,
  AuditLog,
  ContactInquiry,
  ContactTopic,
  ContentStatus,
  Course,
  CourseProgressRecord,
  EventListing,
  ManagedCollection,
  ProductKit,
  ProjectGuide,
  StaffTask,
  TaskPriority,
  TaskStatus,
  UserProfile,
  UserRole,
} from '../types/models';
import {
  SAMPLE_ANNOUNCEMENTS,
  SAMPLE_COURSES,
  SAMPLE_EVENTS,
  SAMPLE_KITS,
  SAMPLE_PROJECTS,
} from '../data/sampleCatalog';
import { SCHEMA_LIMITS, isValidId } from '../utils/validation';

function generateDocId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${randomPart}`.slice(0, SCHEMA_LIMITS.idMax);
}

/**
 * Subscribe to published public items for a collection.
 * Enforces status == 'published' to match Firestore security rules.
 */
export function subscribePublishedCollection<T>(
  collectionName: ManagedCollection,
  maxItems: number,
  onData: (items: T[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db) {
    onData([]);
    return () => {};
  }

  const q = query(
    collection(db, collectionName),
    where('status', '==', 'published'),
    limit(maxItems)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
      onData(items);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, collectionName);
      }
    }
  );
}

/**
 * Subscribe to all items (draft, published, archived) for authorized CMS roles.
 */
export function subscribeManagedCollection<T>(
  collectionName: ManagedCollection,
  maxItems: number,
  onData: (items: T[]) => void,
  onError: (err: Error) => void,
  instructorUidFilter?: string
): Unsubscribe {
  if (!db) {
    onData([]);
    return () => {};
  }

  const baseRef = collection(db, collectionName);
  const q =
    collectionName === 'courses' && instructorUidFilter
      ? query(
          baseRef,
          where('instructorIds', 'array-contains', instructorUidFilter),
          limit(maxItems)
        )
      : query(baseRef, limit(maxItems));

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
      onData(items);
    },
    (error) => {
      onError(error);
    }
  );
}

export async function recordAuditLog(input: {
  actorUid: string;
  actorEmail?: string;
  action: AuditAction;
  targetCollection: string;
  targetId: string;
  summary: string;
}): Promise<void> {
  const { db: firestore } = requireFirebase();
  const id = generateDocId('log');
  const path = `audit_logs/${id}`;
  const payload: Record<string, unknown> = {
    id,
    actorUid: input.actorUid,
    action: input.action,
    targetCollection: input.targetCollection.slice(0, 40),
    targetId: input.targetId.slice(0, SCHEMA_LIMITS.idMax),
    summary: input.summary.slice(0, SCHEMA_LIMITS.auditSummaryMax),
    createdAt: serverTimestamp(),
  };
  if (input.actorEmail) {
    payload.actorEmail = input.actorEmail.slice(0, SCHEMA_LIMITS.emailMax);
  }
  try {
    await setDoc(doc(firestore, 'audit_logs', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveManagedItem(params: {
  collectionName: ManagedCollection;
  existingId?: string;
  data: Record<string, unknown>;
  actorUid: string;
  actorEmail?: string;
}): Promise<string> {
  const { db: firestore } = requireFirebase();
  const isUpdate = Boolean(params.existingId);
  const id = params.existingId || generateDocId(params.collectionName.slice(0, 3));

  if (!isValidId(id)) {
    throw new Error('Invalid document identifier.');
  }

  const docRef = doc(firestore, params.collectionName, id);
  const path = `${params.collectionName}/${id}`;

  try {
    if (isUpdate) {
      const updatePayload: Record<string, unknown> = {
        ...params.data,
        updatedAt: serverTimestamp(),
      };
      delete updatePayload.id;
      delete updatePayload.createdAt;
      delete updatePayload.createdBy;
      delete updatePayload.isSampleFixture;
      await updateDoc(docRef, updatePayload);
    } else {
      const createPayload: Record<string, unknown> = {
        ...params.data,
        id,
        createdBy: params.actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      delete createPayload.isSampleFixture;
      await setDoc(docRef, createPayload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      isUpdate ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }

  await recordAuditLog({
    actorUid: params.actorUid,
    actorEmail: params.actorEmail,
    action: isUpdate ? 'content_updated' : 'content_created',
    targetCollection: params.collectionName,
    targetId: id,
    summary: `${isUpdate ? 'Updated' : 'Created'} ${params.collectionName} item "${String(params.data.title || id)}"`,
  });

  return id;
}

export async function updateContentStatus(params: {
  collectionName: ManagedCollection;
  id: string;
  title: string;
  status: ContentStatus;
  actorUid: string;
  actorEmail?: string;
}): Promise<void> {
  const { db: firestore } = requireFirebase();
  const path = `${params.collectionName}/${params.id}`;
  try {
    await updateDoc(doc(firestore, params.collectionName, params.id), {
      status: params.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  await recordAuditLog({
    actorUid: params.actorUid,
    actorEmail: params.actorEmail,
    action: params.status === 'published' ? 'content_published' : 'content_unpublished',
    targetCollection: params.collectionName,
    targetId: params.id,
    summary: `Set ${params.collectionName} "${params.title}" status to ${params.status}`,
  });
}

export async function deleteManagedItem(params: {
  collectionName: ManagedCollection;
  id: string;
  title: string;
  actorUid: string;
  actorEmail?: string;
}): Promise<void> {
  const { db: firestore } = requireFirebase();
  const path = `${params.collectionName}/${params.id}`;
  try {
    await deleteDoc(doc(firestore, params.collectionName, params.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }

  await recordAuditLog({
    actorUid: params.actorUid,
    actorEmail: params.actorEmail,
    action: 'content_deleted',
    targetCollection: params.collectionName,
    targetId: params.id,
    summary: `Deleted ${params.collectionName} "${params.title}"`,
  });
}

export async function updateOwnProfile(
  uid: string,
  updates: {
    displayName: string;
    bio?: string;
    skills: string[];
    phoneNumber?: string;
  }
): Promise<void> {
  const { db: firestore } = requireFirebase();
  const path = `users/${uid}`;
  const payload: Record<string, unknown> = {
    displayName: updates.displayName.trim().slice(0, SCHEMA_LIMITS.displayNameMax),
    bio: (updates.bio || '').trim().slice(0, SCHEMA_LIMITS.bioMax),
    skills: updates.skills.slice(0, SCHEMA_LIMITS.skillsMaxCount),
    updatedAt: serverTimestamp(),
  };
  if (updates.phoneNumber !== undefined && updates.phoneNumber.trim().length > 0) {
    payload.phoneNumber = updates.phoneNumber.trim().slice(0, SCHEMA_LIMITS.phoneMax);
  }
  try {
    await updateDoc(doc(firestore, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllUsersForAdmin(): Promise<UserProfile[]> {
  const { db: firestore } = requireFirebase();
  try {
    const snap = await getDocs(query(collection(firestore, 'users'), limit(100)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function assignUserRoleByAdmin(params: {
  targetUid: string;
  targetName: string;
  newRole: UserRole;
  actorUid: string;
  actorEmail?: string;
}): Promise<void> {
  const { db: firestore } = requireFirebase();
  if (params.actorUid === params.targetUid) {
    throw new Error('Administrators cannot alter their own role from the dashboard.');
  }
  const path = `users/${params.targetUid}`;
  try {
    await updateDoc(doc(firestore, 'users', params.targetUid), {
      role: params.newRole,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  await recordAuditLog({
    actorUid: params.actorUid,
    actorEmail: params.actorEmail,
    action: 'role_updated',
    targetCollection: 'users',
    targetId: params.targetUid,
    summary: `Assigned role "${params.newRole}" to ${params.targetName}`,
  });
}

export async function fetchStaffTasks(role: UserRole, uid: string): Promise<StaffTask[]> {
  const { db: firestore } = requireFirebase();
  try {
    const baseRef = collection(firestore, 'staff_tasks');
    const q =
      role === 'staff'
        ? query(baseRef, where('assigneeUid', '==', uid), limit(50))
        : query(baseRef, limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as StaffTask);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'staff_tasks');
  }
}

export async function createStaffTask(params: {
  title: string;
  description: string;
  assigneeUid: string;
  priority: TaskPriority;
  actorUid: string;
  actorEmail?: string;
}): Promise<string> {
  const { db: firestore } = requireFirebase();
  const id = generateDocId('tsk');
  const path = `staff_tasks/${id}`;
  try {
    await setDoc(doc(firestore, 'staff_tasks', id), {
      id,
      title: params.title.trim().slice(0, SCHEMA_LIMITS.taskTitleMax),
      description: params.description.trim().slice(0, SCHEMA_LIMITS.taskDescriptionMax),
      assigneeUid: params.assigneeUid.trim().slice(0, SCHEMA_LIMITS.idMax),
      priority: params.priority,
      status: 'open',
      createdBy: params.actorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  await recordAuditLog({
    actorUid: params.actorUid,
    actorEmail: params.actorEmail,
    action: 'task_created',
    targetCollection: 'staff_tasks',
    targetId: id,
    summary: `Created task "${params.title.trim()}" assigned to ${params.assigneeUid}`,
  });
  return id;
}

export async function updateStaffTaskStatus(taskId: string, status: TaskStatus): Promise<void> {
  const { db: firestore } = requireFirebase();
  const path = `staff_tasks/${taskId}`;
  try {
    await updateDoc(doc(firestore, 'staff_tasks', taskId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitContactInquiry(input: {
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
}): Promise<string> {
  const { db: firestore } = requireFirebase();
  const id = generateDocId('inq');
  const path = `contact_inquiries/${id}`;
  try {
    await setDoc(doc(firestore, 'contact_inquiries', id), {
      id,
      name: input.name.trim().slice(0, SCHEMA_LIMITS.contactNameMax),
      email: input.email.trim().slice(0, SCHEMA_LIMITS.emailMax),
      topic: input.topic,
      message: input.message.trim().slice(0, SCHEMA_LIMITS.contactMessageMax),
      status: 'new',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
  return id;
}

export async function fetchContactInquiries(): Promise<ContactInquiry[]> {
  const { db: firestore } = requireFirebase();
  try {
    const snap = await getDocs(query(collection(firestore, 'contact_inquiries'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ContactInquiry);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contact_inquiries');
  }
}

export async function updateContactInquiryStatus(
  inquiryId: string,
  status: 'new' | 'reviewed' | 'resolved'
): Promise<void> {
  const { db: firestore } = requireFirebase();
  const path = `contact_inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(firestore, 'contact_inquiries', inquiryId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAuditLogs(): Promise<AuditLog[]> {
  const { db: firestore } = requireFirebase();
  try {
    const snap = await getDocs(
      query(collection(firestore, 'audit_logs'), orderBy('createdAt', 'desc'), limit(40))
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as AuditLog);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'audit_logs');
  }
}

/**
 * Explicit, authorized one-time action for Founder/Admin to publish the starter
 * catalog (9 documents total, <= 10 docs quota guardrail) into live Firestore.
 */
export async function seedStarterCatalogToFirestore(actor: {
  uid: string;
  email?: string;
}): Promise<number> {
  const { db: firestore } = requireFirebase();
  const batch = writeBatch(firestore);
  let count = 0;

  const stripFixture = <T extends { isSampleFixture?: boolean }>(item: T) => {
    const copy = { ...item };
    delete copy.isSampleFixture;
    return copy;
  };

  for (const c of SAMPLE_COURSES) {
    const id = c.id.replace('sample-', 'zdh-');
    batch.set(doc(firestore, 'courses', id), {
      ...stripFixture<Course>(c),
      id,
      createdBy: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count += 1;
  }

  for (const p of SAMPLE_PROJECTS) {
    const id = p.id.replace('sample-', 'zdh-');
    batch.set(doc(firestore, 'projects', id), {
      ...stripFixture<ProjectGuide>(p),
      id,
      createdBy: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count += 1;
  }

  for (const k of SAMPLE_KITS) {
    const id = k.id.replace('sample-', 'zdh-');
    batch.set(doc(firestore, 'products', id), {
      ...stripFixture<ProductKit>(k),
      id,
      createdBy: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count += 1;
  }

  for (const e of SAMPLE_EVENTS) {
    const id = e.id.replace('sample-', 'zdh-');
    batch.set(doc(firestore, 'events', id), {
      ...stripFixture<EventListing>(e),
      id,
      createdBy: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count += 1;
  }

  for (const a of SAMPLE_ANNOUNCEMENTS) {
    const id = a.id.replace('sample-', 'zdh-');
    batch.set(doc(firestore, 'announcements', id), {
      ...stripFixture<Announcement>(a),
      id,
      createdBy: actor.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count += 1;
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'starter_catalog_batch');
  }

  await recordAuditLog({
    actorUid: actor.uid,
    actorEmail: actor.email,
    action: 'starter_catalog_seeded',
    targetCollection: 'courses',
    targetId: 'starter-catalog',
    summary: `Published ${count} starter catalog records into live Firestore`,
  });

  return count;
}

/**
 * Subscribe to a signed-in learner's per-course lesson progress documents
 * under /users/{userId}/course_progress (bounded to 50 courses).
 */
export function subscribeUserCourseProgress(
  userId: string,
  onData: (records: Record<string, CourseProgressRecord>) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db || !isValidId(userId)) {
    onData({});
    return () => {};
  }

  const q = query(
    collection(db, 'users', userId, 'course_progress'),
    where('userId', '==', userId),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const mapped: Record<string, CourseProgressRecord> = {};
      for (const docSnap of snapshot.docs) {
        mapped[docSnap.id] = {
          courseId: docSnap.id,
          ...(docSnap.data() as Omit<CourseProgressRecord, 'courseId'>),
        };
      }
      onData(mapped);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, `users/${userId}/course_progress`);
      }
    }
  );
}

/**
 * Persist completed lesson identifiers for a single course under
 * /users/{userId}/course_progress/{courseId}.
 */
export async function saveUserCourseProgress(params: {
  userId: string;
  courseId: string;
  completedLessonIds: string[];
  totalLessons: number;
}): Promise<void> {
  const { db: firestore } = requireFirebase();
  if (!isValidId(params.userId) || !isValidId(params.courseId)) {
    throw new Error('Invalid user or course identifier.');
  }

  const boundedCompleted = Array.from(
    new Set(
      params.completedLessonIds
        .map((id) => id.trim().slice(0, 64))
        .filter((id) => id.length > 0)
    )
  ).slice(0, SCHEMA_LIMITS.lessonsMaxCount);

  const boundedTotal = Math.max(
    0,
    Math.min(SCHEMA_LIMITS.lessonsMaxCount, Math.round(params.totalLessons))
  );

  const path = `users/${params.userId}/course_progress/${params.courseId}`;
  try {
    await setDoc(doc(firestore, 'users', params.userId, 'course_progress', params.courseId), {
      courseId: params.courseId,
      userId: params.userId,
      completedLessonIds: boundedCompleted,
      totalLessons: boundedTotal,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
