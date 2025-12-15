import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import Card from '../components/ui/Card';
import CategoryIcon from '../components/ui/CategoryIcon';

const Calendar: React.FC = () => {
  const { state } = useApp();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [dailyBills, setDailyBills] = useState<{ [key: string]: any[] }>({});
  const [dailyTotals, setDailyTotals] = useState<{ [key: string]: number }>({});

  // 获取指定月份的天数
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  // 获取月份第一天是星期几
  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  // 格式化日期
  const formatDate = (year: number, month: number, day: number) => {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  };

  // 计算每日消费总额
  useEffect(() => {
    const totals: { [key: string]: number } = {};
    const bills: { [key: string]: any[] } = {};

    state.bills.forEach(bill => {
      const date = bill.billDate;
      if (!totals[date]) {
        totals[date] = 0;
        bills[date] = [];
      }
      totals[date] += bill.amount;
      bills[date].push(bill);
    });

    setDailyTotals(totals);
    setDailyBills(bills);
  }, [state.bills]);

  // 切换到上个月
  const goToPreviousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  // 切换到下个月
  const goToNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  // 点击日期
  const handleDateClick = (day: number) => {
    const dateStr = formatDate(currentDate.getFullYear(), currentDate.getMonth(), day);
    setSelectedDate(selectedDate === dateStr ? null : dateStr);
  };

  // 获取指定日期的账单
  const getBillsForDate = (dateStr: string) => {
    return dailyBills[dateStr] || [];
  };

  // 获取指定日期的总消费
  const getTotalForDate = (dateStr: string) => {
    return dailyTotals[dateStr] || 0;
  };

  // 生成日历网格
  const generateCalendarDays = () => {
    const daysInMonth = getDaysInMonth(currentDate);
    const firstDay = getFirstDayOfMonth(currentDate);
    const days = [];

    // 填充空白日期
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }

    // 填充实际日期
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }

    return days;
  };

  const calendarDays = generateCalendarDays();
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* 头部 */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-200/50">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold text-gray-900 tracking-tight">日历视图</h1>
            <div className="text-sm font-medium text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
              {currentDate.getFullYear()}年
            </div>
          </div>
        </div>
      </header>

      {/* 主要内容 */}
      <main className="max-w-4xl mx-auto px-4 py-6">
        {/* 月份切换 */}
        <div className="flex items-center justify-between mb-6 bg-white rounded-2xl p-2 shadow-sm border border-gray-100">
          <button
            onClick={goToPreviousMonth}
            className="flex items-center px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-xl transition-colors"
          >
            <ChevronLeft size={20} className="mr-1" />
            上月
          </button>
          
          <div className="text-lg font-bold text-gray-900">
            {currentDate.getMonth() + 1}月
          </div>
          
          <button
            onClick={goToNextMonth}
            className="flex items-center px-4 py-2 text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-xl transition-colors"
          >
            下月
            <ChevronRight size={20} className="ml-1" />
          </button>
        </div>

        {/* 日历网格 */}
        <Card className="overflow-hidden border-0 shadow-lg shadow-gray-200/50">
          {/* 星期标题 */}
          <div className="grid grid-cols-7 bg-gray-50/50 border-b border-gray-100">
            {weekDays.map((day) => (
              <div key={day} className="py-3 text-center text-xs font-semibold text-gray-400">
                {day}
              </div>
            ))}
          </div>

          {/* 日期网格 */}
          <div className="grid grid-cols-7">
            {calendarDays.map((day, index) => {
              if (day === null) {
                return <div key={index} className="aspect-square border-r border-b border-gray-50/50 bg-gray-50/20"></div>;
              }

              const dateStr = formatDate(currentDate.getFullYear(), currentDate.getMonth(), day);
              const total = getTotalForDate(dateStr);
              const hasBills = total > 0;
              const isSelected = selectedDate === dateStr;
              const isToday = dateStr === new Date().toISOString().split('T')[0];

              return (
                <div
                  key={index}
                  className={`relative aspect-square border-r border-b border-gray-100 p-1 cursor-pointer transition-all duration-200 group flex flex-col items-center justify-start ${
                    isSelected ? 'bg-green-50/50' : 'hover:bg-gray-50'
                  }`}
                  onClick={() => handleDateClick(day)}
                >
                  <div className={`
                    w-6 h-6 flex items-center justify-center rounded-full text-xs font-medium mb-0.5 transition-all
                    ${isToday ? 'bg-green-600 text-white shadow-md shadow-green-500/30' : 'text-gray-700'}
                    ${isSelected && !isToday ? 'bg-green-100 text-green-700' : ''}
                  `}>
                    {day}
                  </div>
                  
                  {hasBills && (
                    <div className="flex-1 flex items-center justify-center w-full overflow-hidden">
                      <div className="text-[10px] font-bold text-gray-900 group-hover:scale-105 transition-transform truncate px-0.5">
                        ¥{total.toFixed(0)}
                      </div>
                    </div>
                  )}
                  
                  {isSelected && (
                    <div className="absolute inset-0 border-2 border-green-500/30 rounded-none pointer-events-none"></div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        {/* 选中日期的账单详情 */}
        <div className={`mt-6 transition-all duration-300 ${selectedDate ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}>
          {selectedDate && (
            <Card>
              <div className="p-4 border-b border-gray-100 bg-gray-50/30">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-gray-900">
                    {new Date(selectedDate).toLocaleDateString('zh-CN', {
                      month: 'long',
                      day: 'numeric',
                      weekday: 'long'
                    })}
                  </h3>
                  <div className="text-lg font-bold text-gray-900">
                    支出 ¥{getTotalForDate(selectedDate).toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="p-4">
                {getBillsForDate(selectedDate).length === 0 ? (
                  <div className="text-center py-8 text-gray-400">
                    这一天没有消费记录
                  </div>
                ) : (
                  <div className="space-y-3">
                    {getBillsForDate(selectedDate).map((bill) => (
                      <div key={bill.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                        <div className="flex items-center space-x-3">
                          <CategoryIcon 
                            categoryName={bill.category} 
                            size={20}
                            className="!rounded-xl"
                          />
                          <div>
                            <div className="font-medium text-gray-900">
                              {state.categories.find(cat => cat.name === bill.category)?.name || bill.category}
                            </div>
                            {bill.timePeriod && (
                              <div className="text-xs text-gray-500">{bill.timePeriod}</div>
                            )}
                          </div>
                        </div>
                        <div className="font-bold text-gray-900">
                          -¥{bill.amount.toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
};

export default Calendar;
