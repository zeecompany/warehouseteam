import { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';

interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  currentStock: number;
  minStock: number;
  unitPrice: number;
  supplier: string;
  location: string;
  lastUpdated: string;
}

const CATEGORIES = ['Electronics', 'Office Supplies', 'Furniture', 'IT Accessories', 'Cleaning', 'Packaging'];
const SUPPLIERS = ['AURCO Distribution', 'TechSource Ltd', 'OfficePro', 'Global Supplies Co', 'Vision Traders'];

const INITIAL_ITEMS: InventoryItem[] = [
  { id: '1', name: 'Wireless Mouse MX Master 3', sku: 'ELC-MSE-001', category: 'Electronics', currentStock: 24, minStock: 15, unitPrice: 89.99, supplier: 'TechSource Ltd', location: 'A-01-04', lastUpdated: new Date().toISOString() },
  { id: '2', name: 'Mechanical Keyboard K95', sku: 'ELC-KBD-014', category: 'Electronics', currentStock: 8, minStock: 12, unitPrice: 159.50, supplier: 'TechSource Ltd', location: 'A-01-05', lastUpdated: new Date().toISOString() },
  { id: '3', name: 'A4 Copy Paper (500 sheets)', sku: 'OFF-PAP-203', category: 'Office Supplies', currentStock: 142, minStock: 50, unitPrice: 4.25, supplier: 'OfficePro', location: 'B-03-12', lastUpdated: new Date().toISOString() },
  { id: '4', name: 'Ergonomic Office Chair', sku: 'FUR-CHR-087', category: 'Furniture', currentStock: 5, minStock: 8, unitPrice: 349.00, supplier: 'AURCO Distribution', location: 'C-02-01', lastUpdated: new Date().toISOString() },
  { id: '5', name: 'USB-C Hub 7-in-1', sku: 'IT-ACC-056', category: 'IT Accessories', currentStock: 33, minStock: 20, unitPrice: 42.99, supplier: 'TechSource Ltd', location: 'A-02-11', lastUpdated: new Date().toISOString() },
  { id: '6', name: 'Disinfectant Spray 750ml', sku: 'CLN-SPR-041', category: 'Cleaning', currentStock: 19, minStock: 25, unitPrice: 6.80, supplier: 'Global Supplies Co', location: 'D-01-07', lastUpdated: new Date().toISOString() },
  { id: '7', name: 'Bubble Wrap Roll 100m', sku: 'PKG-BBL-112', category: 'Packaging', currentStock: 7, minStock: 10, unitPrice: 18.50, supplier: 'Vision Traders', location: 'D-04-03', lastUpdated: new Date().toISOString() },
  { id: '8', name: '27" 4K Monitor', sku: 'ELC-MON-089', category: 'Electronics', currentStock: 12, minStock: 6, unitPrice: 429.99, supplier: 'TechSource Ltd', location: 'A-01-02', lastUpdated: new Date().toISOString() },
  { id: '9', name: 'Stapler Heavy Duty', sku: 'OFF-STA-034', category: 'Office Supplies', currentStock: 28, minStock: 15, unitPrice: 14.99, supplier: 'OfficePro', location: 'B-01-09', lastUpdated: new Date().toISOString() },
  { id: '10', name: 'Laptop Stand Aluminium', sku: 'IT-ACC-072', category: 'IT Accessories', currentStock: 3, minStock: 10, unitPrice: 55.00, supplier: 'AURCO Distribution', location: 'A-03-08', lastUpdated: new Date().toISOString() },
];

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [items, setItems] = useState<InventoryItem[]>(() => {
    const saved = localStorage.getItem('aurcovision_inventory');
    return saved ? JSON.parse(saved) : INITIAL_ITEMS;
  });
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const auth = sessionStorage.getItem('aurco_auth');
    if (auth === 'granted') setAuthenticated(true);
  }, []);

  useEffect(() => {
    localStorage.setItem('aurcovision_inventory', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === 'aurco.vision') {
      setAuthenticated(true);
      sessionStorage.setItem('aurco_auth', 'granted');
      setAuthError('');
      setToast('Access granted • Welcome to AURCO Vision Inventory');
    } else {
      setAuthError('Incorrect password. Access denied.');
      setPasswordInput('');
    }
  };

  const lowStockItems = useMemo(() => items.filter(i => i.currentStock <= i.minStock), [items]);
  
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSearch = !search || 
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.sku.toLowerCase().includes(search.toLowerCase()) ||
        item.supplier.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = categoryFilter === 'All' || item.category === categoryFilter;
      const matchesLowStock = !showLowStockOnly || item.currentStock <= item.minStock;
      return matchesSearch && matchesCategory && matchesLowStock;
    });
  }, [items, search, categoryFilter, showLowStockOnly]);

  const stats = useMemo(() => {
    const totalValue = items.reduce((sum, i) => sum + (i.currentStock * i.unitPrice), 0);
    const totalUnits = items.reduce((sum, i) => sum + i.currentStock, 0);
    const categoriesCount = new Set(items.map(i => i.category)).size;
    return {
      totalItems: items.length,
      lowStockCount: lowStockItems.length,
      totalValue,
      totalUnits,
      categoriesCount
    };
  }, [items, lowStockItems]);

  const handleAddItem = (item: Omit<InventoryItem, 'id' | 'lastUpdated'>) => {
    const newItem: InventoryItem = {
      ...item,
      id: Math.random().toString(36).slice(2, 9),
      lastUpdated: new Date().toISOString()
    };
    setItems(prev => [newItem, ...prev]);
    setShowAddModal(false);
    setToast(`Added ${item.name} to inventory`);
  };

  const handleUpdateItem = (updated: InventoryItem) => {
    setItems(prev => prev.map(i => i.id === updated.id ? { ...updated, lastUpdated: new Date().toISOString() } : i));
    setEditingItem(null);
    setToast(`Updated ${updated.name}`);
  };

  const handleDeleteItem = (id: string) => {
    const item = items.find(i => i.id === id);
    if (confirm(`Delete ${item?.name}? This cannot be undone.`)) {
      setItems(prev => prev.filter(i => i.id !== id));
      setToast('Item removed from inventory');
    }
  };

  const adjustStock = (id: string, delta: number) => {
    setItems(prev => prev.map(i => 
      i.id === id 
        ? { ...i, currentStock: Math.max(0, i.currentStock + delta), lastUpdated: new Date().toISOString() }
        : i
    ));
  };

  const exportToExcel = (data: InventoryItem[], filename: string) => {
    const exportData = data.map(i => ({
      SKU: i.sku,
      'Item Name': i.name,
      Category: i.category,
      'Current Stock': i.currentStock,
      'Min Stock': i.minStock,
      'Unit Price': i.unitPrice,
      'Stock Value': (i.currentStock * i.unitPrice).toFixed(2),
      Supplier: i.supplier,
      Location: i.location,
      Status: i.currentStock <= i.minStock ? 'LOW STOCK' : i.currentStock <= i.minStock * 1.5 ? 'REORDER SOON' : 'OK',
      'Last Updated': new Date(i.lastUpdated).toLocaleString()
    }));
    
    const ws = XLSX.utils.json_to_sheet(exportData);
    const colWidths = [
      { wch: 12 }, { wch: 28 }, { wch: 16 }, { wch: 12 }, 
      { wch: 10 }, { wch: 11 }, { wch: 12 }, { wch: 20 }, 
      { wch: 12 }, { wch: 14 }, { wch: 19 }
    ];
    ws['!cols'] = colWidths;
    
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Inventory');
    XLSX.writeFile(wb, `${filename}_${new Date().toISOString().split('T')[0]}.xlsx`);
    setToast(`Exported ${data.length} items to Excel`);
  };

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#0a0a0b] text-white flex items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-violet-600/20 rounded-full blur-3xl" />
          <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/15 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-96 h-96 bg-fuchsia-600/15 rounded-full blur-3xl" />
        </div>
        
        <div className="relative w-full max-w-md">
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 shadow-2xl shadow-violet-900/50 mb-6">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.75">
                <path d="M3 7V5c0-1.1.9-2 2-2h2M17 3h2c1.1 0 2 .9 2 2v2M21 17v2c0 1.1-.9 2-2 2h-2M7 21H5c-1.1 0-2-.9-2-2v-2" />
                <rect x="7" y="7" width="10" height="10" rx="2" />
                <path d="M12 7v10M7 12h10" />
              </svg>
            </div>
            <h1 className="text-3xl font-semibold tracking-tight">AURCO Vision</h1>
            <p className="text-zinc-400 mt-2 text-sm">Inventory Stock Management • Advanced Dashboard</p>
            <p className="text-zinc-500 mt-1 text-xs">Created by Zain Shami</p>
          </div>

          <div className="bg-zinc-900/70 backdrop-blur-2xl border border-zinc-800 rounded-3xl p-8 shadow-2xl">
            <div className="mb-6">
              <h2 className="text-xl font-medium mb-1">Secure Access Required</h2>
              <p className="text-zinc-400 text-sm">Enter the access password to continue to the inventory dashboard.</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-zinc-300 uppercase tracking-wide mb-2 block">Access Password</label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 transition-all font-mono text-sm"
                  autoFocus
                />
                {authError && (
                  <p className="mt-2 text-xs text-red-400 flex items-center gap-1.5">
                    <span className="inline-block w-1 h-1 rounded-full bg-red-400" />
                    {authError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-white text-black rounded-xl font-medium hover:bg-zinc-100 transition-all flex items-center justify-center gap-2 group"
              >
                Access Dashboard
                <span className="group-hover:translate-x-0.5 transition-transform">→</span>
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-zinc-800">
              <div className="flex items-start gap-3 text-xs text-zinc-500">
                <div className="mt-0.5 w-4 h-4 rounded-lg bg-violet-500/15 border border-violet-500/20 flex items-center justify-center flex-shrink-0">
                  <div className="w-1.5 h-1.5 rounded-full bg-violet-400" />
                </div>
                <p className="leading-relaxed">
                  Advanced inventory control with real-time stock levels, minimum threshold alerts, and Excel export. 
                  Password protected for authorized personnel only.
                </p>
              </div>
            </div>
          </div>

          <p className="text-center text-xs text-zinc-600 mt-6">
            © 2026 AURCO Vision • Inventory Management System
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fcfcfa] text-zinc-900">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-2xl border-b border-zinc-200/80">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-600/20">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.75">
                  <path d="M3 7V5c0-1.1.9-2 2-2h2M17 3h2c1.1 0 2 .9 2 2v2M21 17v2c0 1.1-.9 2-2 2h-2M7 21H5c-1.1 0-2-.9-2-2v-2" />
                  <rect x="7" y="7" width="10" height="10" rx="2" />
                  <path d="M12 7v10M7 12h10" />
                </svg>
              </div>
              <div>
                <h1 className="text-[15px] font-semibold leading-none tracking-tight">AURCO Vision Inventory</h1>
                <p className="text-[10px] text-zinc-500 mt-0.5 font-medium">STOCK MANAGEMENT • ADVANCED</p>
              </div>
            </div>
            
            <div className="hidden lg:flex items-center gap-2 ml-8 pl-8 border-l border-zinc-200">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-medium text-amber-700">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                {lowStockItems.length} low stock alerts
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-medium text-zinc-700">
                {items.length} active SKUs
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => exportToExcel(filteredItems, 'aurco_inventory_full')}
              className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800 transition-all"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
              </svg>
              Export Excel
            </button>
            <div className="w-px h-8 bg-zinc-200 hidden sm:block" />
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium leading-none">Zain Shami</p>
              <p className="text-[10px] text-zinc-500 mt-1">Administrator • Authorized</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-zinc-900 text-white flex items-center justify-center text-xs font-semibold">
              ZS
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-8">
          <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm">
            <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wide mb-1">Total SKUs</p>
            <p className="text-2xl font-semibold tracking-tight">{stats.totalItems}</p>
            <p className="text-xs text-zinc-500 mt-1">{stats.categoriesCount} categories</p>
          </div>
          <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm">
            <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wide mb-1">Units in Stock</p>
            <p className="text-2xl font-semibold tracking-tight">{stats.totalUnits.toLocaleString()}</p>
            <p className="text-xs text-zinc-500 mt-1">Across all locations</p>
          </div>
          <div className="bg-amber-50 rounded-2xl border border-amber-200 p-4 shadow-sm">
            <p className="text-[10px] font-semibold text-amber-700 uppercase tracking-wide mb-1">Low Stock Alerts</p>
            <p className="text-2xl font-semibold tracking-tight text-amber-700">{stats.lowStockCount}</p>
            <p className="text-xs text-amber-600 mt-1">Require attention</p>
          </div>
          <div className="bg-white rounded-2xl border border-zinc-200 p-4 shadow-sm">
            <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wide mb-1">Stock Value</p>
            <p className="text-2xl font-semibold tracking-tight">${stats.totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
            <p className="text-xs text-zinc-500 mt-1">Current inventory</p>
          </div>
          <div className="bg-violet-50 rounded-2xl border border-violet-200 p-4 shadow-sm lg:block hidden">
            <p className="text-[10px] font-semibold text-violet-700 uppercase tracking-wide mb-1">System Status</p>
            <p className="text-sm font-semibold text-violet-700 mt-2">● Operational</p>
            <p className="text-xs text-violet-600 mt-1">Real-time sync</p>
          </div>
        </div>

        {/* Low Stock Alert Banner */}
        {lowStockItems.length > 0 && (
          <div className="mb-8 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center flex-shrink-0">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-amber-700">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold text-amber-900">Minimum Stock Level Reached • {lowStockItems.length} Items</h3>
                    <p className="text-xs text-amber-700 mt-1">
                      These items are at or below their minimum threshold. Review and reorder to avoid stockouts.
                    </p>
                  </div>
                  <button
                    onClick={() => exportToExcel(lowStockItems, 'aurco_low_stock_alert')}
                    className="px-3 py-1.5 bg-amber-900 text-white rounded-lg text-xs font-medium hover:bg-amber-800 transition-colors whitespace-nowrap"
                  >
                    Export Alerts
                  </button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {lowStockItems.slice(0, 6).map(item => (
                    <span key={item.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-amber-200 rounded-lg text-xs">
                      <span className="w-1 h-1 rounded-full bg-red-500" />
                      <span className="font-medium text-zinc-900">{item.sku}</span>
                      <span className="text-zinc-500">•</span>
                      <span className="text-zinc-600">{item.currentStock}/{item.minStock}</span>
                    </span>
                  ))}
                  {lowStockItems.length > 6 && (
                    <span className="px-2.5 py-1 text-xs text-amber-700 font-medium">
                      +{lowStockItems.length - 6} more
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm mb-6">
          <div className="p-4 border-b border-zinc-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex-1 max-w-xl">
              <div className="relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search by name, SKU, or supplier..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:bg-white focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10 transition-all"
                />
              </div>
            </div>
            
            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-xs font-medium focus:outline-none focus:bg-white focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
              >
                <option>All</option>
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
              
              <label className="inline-flex items-center gap-2 px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-xs font-medium cursor-pointer hover:bg-zinc-100 transition-colors">
                <input
                  type="checkbox"
                  checked={showLowStockOnly}
                  onChange={(e) => setShowLowStockOnly(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-amber-600 border-zinc-300 focus:ring-amber-500"
                />
                Low stock only
              </label>

              <div className="w-px h-8 bg-zinc-200 mx-1 hidden sm:block" />

              <button
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2.5 bg-violet-600 text-white rounded-xl text-xs font-semibold hover:bg-violet-700 transition-all shadow-sm shadow-violet-600/20 flex items-center gap-1.5"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add Item
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-zinc-50 border-b border-zinc-200">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-zinc-600 uppercase tracking-wider text-[10px]">SKU / Item</th>
                  <th className="text-left px-3 py-3 font-semibold text-zinc-600 uppercase tracking-wider text-[10px] hidden md:table-cell">Category</th>
                  <th className="text-right px-3 py-3 font-semibold text-zinc-600 uppercase tracking-wider text-[10px]">Stock</th>
                  <th className="text-right px-3 py-3 font-semibold text-zinc-600 uppercase tracking-wider text-[10px]">Min Level</th>
                  <th className="text-right px-3 py-3 font-semibold text-zinc-600 uppercase tracking-wider text-[10px] hidden sm:table-cell">Unit Price</th>
                  <th className="text-right px-3 py-3 font-semibold text-zinc-600 uppercase tracking-wider text-[10px] hidden lg:table-cell">Stock Value</th>
                  <th className="text-left px-3 py-3 font-semibold text-zinc-600 uppercase tracking-wider text-[10px] hidden lg:table-cell">Location</th>
                  <th className="text-right px-4 py-3 font-semibold text-zinc-600 uppercase tracking-wider text-[10px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filteredItems.map((item) => {
                  const isLow = item.currentStock <= item.minStock;
                  const isWarning = item.currentStock <= item.minStock * 1.5 && !isLow;
                  const stockValue = item.currentStock * item.unitPrice;
                  
                  return (
                    <tr key={item.id} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-start gap-3">
                          <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${isLow ? 'bg-red-500' : isWarning ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                          <div className="min-w-0">
                            <div className="font-medium text-zinc-900 leading-tight">{item.name}</div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="font-mono text-[10px] text-zinc-500 bg-zinc-100 px-1.5 py-0.5 rounded">{item.sku}</span>
                              <span className="text-[10px] text-zinc-400 hidden sm:inline">{item.supplier}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3 hidden md:table-cell">
                        <span className="inline-flex px-2 py-1 bg-zinc-100 text-zinc-700 rounded-md text-[10px] font-medium">
                          {item.category}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="font-semibold text-zinc-900">{item.currentStock}</div>
                        <div className="text-[10px] text-zinc-500">units</div>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className={`font-medium ${isLow ? 'text-red-600' : 'text-zinc-700'}`}>{item.minStock}</div>
                        <div className="text-[10px] text-zinc-500">min</div>
                      </td>
                      <td className="px-3 py-3 text-right hidden sm:table-cell font-medium text-zinc-700">
                        ${item.unitPrice.toFixed(2)}
                      </td>
                      <td className="px-3 py-3 text-right hidden lg:table-cell">
                        <div className="font-semibold text-zinc-900">${stockValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
                      </td>
                      <td className="px-3 py-3 hidden lg:table-cell">
                        <span className="font-mono text-[10px] text-zinc-600 bg-zinc-50 px-2 py-1 rounded border border-zinc-200">
                          {item.location}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => adjustStock(item.id, -1)}
                            className="w-7 h-7 inline-flex items-center justify-center rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors"
                            title="Stock out (-1)"
                          >
                            −
                          </button>
                          <button
                            onClick={() => adjustStock(item.id, 1)}
                            className="w-7 h-7 inline-flex items-center justify-center rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white transition-colors"
                            title="Stock in (+1)"
                          >
                            +
                          </button>
                          <div className="w-px h-6 bg-zinc-200 mx-1" />
                          <button
                            onClick={() => setEditingItem(item)}
                            className="w-7 h-7 inline-flex items-center justify-center rounded-lg hover:bg-zinc-100 text-zinc-600 transition-colors"
                            title="Edit"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                          </button>
                          <button
                            onClick={() => handleDeleteItem(item.id)}
                            className="w-7 h-7 inline-flex items-center justify-center rounded-lg hover:bg-red-50 text-zinc-400 hover:text-red-600 transition-colors"
                            title="Delete"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                              <path d="M3 6h18M8 6V4h8v2m-1 0v14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6h10zM10 11v6M14 11v6" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredItems.length === 0 && (
              <div className="py-16 text-center">
                <div className="w-12 h-12 rounded-2xl bg-zinc-100 flex items-center justify-center mx-auto mb-3">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-zinc-400">
                    <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-zinc-900">No items found</p>
                <p className="text-xs text-zinc-500 mt-1">Try adjusting your search or filters</p>
              </div>
            )}
          </div>

          <div className="px-4 py-3 border-t border-zinc-100 bg-zinc-50/50 flex items-center justify-between text-xs text-zinc-600">
            <span>Showing {filteredItems.length} of {items.length} items • Updated live</span>
            <span className="hidden sm:inline">Last sync: {new Date().toLocaleTimeString()}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-6 border-t border-zinc-200 text-xs text-zinc-500">
          <div className="flex items-center gap-4">
            <span>© 2026 AURCO Vision • Advanced Inventory System</span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden sm:inline">Created by <span className="font-semibold text-zinc-700">Zain Shami</span></span>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              All systems operational
            </span>
            <span>•</span>
            <span>Password protected • aurco.vision</span>
          </div>
        </div>
      </main>

      {/* Add/Edit Modal */}
      {(showAddModal || editingItem) && (
        <ItemModal
          item={editingItem}
          categories={CATEGORIES}
          suppliers={SUPPLIERS}
          onClose={() => { setShowAddModal(false); setEditingItem(null); }}
          onSave={(data) => editingItem ? handleUpdateItem({ ...editingItem, ...data }) : handleAddItem(data)}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 right-6 bg-zinc-900 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 text-xs font-medium z-50 animate-in slide-in-from-bottom-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-400">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </div>
          {toast}
        </div>
      )}
    </div>
  );
}

function ItemModal({ 
  item, 
  categories, 
  suppliers, 
  onClose, 
  onSave 
}: { 
  item: InventoryItem | null; 
  categories: string[];
  suppliers: string[];
  onClose: () => void; 
  onSave: (data: Omit<InventoryItem, 'id' | 'lastUpdated'>) => void;
}) {
  const [form, setForm] = useState({
    name: item?.name || '',
    sku: item?.sku || '',
    category: item?.category || categories[0],
    currentStock: item?.currentStock || 0,
    minStock: item?.minStock || 10,
    unitPrice: item?.unitPrice || 0,
    supplier: item?.supplier || suppliers[0],
    location: item?.location || 'A-01-01'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.sku) return;
    onSave(form);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg border border-zinc-200" onClick={e => e.stopPropagation()}>
        <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-zinc-900">{item ? 'Edit Inventory Item' : 'Add New Item'}</h2>
            <p className="text-xs text-zinc-500 mt-0.5">Maintain accurate stock levels and minimum thresholds</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-zinc-100 flex items-center justify-center text-zinc-500 transition-colors">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-medium text-zinc-700 block mb-1.5">Item Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:bg-white focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                placeholder="Wireless Mouse MX Master 3"
              />
            </div>
            
            <div>
              <label className="text-xs font-medium text-zinc-700 block mb-1.5">SKU *</label>
              <input
                type="text"
                required
                value={form.sku}
                onChange={e => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-mono focus:outline-none focus:bg-white focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                placeholder="ELC-MSE-001"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-700 block mb-1.5">Category</label>
              <select
                value={form.category}
                onChange={e => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:bg-white focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
              >
                {categories.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-700 block mb-1.5">Current Stock</label>
              <input
                type="number"
                min="0"
                value={form.currentStock}
                onChange={e => setForm({ ...form, currentStock: parseInt(e.target.value) || 0 })}
                className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:bg-white focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-700 block mb-1.5">Minimum Stock Level *</label>
              <input
                type="number"
                min="1"
                required
                value={form.minStock}
                onChange={e => setForm({ ...form, minStock: parseInt(e.target.value) || 1 })}
                className="w-full px-3 py-2.5 bg-amber-50 border border-amber-200 rounded-xl text-sm focus:outline-none focus:bg-white focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-700 block mb-1.5">Unit Price ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.unitPrice}
                onChange={e => setForm({ ...form, unitPrice: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:bg-white focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-zinc-700 block mb-1.5">Supplier</label>
              <select
                value={form.supplier}
                onChange={e => setForm({ ...form, supplier: e.target.value })}
                className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm focus:outline-none focus:bg-white focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
              >
                {suppliers.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>

            <div className="col-span-2">
              <label className="text-xs font-medium text-zinc-700 block mb-1.5">Warehouse Location</label>
              <input
                type="text"
                value={form.location}
                onChange={e => setForm({ ...form, location: e.target.value })}
                className="w-full px-3 py-2.5 bg-zinc-50 border border-zinc-200 rounded-xl text-sm font-mono focus:outline-none focus:bg-white focus:border-violet-500 focus:ring-4 focus:ring-violet-500/10"
                placeholder="A-01-04"
              />
              <p className="text-[10px] text-zinc-500 mt-1.5">Format: Zone-Aisle-Shelf • Used for quick picking</p>
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 bg-zinc-100 text-zinc-700 rounded-xl text-sm font-medium hover:bg-zinc-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2.5 bg-violet-600 text-white rounded-xl text-sm font-semibold hover:bg-violet-700 transition-colors shadow-sm shadow-violet-600/20"
            >
              {item ? 'Update Item' : 'Add to Inventory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}