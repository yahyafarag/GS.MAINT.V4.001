import React, { useEffect, useState } from 'react';
import { supabase } from '@/src/shared/lib/supabase';
import { Loader2, Plus, Trash2, Package, AlertCircle } from 'lucide-react';

interface InventoryItem {
  id: string;
  name?: string;
  item_name?: string;
  quantity: number;
  unit_price?: number;
  price?: number;
}

interface SelectedItem {
  item_id: string;
  quantity: number;
  item_name: string; // for display
  max_qty: number; // for validation
}

interface ConsumeInventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (items: SelectedItem[]) => Promise<void>;
  loading: boolean;
}

export default function ConsumeInventoryModal({ isOpen, onClose, onConfirm, loading }: ConsumeInventoryModalProps) {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
  const [fetchLoading, setFetchLoading] = useState(true);

  // Form State
  const [currentItemId, setCurrentItemId] = useState('');
  const [currentQty, setCurrentQty] = useState(1);

  useEffect(() => {
    if (isOpen) {
      fetchInventory();
      setSelectedItems([]);
    }
  }, [isOpen]);

  const fetchInventory = async () => {
    setFetchLoading(true);
    const { data } = await supabase.from('inventory').select('*').gt('quantity', 0);
    setInventory(data || []);
    setFetchLoading(false);
  };

  const handleAddItem = () => {
    if (!currentItemId || currentQty <= 0) return;

    const inventoryItem = inventory.find(i => i.id === currentItemId);
    if (!inventoryItem) return;

    // Check if already added
    if (selectedItems.some(i => i.item_id === currentItemId)) {
      alert('هذه القطعة مضافة بالفعل للقائمة');
      return;
    }

    // Check availability
    if (currentQty > inventoryItem.quantity) {
      alert(`الكمية غير متوفرة. المتاح فقط: ${inventoryItem.quantity}`);
      return;
    }

    setSelectedItems(prev => [...prev, {
      item_id: currentItemId,
      quantity: currentQty,
      item_name: inventoryItem.name || inventoryItem.item_name || 'بدون اسم',
      max_qty: inventoryItem.quantity
    }]);

    // Reset form
    setCurrentItemId('');
    setCurrentQty(1);
  };

  const handleRemoveItem = (id: string) => {
    setSelectedItems(prev => prev.filter(i => i.item_id !== id));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-6 border-b border-slate-100 bg-slate-50">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-5 h-5 text-emerald-600" />
            استهلاك قطع الغيار
          </h3>
          <p className="text-sm text-slate-500 mt-1">حدد القطع التي تم استخدامها في عملية الإصلاح</p>
        </div>

        <div className="p-6 space-y-6">
          {fetchLoading ? (
            <div className="text-center py-8"><Loader2 className="w-8 h-8 animate-spin mx-auto text-emerald-500" /></div>
          ) : (
            <>
              {/* Add Item Form */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">اختر القطعة</label>
                  <select
                    value={currentItemId}
                    onChange={(e) => setCurrentItemId(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 text-sm"
                  >
                    <option value="">-- اختر من المخزون --</option>
                    {inventory.map(item => (
                      <option key={item.id} value={item.id}>
                        {item.name || item.item_name} (متوفر: {item.quantity})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-3">
                  <div className="w-24">
                    <label className="block text-xs font-bold text-slate-700 mb-1">الكمية</label>
                    <input
                      type="number"
                      min="1"
                      value={currentQty}
                      onChange={(e) => setCurrentQty(parseInt(e.target.value))}
                      className="w-full p-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                  <button
                    onClick={handleAddItem}
                    disabled={!currentItemId}
                    className="flex-1 mt-auto bg-slate-800 text-white py-2 rounded-lg text-sm font-bold hover:bg-slate-700 disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4 inline ml-1" />
                    إضافة للقائمة
                  </button>
                </div>
              </div>

              {/* Selected List */}
              <div className="space-y-2">
                <h4 className="text-sm font-bold text-slate-900">القطع المختارة:</h4>
                {selectedItems.length === 0 ? (
                  <p className="text-sm text-slate-400 italic text-center py-4 border border-dashed border-slate-200 rounded-lg">
                    لم يتم اختيار أي قطع (سيتم اعتبار الإصلاح بدون قطع غيار)
                  </p>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {selectedItems.map(item => (
                      <div key={item.item_id} className="flex items-center justify-between bg-white p-3 rounded-lg border border-slate-100 shadow-sm">
                        <div>
                          <p className="text-sm font-bold text-slate-800">{item.item_name}</p>
                          <p className="text-xs text-slate-500">الكمية: {item.quantity}</p>
                        </div>
                        <button 
                          onClick={() => handleRemoveItem(item.item_id)}
                          className="text-red-400 hover:text-red-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          <div className="flex gap-3 pt-4 border-t border-slate-100">
            <button
              onClick={() => onConfirm(selectedItems)}
              disabled={loading}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-xl transition-colors shadow-lg shadow-emerald-900/10 flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle className="w-5 h-5" />}
              تأكيد الإصلاح وصرف القطع
            </button>
            <button
              onClick={onClose}
              disabled={loading}
              className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors"
            >
              إلغاء
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper icon
function CheckCircle({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}
