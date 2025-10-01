import * as XLSX from 'xlsx';

export function exportToExcel(data: any[], filename: string, sheetName: string = 'Data') {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

  const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.xlsx`;
  link.click();
  window.URL.revokeObjectURL(url);
}

export function exportProductsToExcel(products: any[]) {
  const data = products.map(p => ({
    'SKU': p.sku,
    'Nom': p.name,
    'Description': p.description || '',
    'Catégorie': p.categories?.name || '',
    'Fournisseur': p.fournisseurs?.name || '',
    'Prix': p.price,
    'Stock': p.quantity_in_stock,
    'Stock Min': p.min_stock_level,
  }));

  exportToExcel(data, `produits_${new Date().toISOString().split('T')[0]}`, 'Produits');
}

export function exportMovementsToExcel(movements: any[]) {
  const data = movements.map(m => ({
    'Date': new Date(m.created_at).toLocaleDateString('fr-FR'),
    'Produit': m.produits?.name || '',
    'SKU': m.produits?.sku || '',
    'Type': m.type === 'entree' ? 'Entrée' : 'Sortie',
    'Quantité': m.quantity,
    'Raison': m.reason || '',
    'Utilisateur': m.profiles?.full_name || m.profiles?.email || '',
  }));

  exportToExcel(data, `mouvements_${new Date().toISOString().split('T')[0]}`, 'Mouvements');
}

export function exportOrdersToExcel(orders: any[]) {
  const data = orders.map(o => ({
    'Date': new Date(o.created_at).toLocaleDateString('fr-FR'),
    'Client': o.profiles?.full_name || o.profiles?.email || '',
    'Statut': o.status,
    'Montant Total': o.total_amount,
    'Notes': o.notes || '',
  }));

  exportToExcel(data, `commandes_${new Date().toISOString().split('T')[0]}`, 'Commandes');
}
