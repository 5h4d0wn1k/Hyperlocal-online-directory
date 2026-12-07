import React, { useState } from 'react';
import { Plus, UserPlus } from 'lucide-react';
import type { ManagedUser, PlanTier, UserRole } from '../types/directory';
import { ROLE_LABELS, ROLE_RANK } from '../utils/domain';

interface AdminTeamUsersPanelProps {
  users: ManagedUser[];
  effectiveRole: UserRole;
  onAddUser: (user: ManagedUser) => void;
  onUpdateUser: (id: string, patch: Partial<ManagedUser>) => void;
}

export function AdminTeamUsersPanel({
  users,
  effectiveRole,
  onAddUser,
  onUpdateUser,
}: AdminTeamUsersPanelProps) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('sub_admin');
  const [planTier, setPlanTier] = useState<PlanTier>('Royal');
  const [credits, setCredits] = useState('250');

  const canAssignHighRoles = ROLE_RANK[effectiveRole] >= ROLE_RANK.owner;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (displayName.trim().length < 2 || !email.includes('@')) return;
    onAddUser({
      id: `usr_${Date.now()}`,
      displayName: displayName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim() || '+91 98000 00000',
      role,
      planTier,
      whatsappBalance: Math.max(0, Number(credits) || 0),
      kycStatus: role === 'customer' ? 'pending' : 'verified',
      active: true,
      createdAt: new Date().toISOString(),
    });
    setDisplayName('');
    setEmail('');
    setPhone('');
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-blue-700" />
            Add Team Member or Customer Account
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Provision Super Owner, Owner, Admin, Sub Admin, or Customer Login credentials with plan tier and WhatsApp credits.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <input
            type="text"
            required
            aria-label="New user full name"
            placeholder="Full Name *"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            type="email"
            required
            aria-label="New user email"
            placeholder="Email Address *"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <input
            type="tel"
            aria-label="New user phone"
            placeholder="Mobile / WhatsApp"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
          <select
            aria-label="New user role"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            {canAssignHighRoles && <option value="owner">Owner</option>}
            <option value="admin">Admin</option>
            <option value="sub_admin">Sub Admin</option>
            <option value="customer">Customer Login</option>
          </select>
          <select
            aria-label="New user plan tier"
            value={planTier}
            onChange={(e) => setPlanTier(e.target.value as PlanTier)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="Standard">Standard</option>
            <option value="Royal">Royal</option>
            <option value="Premium">Premium</option>
            <option value="Super Premium">Super Premium</option>
          </select>
          <input
            type="number"
            min={0}
            aria-label="Starting WhatsApp credits"
            placeholder="WhatsApp Credits"
            value={credits}
            onChange={(e) => setCredits(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
          />
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800"
        >
          <Plus className="w-3.5 h-3.5" />
          Add User Account
        </button>
      </form>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            5-Role Access Directory ({users.length} accounts)
          </h3>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-5 py-3 font-semibold">User</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Plan</th>
                <th className="px-4 py-3 font-semibold">WA Credits</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">{u.displayName}</p>
                    <p className="text-slate-500 font-mono">{u.email}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    {u.role === 'super_owner' ? (
                      <span className="font-semibold text-blue-700">{ROLE_LABELS[u.role]}</span>
                    ) : (
                      <select
                        aria-label={`Change role for ${u.displayName}`}
                        value={u.role}
                        onChange={(e) => onUpdateUser(u.id, { role: e.target.value as UserRole })}
                        className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                      >
                        {canAssignHighRoles && <option value="owner">Owner</option>}
                        <option value="admin">Admin</option>
                        <option value="sub_admin">Sub Admin</option>
                        <option value="customer">Customer</option>
                      </select>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-medium text-slate-800">{u.planTier}</td>
                  <td className="px-4 py-3.5 font-mono tabular-nums text-slate-800">
                    {u.whatsappBalance.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={u.active ? 'text-emerald-700 font-semibold' : 'text-red-700 font-semibold'}>
                      {u.active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateUser(u.id, { whatsappBalance: u.whatsappBalance + 500 })
                      }
                      className="text-blue-700 font-semibold hover:underline"
                    >
                      +500 WA
                    </button>
                    {u.role !== 'super_owner' && (
                      <button
                        type="button"
                        onClick={() => onUpdateUser(u.id, { active: !u.active })}
                        className="text-slate-700 font-medium hover:underline"
                      >
                        {u.active ? 'Suspend' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Stack */}
        <div className="md:hidden divide-y divide-slate-200">
          {users.map((u) => (
            <div key={u.id} className="p-4 space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">{u.displayName}</p>
                  <p className="font-mono text-slate-500 truncate">{u.email}</p>
                </div>
                <span className={u.active ? 'text-emerald-700 font-semibold shrink-0' : 'text-red-700 font-semibold shrink-0'}>
                  {u.active ? 'Active' : 'Suspended'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
                <span>Role: <strong className="text-slate-900">{ROLE_LABELS[u.role]}</strong></span>
                <span>·</span>
                <span>Plan: <strong className="text-slate-900">{u.planTier}</strong></span>
                <span>·</span>
                <span className="font-mono tabular-nums">{u.whatsappBalance} WA</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onUpdateUser(u.id, { whatsappBalance: u.whatsappBalance + 500 })}
                  className="px-2.5 py-1.5 font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md"
                >
                  +500 WA Credits
                </button>
                {u.role !== 'super_owner' && (
                  <button
                    type="button"
                    onClick={() => onUpdateUser(u.id, { active: !u.active })}
                    className="px-2.5 py-1.5 font-medium text-slate-700 border border-slate-300 rounded-md"
                  >
                    {u.active ? 'Suspend' : 'Activate'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
