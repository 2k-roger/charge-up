import React, { useState, useMemo } from 'react';
import { Search, X, Calendar, DollarSign, ChevronLeft, Filter, ChevronDown } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Link } from 'react-router-dom';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import CategoryIcon from '../components/ui/CategoryIcon';
import { DatePicker, Popup, SearchBar, List } from 'antd-mobile';
import dayjs from 'dayjs';

const SearchPage: React.FC = () => {
  const { state } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [dateRange, setDateRange] = useState({
    start: '',
    end: ''
  });
  
  // Mobile interaction states
  const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [categorySearchText, setCategorySearchText] = useState('');
  const [activeDateType, setActiveDateType] = useState<'start' | 'end' | null>(null);

  // Filter categories based on search
  const filteredCategories = useMemo(() => {
    if (!categorySearchText) return state.categories;
    return state.categories.filter(c => 
      c.name.toLowerCase().includes(categorySearchText.toLowerCase())
    );
  }, [state.categories, categorySearchText]);

  // 过滤账单
  const filteredBills = useMemo(() => {
    return state.bills.filter(bill => {
      // 搜索关键词过滤
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const matchesDescription = bill.description.toLowerCase().includes(searchLower);
        const matchesCategory = bill.category.toLowerCase().includes(searchLower);
        const matchesAmount = bill.amount.toString().includes(searchTerm);
        
        if (!matchesDescription && !matchesCategory && !matchesAmount) {
          return false;
        }
      }

      // 类别过滤
      if (selectedCategory && bill.category !== selectedCategory) {
        return false;
      }

      // 日期范围过滤
      if (dateRange.start && bill.billDate < dateRange.start) {
        return false;
      }
      if (dateRange.end && bill.billDate > dateRange.end) {
        return false;
      }

      return true;
    }).sort((a, b) => new Date(b.billDate).getTime() - new Date(a.billDate).getTime());
  }, [state.bills, searchTerm, selectedCategory, dateRange]);

  // 计算统计信息
  const stats = useMemo(() => {
    const total = filteredBills.reduce((sum, bill) => sum + bill.amount, 0);
    const count = filteredBills.length;
    const avg = count > 0 ? total / count : 0;
    
    return { total, count, avg };
  }, [filteredBills]);

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('');
    setDateRange({ start: '', end: '' });
  };

  const formatCurrency = (amount: number) => {
    return `¥${amount.toFixed(2)}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  };

  const getCategoryByName = (categoryName: string) => {
    return state.categories.find(cat => cat.name === categoryName);
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* 头部 */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-200/50">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center">
            <Link
              to="/"
              className="p-2 -ml-2 text-gray-600 hover:text-gray-900 rounded-xl hover:bg-gray-100 transition-colors"
            >
              <ChevronLeft size={24} />
            </Link>
            <h1 className="text-xl font-bold text-gray-900 ml-2">搜索</h1>
          </div>
        </div>
      </header>

      {/* 主要内容 */}
      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* 搜索框 */}
        <Card className="p-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜索账单描述、类别或金额..."
              className="w-full pl-10 pr-10 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500/20 focus:border-green-500 transition-all outline-none text-gray-900 placeholder-gray-400"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-200 transition-colors"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </Card>

        {/* 筛选条件 */}
        <Card className="p-5">
          <div className="flex items-center space-x-2 mb-4 text-gray-900 font-semibold">
            <Filter size={18} />
            <span>筛选条件</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div onClick={() => setCategoryPickerVisible(true)}>
              <Input
                label="按类别筛选"
                value={selectedCategory || '所有类别'}
                readOnly
                icon={<ChevronDown size={16} className="text-gray-400" />}
                className="cursor-pointer"
              />
            </div>

            <div onClick={() => setActiveDateType('start')}>
              <Input
                label="开始日期"
                value={dateRange.start}
                placeholder="选择开始日期"
                readOnly
                icon={<Calendar size={16} className="text-gray-400" />}
                className="cursor-pointer"
              />
            </div>

            <div onClick={() => setActiveDateType('end')}>
              <Input
                label="结束日期"
                value={dateRange.end}
                placeholder="选择结束日期"
                readOnly
                icon={<Calendar size={16} className="text-gray-400" />}
                className="cursor-pointer"
              />
            </div>
          </div>

          {/* 清除筛选 */}
          {(searchTerm || selectedCategory || dateRange.start || dateRange.end) && (
            <div className="mt-4 flex justify-end">
              <button
                onClick={clearFilters}
                className="px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors"
              >
                清除所有筛选
              </button>
            </div>
          )}
        </Card>

        {/* 统计信息 */}
        {filteredBills.length > 0 && (
          <div className="grid grid-cols-3 gap-4">
            <Card className="p-4 flex flex-col items-center justify-center text-center">
              <div className="w-10 h-10 rounded-full bg-green-50 text-green-600 flex items-center justify-center mb-2">
                <Calendar size={20} />
              </div>
              <div className="text-xl font-bold text-gray-900">{stats.count}</div>
              <div className="text-xs text-gray-500 font-medium">数量</div>
            </Card>
            
            <Card className="p-4 flex flex-col items-center justify-center text-center">
              <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center mb-2">
                <DollarSign size={20} />
              </div>
              <div className="text-xl font-bold text-gray-900">{formatCurrency(stats.total)}</div>
              <div className="text-xs text-gray-500 font-medium">总支出</div>
            </Card>
            
            <Card className="p-4 flex flex-col items-center justify-center text-center">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-2">
                <DollarSign size={20} />
              </div>
              <div className="text-xl font-bold text-gray-900">{formatCurrency(stats.avg)}</div>
              <div className="text-xs text-gray-500 font-medium">平均</div>
            </Card>
          </div>
        )}

        {/* 搜索结果 */}
        <Card className="overflow-hidden">
          <div className="p-4 border-b border-gray-100 bg-gray-50/30">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">搜索结果</h3>
              <span className="text-xs font-medium bg-gray-100 text-gray-600 px-2 py-1 rounded-lg">
                {filteredBills.length} 条
              </span>
            </div>
          </div>

          <div className="p-4">
            {filteredBills.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">🔍</div>
                <p className="text-gray-900 font-medium">没有找到符合条件的账单</p>
                <p className="text-sm text-gray-500 mt-1">尝试调整搜索条件或筛选选项</p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredBills.map((bill) => {
                  const category = getCategoryByName(bill.category);
                  
                  return (
                    <div key={bill.id} className="flex items-center justify-between p-3 bg-gray-50/50 rounded-xl hover:bg-gray-100 transition-colors cursor-default">
                      <div className="flex items-center space-x-3">
                        <CategoryIcon 
                          categoryName={category?.name || bill.category} 
                          size={20}
                        />
                        <div>
                          <div className="font-semibold text-gray-900">
                            {category?.name || bill.category}
                          </div>
                          <div className="text-xs text-gray-500 flex items-center space-x-1.5 mt-0.5">
                            <span>{formatDate(bill.billDate)}</span>
                            {bill.timePeriod && (
                              <>
                                <span className="w-0.5 h-0.5 rounded-full bg-gray-400"></span>
                                <span>{bill.timePeriod}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-red-600 font-bold">
                        -{formatCurrency(bill.amount)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>
      </main>

      {/* Category Picker Popup */}
      <Popup
        visible={categoryPickerVisible}
        onMaskClick={() => setCategoryPickerVisible(false)}
        bodyStyle={{ borderTopLeftRadius: '16px', borderTopRightRadius: '16px', minHeight: '50vh', maxHeight: '80vh' }}
      >
        <div className="p-4 flex flex-col h-full">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold">选择类别</h3>
            <span className="text-blue-500 cursor-pointer" onClick={() => setCategoryPickerVisible(false)}>取消</span>
          </div>
          <SearchBar 
            placeholder="搜索类别" 
            value={categorySearchText} 
            onChange={setCategorySearchText}
            className="mb-4"
          />
          <div className="flex-1 overflow-y-auto">
            <List>
              <List.Item
                onClick={() => {
                  setSelectedCategory('');
                  setCategoryPickerVisible(false);
                }}
                arrow={false}
                extra={selectedCategory === '' ? <span className="text-green-500">✓</span> : null}
              >
                所有类别
              </List.Item>
              {filteredCategories.map(category => (
                <List.Item
                  key={category.id}
                  prefix={<CategoryIcon categoryName={category.name} size={24} />}
                  onClick={() => {
                    setSelectedCategory(category.name);
                    setCategoryPickerVisible(false);
                  }}
                  arrow={false}
                  extra={selectedCategory === category.name ? <span className="text-green-500">✓</span> : null}
                >
                  {category.name}
                </List.Item>
              ))}
            </List>
            {filteredCategories.length === 0 && (
              <div className="text-center py-8 text-gray-400">未找到相关类别</div>
            )}
          </div>
        </div>
      </Popup>

      {/* Date Picker */}
      <DatePicker
        visible={!!activeDateType}
        onClose={() => setActiveDateType(null)}
        defaultValue={activeDateType && dateRange[activeDateType] ? new Date(dateRange[activeDateType]) : new Date()}
        onConfirm={val => {
          if (!activeDateType) return;
          const year = val.getFullYear();
          const month = String(val.getMonth() + 1).padStart(2, '0');
          const day = String(val.getDate()).padStart(2, '0');
          setDateRange({ ...dateRange, [activeDateType]: `${year}-${month}-${day}` });
        }}
      />
    </div>
  );
};

export default SearchPage;
