import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Eye, CreditCard as Edit2, Trash2, Download } from 'lucide-react';
import { exportOrdersToExcel } from '../utils/exportToExcel';

interface Order {
  id: string;
  client_id: string;
  status: 'en_attente' | 'validee' | 'expediee' | 'livree' | 'annulee';
  total_amount: number;
  notes: string | null;
  created_at: string;
  profiles?: { full_name: string | null; email: string } | null;
}

const STATUS_LABELS = {
  en_attente: 'En attente',
  validee: 'Validée',
  expediee: 'Expédiée',
  livree: 'Livrée',
  annulee: 'Annulée',
};

const STATUS_COLORS = {
  en_attente: 'bg-yellow-100 text-yellow-800',
  validee: 'bg-blue-100 text-blue-800',
  expediee: 'bg-purple-100 text-purple-800',
  livree: 'bg-green-100 text-green-800',
  annulee: 'bg-red-100 text-red-800',
};

export default function CommandesPage() {
  const { user, profile } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [viewingOrder, setViewingOrder] = useState<string | null>(null);

  const isClient = profile?.role === 'client';

  useEffect(() => {
    loadOrders();
  }, [user, profile]);

  async function loadOrders() {
    try {
      let query = supabase.from('commandes').select('*, profiles(full_name, email)');

      if (isClient) {
        query = query.eq('client_id', user?.id);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      if (data) setOrders(data);
    } catch (error) {
      console.error('Error loading orders:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette commande ?')) return;

    try {
      const { error } = await supabase.from('commandes').delete().eq('id', id);
      if (error) throw error;
      setOrders(orders.filter((o) => o.id !== id));
    } catch (error) {
      console.error('Error deleting order:', error);
      alert('Erreur lors de la suppression');
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center h-64">Chargement...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end gap-2">
        <button
          onClick={() => exportOrdersToExcel(orders)}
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
          Nouvelle commande
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                {!isClient && (
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Client</th>
                )}
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Statut</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Montant</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.length > 0 ? (
                orders.map((order) => (
                  <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-900">
                      {new Date(order.created_at).toLocaleDateString('fr-FR')}
                    </td>
                    {!isClient && (
                      <td className="py-3 px-4 text-sm text-gray-900">
                        {order.profiles?.full_name || order.profiles?.email || 'N/A'}
                      </td>
                    )}
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[order.status]}`}>
                        {STATUS_LABELS[order.status]}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm font-medium text-gray-900">
                      {order.total_amount.toFixed(2)} €
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setViewingOrder(order.id)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {profile?.role === 'admin' && (
                          <button
                            onClick={() => handleDelete(order.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={isClient ? 4 : 5} className="py-12 text-center text-gray-400">
                    Aucune commande trouvée
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <OrderModal
          userId={user?.id || ''}
          onClose={() => setShowModal(false)}
          onSave={() => {
            loadOrders();
            setShowModal(false);
          }}
        />
      )}

      {viewingOrder && (
        <OrderDetailsModal orderId={viewingOrder} onClose={() => setViewingOrder(null)} />
      )}
    </div>
  );
}

interface OrderModalProps {
  userId: string;
  onClose: () => void;
  onSave: () => void;
}

function OrderModal({ userId, onClose, onSave }: OrderModalProps) {
  const [products, setProducts] = useState<any[]>([]);
  const [orderLines, setOrderLines] = useState<Array<{ produit_id: string; quantity: number }>>([
    { produit_id: '', quantity: 1 },
  ]);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProducts();
  }, []);

  async function loadProducts() {
    const { data } = await supabase.from('produits').select('id, name, sku, price').order('name');
    if (data) setProducts(data);
  }

  function addLine() {
    setOrderLines([...orderLines, { produit_id: '', quantity: 1 }]);
  }

  function removeLine(index: number) {
    setOrderLines(orderLines.filter((_, i) => i !== index));
  }

  function updateLine(index: number, field: string, value: any) {
    const updated = [...orderLines];
    updated[index] = { ...updated[index], [field]: value };
    setOrderLines(updated);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      const validLines = orderLines.filter((line) => line.produit_id && line.quantity > 0);
      if (validLines.length === 0) {
        alert('Ajoutez au moins une ligne à la commande');
        setLoading(false);
        return;
      }

      const { data: order, error: orderError } = await supabase
        .from('commandes')
        .insert({ client_id: userId, notes })
        .select()
        .single();

      if (orderError) throw orderError;

      const lines = validLines.map((line) => {
        const product = products.find((p) => p.id === line.produit_id);
        return {
          commande_id: order.id,
          produit_id: line.produit_id,
          quantity: line.quantity,
          unit_price: product?.price || 0,
          subtotal: (product?.price || 0) * line.quantity,
        };
      });

      const { error: linesError } = await supabase.from('lignes_commande').insert(lines);
      if (linesError) throw linesError;

      onSave();
    } catch (error: any) {
      console.error('Error saving order:', error);
      alert(error.message || 'Erreur lors de la sauvegarde');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Nouvelle commande</h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-medium text-gray-700">Lignes de commande *</label>
              <button
                type="button"
                onClick={addLine}
                className="text-sm text-slate-900 hover:underline font-medium"
              >
                + Ajouter une ligne
              </button>
            </div>

            {orderLines.map((line, index) => (
              <div key={index} className="flex gap-2 items-start">
                <select
                  value={line.produit_id}
                  onChange={(e) => updateLine(index, 'produit_id', e.target.value)}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
                  required
                >
                  <option value="">Sélectionner un produit</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} ({product.sku}) - {product.price.toFixed(2)} €
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  value={line.quantity}
                  onChange={(e) => updateLine(index, 'quantity', parseInt(e.target.value))}
                  className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
                  placeholder="Qté"
                  required
                />
                {orderLines.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeLine(index)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent outline-none"
              rows={3}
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
              {loading ? 'Création...' : 'Créer la commande'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface OrderDetailsModalProps {
  orderId: string;
  onClose: () => void;
}

function OrderDetailsModal({ orderId, onClose }: OrderDetailsModalProps) {
  const { profile } = useAuth();
  const [order, setOrder] = useState<any>(null);
  const [lines, setLines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrderDetails();
  }, [orderId]);

  async function loadOrderDetails() {
    try {
      const [orderRes, linesRes] = await Promise.all([
        supabase.from('commandes').select('*, profiles(full_name, email)').eq('id', orderId).single(),
        supabase.from('lignes_commande').select('*, produits(name, sku)').eq('commande_id', orderId),
      ]);

      if (orderRes.data) setOrder(orderRes.data);
      if (linesRes.data) setLines(linesRes.data);
    } catch (error) {
      console.error('Error loading order details:', error);
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(newStatus: string) {
    try {
      const { error } = await supabase.from('commandes').update({ status: newStatus }).eq('id', orderId);
      if (error) throw error;
      setOrder({ ...order, status: newStatus });
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Erreur lors de la mise à jour');
    }
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl p-8">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Détails de la commande</h2>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">Client</p>
              <p className="font-medium">{order?.profiles?.full_name || order?.profiles?.email}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Date</p>
              <p className="font-medium">{new Date(order?.created_at).toLocaleDateString('fr-FR')}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Statut</p>
              {profile?.role === 'admin' || profile?.role === 'responsable' ? (
                <select
                  value={order?.status}
                  onChange={(e) => updateStatus(e.target.value)}
                  className="mt-1 px-3 py-1 border border-gray-300 rounded-lg text-sm"
                >
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              ) : (
                <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[order?.status]}`}>
                  {STATUS_LABELS[order?.status]}
                </span>
              )}
            </div>
            <div>
              <p className="text-sm text-gray-600">Montant total</p>
              <p className="font-medium text-lg">{order?.total_amount.toFixed(2)} €</p>
            </div>
          </div>

          {order?.notes && (
            <div>
              <p className="text-sm text-gray-600 mb-1">Notes</p>
              <p className="text-sm">{order.notes}</p>
            </div>
          )}

          <div>
            <h3 className="font-semibold mb-3">Lignes de commande</h3>
            <div className="border border-gray-200 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left py-2 px-3 text-sm font-semibold text-gray-700">Produit</th>
                    <th className="text-right py-2 px-3 text-sm font-semibold text-gray-700">Prix unitaire</th>
                    <th className="text-right py-2 px-3 text-sm font-semibold text-gray-700">Quantité</th>
                    <th className="text-right py-2 px-3 text-sm font-semibold text-gray-700">Sous-total</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => (
                    <tr key={line.id} className="border-t border-gray-100">
                      <td className="py-2 px-3 text-sm">
                        {line.produits?.name} ({line.produits?.sku})
                      </td>
                      <td className="py-2 px-3 text-sm text-right">{line.unit_price.toFixed(2)} €</td>
                      <td className="py-2 px-3 text-sm text-right">{line.quantity}</td>
                      <td className="py-2 px-3 text-sm text-right font-medium">{line.subtotal.toFixed(2)} €</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-200">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
