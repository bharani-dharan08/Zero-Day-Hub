import { useEffect, useMemo, useState } from 'react';
import {
  assignUserRoleByAdmin,
  fetchAllUsersForAdmin,
} from '../../services/firestoreService';
import type { UserProfile, UserRole } from '../../types/models';
import { ALL_ROLES } from '../../utils/rbac';
import { SurfaceCard } from '../ui/Card';
import { Button } from '../ui/Button';
import { SearchInput } from '../ui/FormField';
import { CopyButton, StatusAlert } from '../ui/FeedbackStates';

interface UsersRolesPanelProps {
  actorUid: string;
  actorEmail?: string;
}

export function UsersRolesPanel({ actorUid, actorEmail }: UsersRolesPanelProps) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  async function loadUsers() {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAllUsersForAdmin();
      setUsers(list);
    } catch {
      setError('Unable to load user directory. Confirm Administrator role and deployed rules.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.phoneNumber || '').toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, searchTerm]);

  async function handleRoleChange(target: UserProfile, newRole: UserRole) {
    if (target.uid === actorUid) {
      setError('Self-role changes are blocked for security.');
      return;
    }
    setError(null);
    setFeedback(null);
    setUpdatingUid(target.uid);
    try {
      await assignUserRoleByAdmin({
        targetUid: target.uid,
        targetName: target.displayName,
        newRole,
        actorUid,
        actorEmail,
      });
      setUsers((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, role: newRole } : u))
      );
      setFeedback(`Assigned "${newRole}" role to ${target.displayName} and logged audit entry.`);
    } catch {
      setError('Role update denied by Firestore security rules.');
    } finally {
      setUpdatingUid(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            User &amp; Role Administration
          </h2>
          <p className="text-xs text-slate-400">
            Assign least-privilege roles to registered users. Every role change is validated by
            Firestore security rules and recorded in the immutable audit log.
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={() => void loadUsers()}>
          Refresh Directory
        </Button>
      </div>

      {error && <StatusAlert tone="error">{error}</StatusAlert>}
      {feedback && <StatusAlert tone="success">{feedback}</StatusAlert>}

      {users.length > 0 && (
        <SearchInput
          id="users-search"
          label="Search user directory"
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Search by name, email, phone, UID, or role..."
          className="max-w-md"
        />
      )}

      <SurfaceCard className="overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-slate-400">Loading registered users...</div>
        ) : users.length === 0 ? (
          <div className="p-8 text-sm text-slate-400">No user profiles found yet.</div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-8 text-sm text-slate-400">No users match &ldquo;{searchTerm}&rdquo;.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#0A0E15] text-xs text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-medium">User</th>
                  <th className="py-3 px-4 font-medium">Contact</th>
                  <th className="py-3 px-4 font-medium">UID</th>
                  <th className="py-3 px-4 font-medium">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-xs sm:text-sm">
                {filteredUsers.map((u) => {
                  const isSelf = u.uid === actorUid;
                  return (
                    <tr key={u.uid} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-4 font-medium text-white">
                        {u.displayName}{' '}
                        {isSelf && <span className="text-xs text-cyan-400">(You)</span>}
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        {u.email || u.phoneNumber || '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-slate-400">{u.uid}</span>
                          <CopyButton value={u.uid} label={`UID for ${u.displayName}`} />
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <label htmlFor={`role-${u.uid}`} className="sr-only">
                          Role for {u.displayName}
                        </label>
                        <select
                          id={`role-${u.uid}`}
                          disabled={isSelf || updatingUid === u.uid}
                          value={u.role}
                          onChange={(e) => void handleRoleChange(u, e.target.value as UserRole)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#080B10] border border-white/[0.14] text-xs text-white disabled:opacity-50 cursor-pointer"
                        >
                          {ALL_ROLES.map((r) => (
                            <option key={r} value={r} className="bg-[#0C1017]">
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
