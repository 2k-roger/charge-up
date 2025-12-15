import React, { useState } from 'react';
import { Pie, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import { useApp } from '../context/AppContext';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import { Picker } from 'antd-mobile';
import { ChevronDown } from 'lucide-react';
import CategoryIcon from '../components/ui/CategoryIcon';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const Statistics: React.FC = () => {
  const { state } = useApp();
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Picker states
  const [yearPickerVisible, setYearPickerVisible] = useState(false);
  const [monthPickerVisible, setMonthPickerVisible] = useState(false);

  // Picker columns
  const yearColumns = [[
    { label: '2023年', value: 2023 },
    { label: '2024年', value: 2024 },
    { label: '2025年', value: 2025 },
  ]];

  const monthColumns = [
    Array.from({ length: 12 }, (_, i) => ({
      label: `${i + 1}月`,
      value: i + 1,
    }))
  ];

  // 计算月度统计数据
  const getMonthlyStats = () => {
    const monthlyBills = state.bills.filter(bill => {
      const billDate = new Date(bill.billDate);
      return billDate.getMonth() + 1 === selectedMonth && 
             billDate.getFullYear() === selectedYear;
    });

    const categoryStats: { [key: string]: { amount: number; count: number; bills: any[] } } = {};
    let totalAmount = 0;

    monthlyBills.forEach(bill => {
      if (!categoryStats[bill.category]) {
        categoryStats[bill.category] = { amount: 0, count: 0, bills: [] };
      }
      categoryStats[bill.category].amount += bill.amount;
      categoryStats[bill.category].count += 1;
      categoryStats[bill.category].bills.push(bill);
      totalAmount += bill.amount;
    });

    return { categoryStats, totalAmount };
  };

  const { categoryStats, totalAmount } = getMonthlyStats();

  // 准备饼图数据
  const pieChartData = {
    labels: Object.keys(categoryStats),
    datasets: [
      {
        data: Object.values(categoryStats).map(stat => stat.amount),
        backgroundColor: Object.keys(categoryStats).map(category => {
          const cat = state.categories.find(cat => cat.name === category);
          return cat?.color || '#666666';
        }),
        borderWidth: 2,
        borderColor: '#ffffff',
      },
    ],
  };

  // 饼图配置
  const pieChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          padding: 20,
          usePointStyle: true,
          font: {
            family: "'Inter', sans-serif",
            size: 12
          }
        },
      },
      tooltip: {
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        titleColor: '#111827',
        bodyColor: '#374151',
        borderColor: '#E5E7EB',
        borderWidth: 1,
        padding: 12,
        boxPadding: 4,
        callbacks: {
          label: function(context: any) {
            const label = context.label || '';
            const value = context.parsed;
            const percentage = totalAmount > 0 ? ((value / totalAmount) * 100).toFixed(1) : 0;
            return `${label}: ¥${value.toFixed(2)} (${percentage}%)`;
          },
        },
      },
    },
    onClick: (event: any, elements: any) => {
      if (elements.length > 0) {
        const index = elements[0].index;
        const category = pieChartData.labels[index];
        setSelectedCategory(selectedCategory === category ? null : category);
      }
    },
  };

  // 计算年度统计数据
  const getYearlyStats = () => {
    const yearlyBills = state.bills.filter(bill => {
      const billDate = new Date(bill.billDate);
      return billDate.getFullYear() === selectedYear;
    });

    const monthlyData: { [key: number]: number } = {};
    let yearlyTotal = 0;

    for (let month = 1; month <= 12; month++) {
      monthlyData[month] = 0;
    }

    yearlyBills.forEach(bill => {
      const month = new Date(bill.billDate).getMonth() + 1;
      monthlyData[month] += bill.amount;
      yearlyTotal += bill.amount;
    });

    return { monthlyData, yearlyTotal };
  };

  const { monthlyData, yearlyTotal } = getYearlyStats();

  // 准备柱状图数据
  const barChartData = {
    labels: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    datasets: [
      {
        label: '月度消费',
        data: Object.values(monthlyData),
        backgroundColor: '#10B981',
        borderColor: '#059669',
        borderWidth: 0,
        borderRadius: 4,
        hoverBackgroundColor: '#059669',
      },
    ],
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        titleColor: '#111827',
        bodyColor: '#374151',
        borderColor: '#E5E7EB',
        borderWidth: 1,
        padding: 12,
        callbacks: {
          label: function(context: any) {
            return `消费: ¥${context.parsed.y.toFixed(2)}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          font: {
            size: 11
          }
        }
      },
      y: {
        beginAtZero: true,
        grid: {
          color: '#F3F4F6',
        },
        border: {
          display: false,
        },
        ticks: {
          callback: function(value: any) {
            return '¥' + value;
          },
          font: {
            size: 11
          }
        },
      },
    },
  };

  const formatCurrency = (amount: number) => {
    return `¥${amount.toFixed(2)}`;
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* 头部 */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-200/50">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">统计分析</h1>
        </div>
      </header>

      {/* 主要内容 */}
      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* 年度概览 */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-900">年度统计</h2>
            <div className="w-32" onClick={() => setYearPickerVisible(true)}>
              <Input
                value={`${selectedYear}年`}
                readOnly
                icon={<ChevronDown size={16} className="text-gray-400" />}
                className="cursor-pointer text-right !py-2"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="text-center p-4 bg-gray-50 rounded-2xl">
              <div className="text-2xl font-bold text-gray-900">{formatCurrency(yearlyTotal)}</div>
              <div className="text-xs font-medium text-gray-500 mt-1 uppercase tracking-wide">年度总消费</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-2xl">
              <div className="text-2xl font-bold text-gray-900">{state.bills.length}</div>
              <div className="text-xs font-medium text-gray-500 mt-1 uppercase tracking-wide">总账单数</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-2xl">
              <div className="text-2xl font-bold text-gray-900">
                {yearlyTotal > 0 ? formatCurrency(yearlyTotal / 12) : formatCurrency(0)}
              </div>
              <div className="text-xs font-medium text-gray-500 mt-1 uppercase tracking-wide">月均消费</div>
            </div>
          </div>

          {/* 月度消费趋势图 */}
          <div className="h-64">
            <Bar data={barChartData} options={barChartOptions as any} />
          </div>
        </Card>

        {/* 月度分类统计 */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-900">月度分类统计</h2>
            <div className="w-32" onClick={() => setMonthPickerVisible(true)}>
              <Input
                value={`${selectedMonth}月`}
                readOnly
                icon={<ChevronDown size={16} className="text-gray-400" />}
                className="cursor-pointer text-right !py-2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* 饼图 */}
            <div>
              <h3 className="text-sm font-semibold text-gray-500 mb-4 uppercase tracking-wider">分类占比</h3>
              <div className="h-64 relative">
                {Object.keys(categoryStats).length > 0 ? (
                  <Pie data={pieChartData} options={pieChartOptions as any} />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-50 rounded-2xl text-gray-400">
                    暂无数据
                  </div>
                )}
              </div>
            </div>

            {/* 分类列表 */}
            <div>
              <h3 className="text-sm font-semibold text-gray-500 mb-4 uppercase tracking-wider">分类明细</h3>
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                {Object.entries(categoryStats)
                  .sort(([, a], [, b]) => b.amount - a.amount)
                  .map(([category, stats]) => {
                    const categoryInfo = state.categories.find(cat => cat.name === category);
                    const percentage = totalAmount > 0 ? (stats.amount / totalAmount) * 100 : 0;
                    
                    return (
                      <div
                        key={category}
                        className={`p-3 rounded-xl border cursor-pointer transition-all duration-200 ${
                          selectedCategory === category
                            ? 'border-green-500/30 bg-green-50/50 shadow-sm'
                            : 'border-transparent bg-gray-50 hover:bg-gray-100'
                        }`}
                        onClick={() => setSelectedCategory(selectedCategory === category ? null : category)}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-3">
                            <CategoryIcon 
                              categoryName={category} 
                              size={16}
                              className="!rounded-full w-8 h-8"
                            />
                            <span className="font-semibold text-gray-900">{category}</span>
                          </div>
                          <span className="font-bold text-gray-900">
                            {formatCurrency(stats.amount)}
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                          <span>{stats.count} 笔</span>
                          <span>{percentage.toFixed(1)}%</span>
                        </div>
                        
                        <div className="bg-gray-200 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-green-500 h-full rounded-full transition-all duration-500 ease-out"
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                
                {Object.keys(categoryStats).length === 0 && (
                  <div className="text-center py-12 text-gray-400">
                    本月暂无消费记录
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 选中分类的详细账单 */}
          {selectedCategory && categoryStats[selectedCategory] && (
            <div className="mt-8 pt-6 border-t border-gray-100 animate-fadeIn">
              <h3 className="text-sm font-bold text-gray-900 mb-4 flex items-center">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 mr-2"></span>
                {selectedCategory} 详细记录
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {categoryStats[selectedCategory].bills
                  .sort((a, b) => new Date(b.billDate).getTime() - new Date(a.billDate).getTime())
                  .map((bill) => (
                    <div key={bill.id} className="flex items-center justify-between p-3 bg-gray-50/50 rounded-xl hover:bg-gray-50 transition-colors">
                      <div className="flex items-center space-x-3">
                        <div className="text-sm font-medium text-gray-500">
                          {new Date(bill.billDate).toLocaleDateString('zh-CN')}
                        </div>
                        {bill.timePeriod && (
                          <div className="text-xs font-medium text-gray-500 bg-gray-200/50 px-2 py-1 rounded-md">
                            {bill.timePeriod}
                          </div>
                        )}
                      </div>
                      <div className="font-bold text-gray-900">
                        -¥{bill.amount.toFixed(2)}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </Card>

        {/* Pickers */}
        <Picker
          columns={yearColumns}
          visible={yearPickerVisible}
          onClose={() => setYearPickerVisible(false)}
          value={[selectedYear]}
          onConfirm={(val) => {
            if (val[0]) setSelectedYear(Number(val[0]));
          }}
        />

        <Picker
          columns={monthColumns}
          visible={monthPickerVisible}
          onClose={() => setMonthPickerVisible(false)}
          value={[selectedMonth]}
          onConfirm={(val) => {
            if (val[0]) setSelectedMonth(Number(val[0]));
          }}
        />
      </main>
    </div>
  );
};

export default Statistics;
