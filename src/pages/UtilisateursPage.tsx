import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { CreditCard as Edit2, Shield, User, UserCog, Users } from 'lucide-react';
import type { UserRole } from '../lib/database.types';

interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
}

const ROLE_LABELS = {
  admin: 'Administrateur',
  magasinier: 'Magasinier',
  responsable: 'Responsable',
  client: 'Client',
};

const ROLE_ICONS = {
  admin: Shield,
  magasinier: UserCog,
  responsable: Users,
  client: User,
};

const ROLE_COLORS = {
  admin: 'bg-red-100 text-red-800',
  magasinier: 'bg-blue-100 text-blue-800',
  responsable: 'bg-purple-100 text-purple-800',
  client: 'bg-gray-100 text-gray-800',
};

export default function UtilisateursPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<Profile | null>(null);

  useEffect(() => {
    loadProfiles();
  }, []);

  async function loadProfiles() {
    try {
      const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setProfiles(data);
    } catch (error) {
      console.error('Error loading profiles:', error);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64">Chargement...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(ROLE_LABELS).map(([role, label]) => {
          const count = profiles.filter((p) => p.role === role).length;
          const Icon = ROLE_ICONS[role as UserRole];
          return (
            <div key={role} className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-lg ${ROLE_COLORS[role as UserRole]}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">{label}</p>
                  <p className="text-2xl font-bold text-gray-900">{count}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Utilisateur</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Email</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Rôle</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date d'inscription</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {profiles.length > 0 ? (
                profiles.map((profile) => {
                  const Icon = ROLE_ICONS[profile.role];
                  return (
                    <tr key={profile.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm font-medium text-gray-900">
                        {profile.full_name || 'N/A'}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">{profile.email}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${ROLE_COLORS[profile.role]}`}>
                          <Icon className="w-3 h-3" />
                          {ROLE_LABELS[profile.role]}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {new Date(profile.created_at).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setEditingUser(profile)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-400">
                    Aucun utilisateur trouvé
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingUser && (
        <EditUserModal
          user={editingUser}
          onClose={() => setEditingUser(null)}
          onSave={() => {
            loadProfiles();
            setEditingUser(null);
          }}
        />
      )}
    </div>
  );
}

interface EditUserModalProps {
  user: Profile;
  onClose: () => void;
  onSave: () => void;
}

function EditUserModal({ user, onClose, onSave }: EditUserModalProps) {
  const [role, setRole] = useState<UserRole>(user.role);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.from('profiles').update({ role }).eq('id', user.id);

      if (error) throw error;
      onSave();
    } catch (error: any) {
      console.error('Error updating user:', error);
      alert(error.message || 'Erreur lors de la mise à jour');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Modifier le rôle</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <p className="text-sm text-gray-600 mb-1">Utilisateur</p>
            <p className="font-medium">{user.full_name || user.email}</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Rôle *</label>
            <div className="space-y-2">
              {Object.entries(ROLE_LABELS).map(([roleValue, label]) => {
                const Icon = ROLE_ICONS[roleValue as UserRole];
                return (
                  <label key={roleValue} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition">
                    <input
                      type="radio"
                      value={roleValue}
                      checked={role === roleValue}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="text-slate-900 focus:ring-slate-900"
                    />
                    <Icon className="w-5 h-5 text-gray-600" />
                    <span className="font-medium text-gray-900">{label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition disabled:opacity-50"
            >
              {loading ? 'Mise à jour...' : 'Mettre à jour'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
