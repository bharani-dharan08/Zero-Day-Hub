import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { ConfirmationResult, RecaptchaVerifier, User } from 'firebase/auth';
import {
  createStaffTask,
  fetchAuditLogs,
  fetchContactInquiries,
  fetchStaffTasks,
  updateContactInquiryStatus,
  updateOwnProfile,
  updateStaffTaskStatus,
} from '../../services/firestoreService';
import {
  createPhoneRecaptcha,
  linkEmailPasswordProvider,
  linkGoogleProvider,
  resendVerificationEmail,
  startPhoneLinking,
} from '../../services/authService';
import type {
  AuditLog,
  ContactInquiry,
  StaffTask,
  TaskPriority,
  TaskStatus,
  UserProfile,
  UserRole,
} from '../../types/models';
import { canCreateTasks } from '../../utils/rbac';
import {
  SCHEMA_LIMITS,
  isValidE164Phone,
  isValidId,
  mapAuthErrorMessage,
  sanitizeStringList,
} from '../../utils/validation';
import { SurfaceCard } from '../ui/Card';
import { Button } from '../ui/Button';
import { SearchInput, SelectField, TextAreaField, TextInput } from '../ui/FormField';
import { SegmentedControl } from '../ui/SegmentedControl';
import { CopyButton, StatusAlert } from '../ui/FeedbackStates';

export function StaffTasksPanel({
  role,
  actorUid,
  actorEmail,
}: {
  role: UserRole;
  actorUid: string;
  actorEmail?: string;
}) {
  const [tasks, setTasks] = useState<StaffTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeUid, setAssigneeUid] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [saving, setSaving] = useState(false);

  async function loadTasks() {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchStaffTasks(role, actorUid);
      setTasks(list);
    } catch {
      setError('Unable to load operational tasks from Firestore.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTasks();
  }, [role, actorUid]);

  async function handleCreateTask(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);

    if (title.trim().length < SCHEMA_LIMITS.taskTitleMin) {
      setError('Task title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < SCHEMA_LIMITS.taskDescriptionMin) {
      setError('Task description must be at least 5 characters.');
      return;
    }
    if (!isValidId(assigneeUid.trim())) {
      setError('Provide a valid Staff user UID to assign this task.');
      return;
    }

    setSaving(true);
    try {
      await createStaffTask({
        title,
        description,
        assigneeUid,
        priority,
        actorUid,
        actorEmail,
      });
      setTitle('');
      setDescription('');
      setAssigneeUid('');
      setFeedback('Operational task created and logged.');
      await loadTasks();
    } catch {
      setError('Could not create task. Verify your permissions and assignee UID.');
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(task: StaffTask, nextStatus: TaskStatus) {
    setError(null);
    setFeedback(null);
    try {
      await updateStaffTaskStatus(task.id, nextStatus);
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t))
      );
      setFeedback(`Updated task "${task.title}" to ${nextStatus.replace('_', ' ')}.`);
    } catch {
      setError(
        'Status update rejected by security rules. Completed tasks are locked for non-admin accounts.'
      );
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-display text-lg font-semibold text-white">Operations Tasks</h2>
        <p className="text-xs text-slate-400">
          Founders and administrators assign operational tasks; staff members can update progress
          on tasks assigned to their UID.
        </p>
      </div>

      {error && <StatusAlert tone="error">{error}</StatusAlert>}
      {feedback && <StatusAlert tone="success">{feedback}</StatusAlert>}

      {canCreateTasks(role) && (
        <SurfaceCard className="p-6">
          <form onSubmit={handleCreateTask} className="space-y-4">
            <h3 className="text-sm font-semibold text-white">Assign New Operational Task</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TextInput
                id="task-title"
                label="Task Title"
                type="text"
                maxLength={SCHEMA_LIMITS.taskTitleMax}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Verify ESP32 kit BOM inventory"
              />
              <TextInput
                id="task-assignee"
                label="Assignee Staff UID"
                type="text"
                mono
                value={assigneeUid}
                onChange={(e) => setAssigneeUid(e.target.value)}
                placeholder="Paste user UID from Users tab"
              />
              <SelectField
                id="task-priority"
                label="Priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
              >
                <option value="low" className="bg-[#0C1017]">
                  Low
                </option>
                <option value="medium" className="bg-[#0C1017]">
                  Medium
                </option>
                <option value="high" className="bg-[#0C1017]">
                  High
                </option>
              </SelectField>
            </div>
            <TextAreaField
              id="task-desc"
              label="Instructions"
              rows={2}
              maxLength={SCHEMA_LIMITS.taskDescriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Button type="submit" size="sm" loading={saving}>
              {saving ? 'Assigning...' : 'Assign Task'}
            </Button>
          </form>
        </SurfaceCard>
      )}

      <SurfaceCard className="divide-y divide-white/[0.06] overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-slate-400">Loading tasks...</div>
        ) : tasks.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No operational tasks assigned yet.
          </div>
        ) : (
          tasks.map((task) => {
            const locked = task.status === 'completed' && role !== 'admin';
            return (
              <div
                key={task.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.015] transition-colors"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="capitalize text-violet-300">{task.priority} priority</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-slate-500">Assignee: {task.assigneeUid}</span>
                    <CopyButton value={task.assigneeUid} label="assignee UID" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">{task.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{task.description}</p>
                </div>
                <div className="shrink-0">
                  <label htmlFor={`task-status-${task.id}`} className="sr-only">
                    Status for {task.title}
                  </label>
                  <select
                    id={`task-status-${task.id}`}
                    disabled={locked}
                    value={task.status}
                    onChange={(e) => void handleStatusChange(task, e.target.value as TaskStatus)}
                    className="px-3 py-1.5 rounded-lg bg-[#080B10] border border-white/[0.14] text-xs text-white disabled:opacity-50 cursor-pointer"
                  >
                    <option value="open" className="bg-[#0C1017]">
                      Open
                    </option>
                    <option value="in_progress" className="bg-[#0C1017]">
                      In Progress
                    </option>
                    <option value="completed" className="bg-[#0C1017]">
                      Completed
                    </option>
                  </select>
                </div>
              </div>
            );
          })
        )}
      </SurfaceCard>
    </div>
  );
}

export function InquiriesPanel() {
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'reviewed' | 'resolved'>('all');

  async function load() {
    setLoading(true);
    setError(null);
    try {
      setInquiries(await fetchContactInquiries());
    } catch {
      setError('Unable to read inquiries. Confirm your authorized role and email verification.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered = useMemo(
    () =>
      statusFilter === 'all'
        ? inquiries
        : inquiries.filter((inq) => inq.status === statusFilter),
    [inquiries, statusFilter]
  );

  async function handleStatus(id: string, status: 'new' | 'reviewed' | 'resolved') {
    try {
      await updateContactInquiryStatus(id, status);
      setInquiries((prev) => prev.map((inq) => (inq.id === id ? { ...inq, status } : inq)));
    } catch {
      setError('Could not update inquiry status.');
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">Contact Inquiries</h2>
          <p className="text-xs text-slate-400">
            Messages submitted from /contact. Strictly restricted to staff, founders, and admins.
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={() => void load()}>
          Refresh
        </Button>
      </div>

      {error && <StatusAlert tone="error">{error}</StatusAlert>}

      {inquiries.length > 0 && (
        <SegmentedControl<'all' | 'new' | 'reviewed' | 'resolved'>
          ariaLabel="Filter inquiries by status"
          layoutGroupId="inquiries-status-filter"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'new', label: 'New' },
            { value: 'reviewed', label: 'Reviewed' },
            { value: 'resolved', label: 'Resolved' },
          ]}
        />
      )}

      <SurfaceCard className="divide-y divide-white/[0.06] overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-slate-400">Loading inquiries...</div>
        ) : inquiries.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">No inquiries submitted yet.</div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No inquiries in &ldquo;{statusFilter}&rdquo; status.
          </div>
        ) : (
          filtered.map((inq) => (
            <div key={inq.id} className="p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <span className="text-white font-medium">{inq.name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{inq.email}</span>
                  <CopyButton value={inq.email} label={`email for ${inq.name}`} />
                  <span aria-hidden="true">·</span>
                  <span className="text-cyan-400">{inq.topic}</span>
                </div>
                <select
                  aria-label={`Status for inquiry from ${inq.name}`}
                  value={inq.status}
                  onChange={(e) =>
                    void handleStatus(inq.id, e.target.value as 'new' | 'reviewed' | 'resolved')
                  }
                  className="px-2.5 py-1.5 rounded-lg bg-[#080B10] border border-white/[0.14] text-xs text-white cursor-pointer"
                >
                  <option value="new" className="bg-[#0C1017]">
                    New
                  </option>
                  <option value="reviewed" className="bg-[#0C1017]">
                    Reviewed
                  </option>
                  <option value="resolved" className="bg-[#0C1017]">
                    Resolved
                  </option>
                </select>
              </div>
              <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                {inq.message}
              </p>
            </div>
          ))
        )}
      </SurfaceCard>
    </div>
  );
}

export function AuditLogsPanel() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        setLogs(await fetchAuditLogs());
      } catch {
        setError('Unable to load audit logs from Firestore.');
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter(
      (log) =>
        log.action.toLowerCase().includes(q) ||
        log.summary.toLowerCase().includes(q) ||
        (log.actorEmail || log.actorUid).toLowerCase().includes(q) ||
        `${log.targetCollection}/${log.targetId}`.toLowerCase().includes(q)
    );
  }, [logs, searchTerm]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-lg font-semibold text-white">Immutable Audit Log</h2>
        <p className="text-xs text-slate-400">
          Append-only record of role updates, CMS publications, deletions, and operational task
          creation. Entries cannot be altered or deleted via client SDKs.
        </p>
      </div>

      {error && <StatusAlert tone="error">{error}</StatusAlert>}

      {logs.length > 0 && (
        <SearchInput
          id="audit-search"
          label="Search audit log"
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Filter by action, actor email, target collection, or summary..."
          className="max-w-md"
        />
      )}

      <SurfaceCard className="overflow-hidden">
        {loading ? (
          <div className="p-6 text-sm text-slate-400">Loading audit events...</div>
        ) : logs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No privileged actions recorded yet.
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No audit events match &ldquo;{searchTerm}&rdquo;.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-white/[0.08] bg-[#0A0E15] text-xs text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-medium">Action</th>
                  <th className="py-3 px-4 font-medium">Summary</th>
                  <th className="py-3 px-4 font-medium">Actor</th>
                  <th className="py-3 px-4 font-medium">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-cyan-400">{log.action}</td>
                    <td className="py-3 px-4 text-slate-200">{log.summary}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-400">
                      {log.actorEmail || log.actorUid}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">
                      {log.targetCollection}/{log.targetId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}

export function ProfileAuthPanel({
  user,
  profile,
}: {
  user: User;
  profile: UserProfile | null;
}) {
  const [displayName, setDisplayName] = useState(profile?.displayName || user.displayName || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [skillsText, setSkillsText] = useState((profile?.skills || []).join(', '));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Account linking state
  const [linkEmail, setLinkEmail] = useState(user.email || '');
  const [linkPassword, setLinkPassword] = useState('');
  const [linkPhone, setLinkPhone] = useState('');
  const [phoneOtp, setPhoneOtp] = useState('');
  const [phoneConfirm, setPhoneConfirm] = useState<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    setDisplayName(profile?.displayName || user.displayName || '');
    setBio(profile?.bio || '');
    setSkillsText((profile?.skills || []).join(', '));
  }, [profile, user]);

  useEffect(() => {
    return () => {
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
    };
  }, []);

  const linkedProviders = user.providerData.map((p) => p.providerId);
  const hasGoogle = linkedProviders.includes('google.com');
  const hasPassword = linkedProviders.includes('password');
  const hasPhone = linkedProviders.includes('phone');

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (displayName.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await updateOwnProfile(user.uid, {
        displayName,
        bio,
        skills: sanitizeStringList(skillsText, SCHEMA_LIMITS.skillsMaxCount, 40),
      });
      setMessage('Profile updated in Firestore.');
    } catch {
      setError(
        'Could not update profile. Ensure your email address is verified if you registered with email and password.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleLinkGoogle() {
    setError(null);
    setMessage(null);
    try {
      await linkGoogleProvider();
      setMessage('Google sign-in linked to your account.');
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    }
  }

  async function handleLinkPassword(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await linkEmailPasswordProvider(linkEmail, linkPassword);
      setLinkPassword('');
      setMessage('Email & password sign-in linked to your account.');
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    }
  }

  async function handleStartPhoneLink(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!isValidE164Phone(linkPhone)) {
      setError('Enter phone number in E.164 format (e.g., +919876543210).');
      return;
    }
    try {
      recaptchaRef.current?.clear();
      const verifier = createPhoneRecaptcha('link-phone-recaptcha');
      recaptchaRef.current = verifier;
      const result = await startPhoneLinking(linkPhone, verifier);
      setPhoneConfirm(result);
      setMessage('SMS verification code sent. Enter the 6-digit code to finish linking.');
    } catch (err) {
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
      setError(mapAuthErrorMessage(err));
    }
  }

  async function handleConfirmPhoneLink(e: FormEvent) {
    e.preventDefault();
    if (!phoneConfirm) return;
    setError(null);
    try {
      await phoneConfirm.confirm(phoneOtp.trim());
      setPhoneConfirm(null);
      setPhoneOtp('');
      setMessage('Phone number linked to your account.');
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div className="lg:col-span-7 space-y-5">
        <SurfaceCard className="p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Personal Profile</h2>
            <p className="text-xs text-slate-400">
              Update your permitted learner profile details. Account role is read-only and governed
              by backend security rules.
            </p>
          </div>

          {error && <StatusAlert tone="error">{error}</StatusAlert>}
          {message && <StatusAlert tone="success">{message}</StatusAlert>}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <TextInput
              id="prof-name"
              label="Display Name"
              type="text"
              maxLength={SCHEMA_LIMITS.displayNameMax}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />

            <TextAreaField
              id="prof-bio"
              label="Bio / Learning Focus"
              rows={3}
              maxLength={SCHEMA_LIMITS.bioMax}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell instructors what hardware or software tracks you are focusing on..."
            />

            <TextInput
              id="prof-skills"
              label="Technical Skills (comma-separated, max 10)"
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="Linux, C++, ESP32, Wireshark"
            />

            <Button type="submit" size="sm" loading={saving}>
              {saving ? 'Saving Profile...' : 'Save Profile'}
            </Button>
          </form>
        </SurfaceCard>
      </div>

      <div className="lg:col-span-5 space-y-5">
        <SurfaceCard className="p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">
            Linked Sign-In Methods
          </h2>
          <p className="text-xs text-slate-400">
            Securely attach Google, Email/Password, or Phone OTP to this account without silent
            cross-account merging.
          </p>

          <dl className="divide-y divide-white/[0.06] text-xs">
            <div className="py-2.5 flex items-center justify-between">
              <dt className="text-slate-300">Google</dt>
              <dd className={hasGoogle ? 'text-cyan-400 font-mono' : 'text-slate-500'}>
                {hasGoogle ? 'Linked' : 'Not linked'}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <dt className="text-slate-300">Email &amp; Password</dt>
              <dd className={hasPassword ? 'text-cyan-400 font-mono' : 'text-slate-500'}>
                {hasPassword ? 'Linked' : 'Not linked'}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <dt className="text-slate-300">Phone OTP</dt>
              <dd className={hasPhone ? 'text-cyan-400 font-mono' : 'text-slate-500'}>
                {hasPhone ? user.phoneNumber || 'Linked' : 'Not linked'}
              </dd>
            </div>
          </dl>

          {user.email && !user.emailVerified && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              fullWidth
              onClick={async () => {
                try {
                  await resendVerificationEmail();
                  setMessage(
                    'Verification email sent. Check your inbox and reload after verifying.'
                  );
                } catch (err) {
                  setError(mapAuthErrorMessage(err));
                }
              }}
            >
              Resend Verification Email
            </Button>
          )}

          {!hasGoogle && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              fullWidth
              onClick={() => void handleLinkGoogle()}
            >
              Link Google Account
            </Button>
          )}

          {!hasPassword && (
            <form
              onSubmit={handleLinkPassword}
              className="space-y-3 pt-3 border-t border-white/[0.06]"
            >
              <p className="text-xs font-medium text-slate-300">Link Email &amp; Password</p>
              <TextInput
                id="link-email"
                label="Email to link"
                type="email"
                value={linkEmail}
                onChange={(e) => setLinkEmail(e.target.value)}
                placeholder="Email address"
              />
              <TextInput
                id="link-password"
                label="New password (8+ chars)"
                type="password"
                value={linkPassword}
                onChange={(e) => setLinkPassword(e.target.value)}
                placeholder="Create password (8+ chars)"
              />
              <Button type="submit" variant="secondary" size="sm" fullWidth>
                Link Email &amp; Password
              </Button>
            </form>
          )}

          {!hasPhone && (
            <div className="space-y-3 pt-3 border-t border-white/[0.06]">
              <p className="text-xs font-medium text-slate-300">Link Phone Number (OTP)</p>
              {!phoneConfirm ? (
                <form onSubmit={handleStartPhoneLink} className="space-y-3">
                  <TextInput
                    id="link-phone"
                    label="Mobile Number (E.164)"
                    type="tel"
                    mono
                    value={linkPhone}
                    onChange={(e) => setLinkPhone(e.target.value)}
                    placeholder="+919876543210"
                  />
                  <Button type="submit" variant="secondary" size="sm" fullWidth>
                    Send Linking OTP
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleConfirmPhoneLink} className="space-y-3">
                  <TextInput
                    id="link-phone-otp"
                    label="6-Digit SMS Code"
                    type="text"
                    mono
                    maxLength={6}
                    value={phoneOtp}
                    onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                  />
                  <Button type="submit" size="sm" fullWidth>
                    Verify &amp; Link Phone
                  </Button>
                </form>
              )}
              <div id="link-phone-recaptcha" />
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
