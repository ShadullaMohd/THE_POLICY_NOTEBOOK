'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { UserPlus, Shield } from 'lucide-react';
import { RoleBadge } from '@/components/admin/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { apiGet, apiPost, apiPut, peekApiCache, ApiError } from '@/lib/api';
import { PasswordInput } from '@/components/ui/PasswordInput';
import type { Author, UserRole } from '@/types';

export default function AdminAuthorsPage() {
  const { user, features } = useAuth();
  const [authors, setAuthors] = useState<Author[]>(
    () => peekApiCache<Author[]>('/api/authors?includeAll=true') || []
  );
  const [loading, setLoading] = useState(
    () => !peekApiCache<Author[]>('/api/authors?includeAll=true')
  );

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('AUTHOR');
  const [designation, setDesignation] = useState('');
  const [shortBio, setShortBio] = useState('');
  const [creating, setCreating] = useState(false);

  const loadAuthors = () => {
    if (!peekApiCache<Author[]>('/api/authors?includeAll=true')) setLoading(true);
    apiGet<Author[]>('/api/authors?includeAll=true')
      .then(setAuthors)
      .catch((err) => toast.error(err instanceof ApiError ? err.message : 'Failed to load team.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAuthors();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await apiPost('/api/authors', {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        designation: designation.trim() || null,
        shortBio: shortBio.trim() || null,
      });
      toast.success('Team member created.');
      setName('');
      setEmail('');
      setPassword('');
      setDesignation('');
      setShortBio('');
      loadAuthors();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create member.');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (author: Author) => {
    try {
      await apiPut(`/api/authors/${author.id}`, { isActive: !author.isActive });
      toast.success(`Updated ${author.name}.`);
      loadAuthors();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update status.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
        <div className="border-b border-charcoal-200 pb-4">
          <h1 className="font-serif text-3xl font-bold text-charcoal-700">Team &amp; Authors</h1>
          <p className="text-xs text-charcoal-400 mt-1">
            Manage newsroom accounts, editorial roles, and contributor profiles.
          </p>
        </div>

        {!features.multiRoleWorkflow ? (
          <div className="bg-amber-50 border border-amber-200 p-6 flex items-start gap-3">
            <Shield className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-900">
              <p className="font-semibold mb-1">Solo Publisher Mode is active (`MULTI_ROLE_WORKFLOW=false`)</p>
              <p className="text-xs">
                Adding additional newsroom staff accounts (`EDITOR`, `AUTHOR`, `CONTRIBUTOR`) is
                disabled while running in 2-role solo mode. Change `MULTI_ROLE_WORKFLOW=true` in
                your environment variables to unlock multi-role newsroom management.
              </p>
            </div>
          </div>
        ) : (
          user?.role === 'ADMIN' && (
            <form
              onSubmit={handleCreate}
              className="bg-white border border-charcoal-200 p-6 space-y-4"
            >
              <div className="flex items-center gap-2 text-sm font-serif font-bold text-charcoal-700">
                <UserPlus className="w-4 h-4 text-navy-500" />
                <span>Invite / Create Staff Writer or Editor</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name *"
                  className="px-3 py-2 border border-charcoal-200 text-sm"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address *"
                  className="px-3 py-2 border border-charcoal-200 text-sm"
                />
                <PasswordInput
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Initial Password (min 8) *"
                  className="w-full px-3 py-2 border border-charcoal-200 text-base sm:text-sm"
                />
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="px-3 py-2 border border-charcoal-200 text-sm bg-white"
                >
                  <option value="EDITOR">EDITOR</option>
                  <option value="AUTHOR">AUTHOR</option>
                  <option value="CONTRIBUTOR">CONTRIBUTOR</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="Designation (e.g. Policy Fellow)"
                  className="px-3 py-2 border border-charcoal-200 text-sm"
                />
                <input
                  type="text"
                  value={shortBio}
                  onChange={(e) => setShortBio(e.target.value)}
                  placeholder="Short bio line"
                  className="px-3 py-2 border border-charcoal-200 text-sm"
                />
              </div>

              <button type="submit" disabled={creating} className="btn-primary text-xs">
                {creating ? 'Creating...' : 'Create Staff Account'}
              </button>
            </form>
          )
        )}

        <div className="bg-white border border-charcoal-200 overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-sm text-charcoal-400">Loading team...</div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream-50 border-b border-charcoal-200 text-[11px] font-bold uppercase tracking-wider text-charcoal-400">
                  <th className="py-3 px-4">Author</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Articles</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal-100 text-sm">
                {authors.map((a) => (
                  <tr key={a.id}>
                    <td className="py-3 px-4">
                      <div className="font-serif font-bold text-charcoal-700">{a.name}</div>
                      {a.designation && (
                        <div className="text-xs text-charcoal-400">{a.designation}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-charcoal-500">{a.user?.email || '—'}</td>
                    <td className="py-3 px-4">
                      {a.user?.role && <RoleBadge role={a.user.role} />}
                    </td>
                    <td className="py-3 px-4 text-xs text-charcoal-500">
                      {a._count?.articles ?? 0}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <span
                        className={`px-2 py-0.5 border text-[10px] font-bold uppercase ${
                          a.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-zinc-100 text-zinc-500 border-zinc-200'
                        }`}
                      >
                        {a.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {features.multiRoleWorkflow && user?.role === 'ADMIN' && (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(a)}
                          className="text-xs font-medium text-navy-500 hover:underline"
                        >
                          {a.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
  );
}
