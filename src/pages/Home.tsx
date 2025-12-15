import React, { useState, useEffect } from 'react';
import { Search, Settings, Plus, Calendar as CalendarIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import AddBillModal from '../components/AddBillModal';
import BillItem from '../components/BillItem';
import EditBillModal from '../components/EditBillModal';
import { storageManager } from '../services/storage';
import Card from '../components/ui/Card';
import { useToast } from '../context/ToastContext';
import { Dialog } from 'antd-mobile';

const Home: React.FC = () => {
  const { state, deleteBill } = useApp();
  const { success, error } = useToast();
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [currentMonthTotal, setCurrentMonthTotal] = useState(0);
  const [monthlyBudget, setMonthlyBudget] = useState(0);
  const [remainingBudget, setRemainingBudget] = useState(0);
  const [editingBill, setEditingBill] = useState<any | null>(null);

  // 按日期分组账单
  const groupedBills = React.useMemo(() => {
    const groups: { [key: string]: typeof state.bills } = {};
    
    // 按日期降序排序
    const sortedBills = [...state.bills].sort((a, b) => 
      new Date(b.billDate).getTime() - new Date(a.billDate).getTime()
    );

    sortedBills.forEach(bill => {
      if (!groups[bill.billDate]) {
        groups[bill.billDate] = [];
      }
      groups[bill.billDate].push(bill);
    });

    return groups;
  }, [state.bills]);

  const getDayLabel = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    if (dateStr === today.toISOString().split('T')[0]) return '今天';
    if (dateStr === yesterday.toISOString().split('T')[0]) return '昨天';
    
    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return weekDays[date.getDay()];
  };

  const getDailyTotal = (bills: typeof state.bills) => {
    return bills.reduce((sum, bill) => sum + bill.amount, 0);
  };

  // 计算当前月消费总额
  useEffect(() => {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    
    const monthlyBills = state.bills.filter(bill => {
      const billDate = new Date(bill.billDate);
      return billDate.getMonth() + 1 === currentMonth && 
             billDate.getFullYear() === currentYear;
    });

    const total = monthlyBills.reduce((sum, bill) => sum + bill.amount, 0);
    setCurrentMonthTotal(total);

    (async () => {
      const budgetEntry = await storageManager.getBudget(currentYear, currentMonth);
      const budgetAmount = budgetEntry?.monthlyAmount ?? 0;
      setMonthlyBudget(budgetAmount);
      setRemainingBudget(Math.max(0, budgetAmount - total));
    })();
  }, [state.bills]);

  const handleDeleteBill = async (id: string) => {
    const result = await Dialog.confirm({
      content: '确定要删除这条账单吗？',
    });
    
    if (result) {
      try {
        await deleteBill(id);
        success('账单已删除');
      } catch (err) {
        console.error('删除账单失败:', err);
        error('删除失败，请重试');
      }
    }
  };

  const handleEditBill = (bill: any) => {
    setEditingBill(bill);
  };

  const getCategoryByName = (categoryName: string) => {
    return state.categories.find(cat => cat.name === categoryName);
  };

  const formatCurrency = (amount: number) => {
    return `¥${amount.toFixed(2)}`;
  };

  const budgetPercentage = monthlyBudget > 0 ? (currentMonthTotal / monthlyBudget) * 100 : 0;
  const isOverBudget = budgetPercentage > 100;

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* 头部 - Glassmorphism Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-200/50 transition-all duration-300">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900 tracking-tight">记账本</h1>
              <p className="text-xs text-gray-500 font-medium">{new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>
            <div className="flex items-center space-x-2">
              <Link
                to="/search"
                className="p-2.5 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-xl transition-all duration-200"
              >
                <Search size={20} />
              </Link>
              <Link
                to="/settings"
                className="p-2.5 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-xl transition-all duration-200"
              >
                <Settings size={20} />
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* 主要内容 */}
      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* 预算概览卡片 */}
        <div className="relative overflow-hidden bg-gradient-to-br from-green-500 to-emerald-600 rounded-3xl p-6 text-white shadow-xl shadow-green-500/20">
          {/* Decorative Circles */}
          <div className="absolute top-0 right-0 -mt-8 -mr-8 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
          <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-32 h-32 bg-black/10 rounded-full blur-2xl"></div>
          
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-2 bg-white/10 backdrop-blur-sm px-3 py-1 rounded-full border border-white/10">
                <CalendarIcon size={14} className="text-green-50" />
                <span className="text-xs font-medium text-green-50">
                  {new Date().getMonth() + 1}月预算
                </span>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-8">
              <div>
                <p className="text-sm font-medium text-green-100 mb-1">本月支出</p>
                <p className="text-2xl font-bold tracking-tight">{formatCurrency(currentMonthTotal)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-green-100 mb-1">剩余预算</p>
                <p className={`text-2xl font-bold tracking-tight ${isOverBudget ? 'text-red-100' : 'text-white'}`}>
                  {formatCurrency(remainingBudget)}
                </p>
              </div>
            </div>

            {/* 进度条 */}
            <div className="mt-6">
              <div className="flex justify-between text-xs font-medium text-green-100 mb-2">
                <span>已用 {budgetPercentage.toFixed(1)}%</span>
                <span>总预算 {formatCurrency(monthlyBudget)}</span>
              </div>
              <div className="w-full bg-black/10 rounded-full h-2.5 overflow-hidden backdrop-blur-sm">
                <div
                  className={`h-full rounded-full transition-all duration-500 ease-out ${
                    isOverBudget ? 'bg-red-300' : 'bg-white'
                  }`}
                  style={{ width: `${Math.min(budgetPercentage, 100)}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* 账单列表 */}
        <div className="space-y-6 pb-20">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-lg font-bold text-gray-900">最近账单</h3>
            <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2 py-1 rounded-lg">
              {state.bills.length} 条记录
            </span>
          </div>

          {state.bills.length === 0 ? (
            <Card className="text-center py-16 border-dashed border-2 border-gray-200 shadow-none bg-transparent">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">📝</div>
              <p className="text-gray-900 font-medium">还没有记账记录</p>
              <p className="text-sm text-gray-500 mt-1">点击右下角按钮开始记账</p>
            </Card>
          ) : (
            <div className="space-y-6">
              {Object.entries(groupedBills).map(([date, bills]) => (
                <div key={date} className="space-y-3">
                  {/* 日期标题 */}
                  <div className="flex items-center justify-between px-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-bold text-gray-900">
                        {new Date(date).getDate()}日
                      </span>
                      <span className="text-xs font-medium text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                        {getDayLabel(date)}
                      </span>
                      <span className="text-xs text-gray-400">
                        {new Date(date).toLocaleDateString('zh-CN', { month: 'long' })}
                      </span>
                    </div>
                    <div className="text-xs font-bold text-gray-900 bg-gray-100 px-2 py-1 rounded-full">
                      支 {formatCurrency(getDailyTotal(bills))}
                    </div>
                  </div>

                  {/* 当日账单列表 */}
                  <div className="space-y-3">
                    {bills.map((bill) => (
                      <BillItem
                        key={bill.id}
                        bill={bill}
                        category={getCategoryByName(bill.category)}
                        onEdit={handleEditBill}
                        onDelete={handleDeleteBill}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* 悬浮添加按钮 */}
      <button
        onClick={() => setIsAddModalOpen(true)}
        className="fixed bottom-24 right-6 bg-green-600 text-white w-14 h-14 rounded-full shadow-lg shadow-green-600/30 hover:bg-green-700 hover:scale-105 hover:shadow-green-600/40 transition-all duration-300 flex items-center justify-center z-40 group"
      >
        <Plus size={28} className="group-hover:rotate-90 transition-transform duration-300" />
      </button>

      {/* 添加账单弹窗 */}
      <AddBillModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />

      {/* 编辑账单弹窗 */}
      <EditBillModal
        bill={editingBill}
        onClose={() => setEditingBill(null)}
      />
    </div>
  );
};

export default Home;
