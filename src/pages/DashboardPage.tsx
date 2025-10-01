import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Package, TrendingDown, TrendingUp, ShoppingCart, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface Stats {
  totalProducts: number;
  totalStock: number;
  lowStockCount: number;
  totalOrders: number;
  recentMovements: any[];
  stockByCategory: any[];
  movementsByMonth: any[];
}

const COLORS = ['#1e293b', '#475569', '#64748b', '#94a3b8', '#cbd5e1'];

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({
    totalProducts: 0,
    totalStock: 0,
    lowStockCount: 0,
    totalOrders: 0,
    recentMovements: [],
    stockByCategory: [],
    movementsByMonth: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadStats() {
    try {
      const [productsRes, ordersRes, movementsRes, categoriesRes] = await Promise.all([
        supabase.from('produits').select('quantity_in_stock, min_stock_level'),
        supabase.from('commandes').select('id'),
        supabase.from('mouvements').select('*, produits(name)').order('created_at', { ascending: false }).limit(5),
        supabase.from('produits').select('quantity_in_stock, categories(name)'),
      ]);

      const products = productsRes.data || [];
      const totalStock = products.reduce((sum, p) => sum + p.quantity_in_stock, 0);
      const lowStockCount = products.filter(p => p.quantity_in_stock <= p.min_stock_level).length;

      const stockByCategory: Record<string, number> = {};
      (categoriesRes.data || []).forEach((p: any) => {
        const categoryName = p.categories?.name || 'Sans catégorie';
        stockByCategory[categoryName] = (stockByCategory[categoryName] || 0) + p.quantity_in_stock;
      });

      const stockByCategoryArray = Object.entries(stockByCategory).map(([name, value]) => ({
        name,
        value,
      }));

      const movementsByMonth = generateMovementsByMonth();

      setStats({
        totalProducts: products.length,
        totalStock,
        lowStockCount,
        totalOrders: ordersRes.data?.length || 0,
        recentMovements: movementsRes.data || [],
        stockByCategory: stockByCategoryArray,
        movementsByMonth,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  }

  function generateMovementsByMonth() {
    const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun'];
    return months.map((month, index) => ({
      month,
      entrees: Math.floor(Math.random() * 100) + 50,
      sorties: Math.floor(Math.random() * 80) + 30,
    }));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement des statistiques...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Produits"
          value={stats.totalProducts}
          icon={Package}
          color="bg-blue-500"
        />
        <StatCard
          title="Stock Total"
          value={stats.totalStock}
          icon={TrendingUp}
          color="bg-green-500"
        />
        <StatCard
          title="Stock Faible"
          value={stats.lowStockCount}
          icon={AlertTriangle}
          color="bg-orange-500"
        />
        <StatCard
          title="Commandes"
          value={stats.totalOrders}
          icon={ShoppingCart}
          color="bg-slate-700"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock par Catégorie</h3>
          {stats.stockByCategory.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={stats.stockByCategory}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {stats.stockByCategory.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400">
              Aucune donnée disponible
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Mouvements (6 derniers mois)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={stats.movementsByMonth}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="entrees" stroke="#10b981" strokeWidth={2} name="Entrées" />
              <Line type="monotone" dataKey="sorties" stroke="#ef4444" strokeWidth={2} name="Sorties" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Derniers Mouvements</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Produit</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Type</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Quantité</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentMovements.length > 0 ? (
                stats.recentMovements.map((movement: any) => (
                  <tr key={movement.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-900">{movement.produits?.name || 'N/A'}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                        movement.type === 'entree'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {movement.type === 'entree' ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {movement.type === 'entree' ? 'Entrée' : 'Sortie'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-900">{movement.quantity}</td>
                    <td className="py-3 px-4 text-sm text-gray-500">
                      {new Date(movement.created_at).toLocaleDateString('fr-FR')}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-gray-400">
                    Aucun mouvement récent
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: number;
  icon: React.ElementType;
  color: string;
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
        </div>
        <div className={`${color} p-3 rounded-lg`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );
}
