import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, TrendingUp, TrendingDown, Filter, Download } from 'lucide-react';
import { exportMovementsToExcel } from '../utils/exportToExcel';

interface Movement {
  id: string;
  produit_id: string;
  user_id: string;
  type: 'entree' | 'sortie';
  quantity: number;
  reason: string | null;
  created_at: string;
  produits?: { name: string; sku: string } | null;
  profiles?: { full_name: string | null; email: string } | null;
}

interface Product {
  id: string;
  name: string;
  sku: string;
}

export default function MouvementsPage() {
  const { user } = useAuth();
  const [movements, setMovements] = useState<Movement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'entree' | 'sortie'>('all');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [movementsRes, productsRes] = await Promise.all([
        supabase
          .from('mouvements')
          .select('*, produits(name, sku), profiles(full_name, email)')
          .order('created_at', { ascending: false }),
        supabase.from('produits').select('id, name, sku').order('name'),
      ]);

      if (movementsRes.data) setMovements(movementsRes.data);
      if (productsRes.data) setProducts(productsRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }

  const filteredMovements = movements.filter((m) => {
    if (filterType === 'all') return true;
    return m.type === filterType;
  });

  if (loading) {
    return <div className="flex items-center justify-center h-64">Chargement...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
        <div className="flex gap-2">
          <button
            onClick={() => setFilterType('all')}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              filterType === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            Tous
          </button>
          <button
            onClick={() => setFilterType('entree')}
            className={`px-4 py-2 rounded-lg font-medium transition flex items-center gap-2 ${
              filterType === 'entree'
                ? 'bg-green-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            Entrées
          </button>
          <button
            onClick={() => setFilterType('sortie')}
            className={`px-4 py-2 rounded-lg font-medium transition flex items-center gap-2 ${
              filterType === 'sortie'
                ? 'bg-red-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-100'
            }`}
          >
            <TrendingDown className="w-4 h-4" />
            Sorties
          </button>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => exportMovementsToExcel(movements)}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
          >
            <Download className="w-5 h-5" />
            Exporter Excel
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-lg hover:bg-slate-800 transition"
          >
            <Plus className="w-5 h-5" />
            Nouveau mouvement
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Produit</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Type</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Quantité</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Raison</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Utilisateur</th>
              </tr>
            </thead>
            <tbody>
              {filteredMovements.length > 0 ? (
                filteredMovements.map((movement) => (
                  <tr key={movement.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-900">
                      {new Date(movement.created_at).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-sm font-medium text-gray-900">
                        {movement.produits?.name || 'N/A'}
                      </div>
                      <div className="text-xs text-gray-500">{movement.produits?.sku || ''}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                          movement.type === 'entree'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {movement.type === 'entree' ? (
                          <TrendingUp className="w-3 h-3" />
                        ) : (
                          <TrendingDown className="w-3 h-3" />
                        )}
                        {movement.type === 'entree' ? 'Entrée' : 'Sortie'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-900">
                      {movement.type === 'entree' ? '+' : '-'}
                      {movement.quantity}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {movement.reason || '-'}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {movement.profiles?.full_name || movement.profiles?.email || 'N/A'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-400">
                    Aucun mouvement trouvé
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <MovementModal
          products={products}
          userId={user?.id || ''}
          onClose={() => setShowModal(false)}
          onSave={() => {
            loadData();
            setShowModal(false);
          }}
        />
      )}
    </div>
  );
}

interface MovementModalProps {
  products: Product[];
  userId: string;
  onClose: () => void;
  onSave: () => void;
}

function MovementModal({ products, userId, onClose, onSave }: MovementModalProps) {
  const [formData, setFormData] = useState({
    produit_id: '',
    type: 'entree' as 'entree' | 'sortie',
    quantity: 1,
    reason: '',
  });
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.from('mouvements').insert({
        ...formData,
        user_id: userId,
      });

      if (error) throw error;
      onSave();
    } catch (error: any) {
      console.error('Error saving movement:', error);
      alert(error.message || 'Erreur lors de la sauvegarde');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Nouveau mouvement</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Produit *</label>
            <select
              value={formData.produit_id}
              onChange={(e) => setFormData({ ...formData, produit_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
              required
            >
              <option value="">Sélectionner un produit</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.sku})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  value="entree"
                  checked={formData.type === 'entree'}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as 'entree' })}
                  className="text-slate-900 focus:ring-slate-900"
                />
                <span className="flex items-center gap-1 text-sm font-medium text-green-700">
                  <TrendingUp className="w-4 h-4" />
                  Entrée
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  value="sortie"
                  checked={formData.type === 'sortie'}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as 'sortie' })}
                  className="text-slate-900 focus:ring-slate-900"
                />
                <span className="flex items-center gap-1 text-sm font-medium text-red-700">
                  <TrendingDown className="w-4 h-4" />
                  Sortie
                </span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Quantité *</label>
            <input
              type="number"
              min="1"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Raison</label>
            <textarea
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
              rows={3}
              placeholder="Ex: Réapprovisionnement, Vente client, Retour défectueux..."
            />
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
              {loading ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
