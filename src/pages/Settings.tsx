import React, { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, Save, Plus, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { storageManager } from '../services/storage';
import { Budget, PeriodicBill } from '../types';
import { DEFAULT_MODEL_ID } from '../services/ai';
import { v4 as uuidv4 } from 'uuid';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import { useToast } from '../context/ToastContext';
import CategoryIcon from '../components/ui/CategoryIcon';
import { DatePicker, Popup, SearchBar, List } from 'antd-mobile';
import dayjs from 'dayjs';

const Settings: React.FC = () => {
  const { state, saveUserSettings, loadBills, saveBudget } = useApp();
  const { success, error } = useToast();
  const [monthlyBudget, setMonthlyBudget] = useState(2000);
  const [username, setUsername] = useState('');
  const [showPeriodicForm, setShowPeriodicForm] = useState(false);
  const [periodicBills, setPeriodicBills] = useState<PeriodicBill[]>([]);
  const [arkApiKey, setArkApiKey] = useState('');
  const [arkModelId, setArkModelId] = useState('');
  
  // DatePicker & CategoryPicker state
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [categorySearchText, setCategorySearchText] = useState('');

  // 周期记账表单状态
  const [periodicForm, setPeriodicForm] = useState({
    totalAmount: '',
    category: '食品餐饮',
    startDate: new Date().toISOString().split('T')[0],
    months: '3',
    description: ''
  });

  // Filter categories based on search
  const filteredCategories = useMemo(() => {
    if (!categorySearchText) return state.categories;
    return state.categories.filter(c => 
      c.name.toLowerCase().includes(categorySearchText.toLowerCase())
    );
  }, [state.categories, categorySearchText]);

  // 加载用户设置
  useEffect(() => {
    const loadSettings = async () => {
      const settings = await storageManager.getUserSettings();
      if (settings) {
        setUsername(settings.username);
      }
      
      // 加载当前月份预算
      const now = new Date();
      const budget = await storageManager.getBudget(now.getFullYear(), now.getMonth() + 1);
      if (budget) {
        setMonthlyBudget(budget.monthlyAmount);
      }
      
      // 加载周期记账
      const periodic = await storageManager.getActivePeriodicBills();
      setPeriodicBills(periodic);

      const key = await storageManager.getArkApiKey();
      if (key) setArkApiKey(key);

      const modelId = await storageManager.getArkModelId();
      if (modelId) {
        setArkModelId(modelId);
      } else {
        setArkModelId(DEFAULT_MODEL_ID);
      }
    };
    
    loadSettings();
  }, []);

  const handleSaveUsername = async () => {
    if (!username.trim()) {
      alert('请输入用户名');
      return;
    }

    try {
      const settings = {
        username: username.trim(),
        accountingStartDate: new Date().toISOString(),
        createdAt: state.userSettings?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      await saveUserSettings(settings);
      success('用户名保存成功！');
    } catch (err) {
      console.error('保存用户名失败:', err);
      error('保存失败，请重试');
    }
  };

  const handleSaveBudget = async () => {
    if (monthlyBudget <= 0) {
      error('请输入有效的预算金额');
      return;
    }

    try {
      const now = new Date();
      const budget: Budget = {
        id: uuidv4(),
        monthlyAmount: monthlyBudget,
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        createdAt: new Date().toISOString()
      };
      
      await saveBudget(budget);
      success('月度预算保存成功！');
    } catch (err) {
      console.error('保存预算失败:', err);
      error('保存失败，请重试');
    }
  };

  const handleAddPeriodicBill = async () => {
    if (!periodicForm.totalAmount || parseFloat(periodicForm.totalAmount) <= 0) {
      error('请输入有效的总金额');
      return;
    }

    if (parseInt(periodicForm.months) <= 0 || parseInt(periodicForm.months) > 60) {
      error('分期月数必须在1-60个月之间');
      return;
    }

    try {
      const periodicBill: PeriodicBill = {
        id: uuidv4(),
        totalAmount: parseFloat(periodicForm.totalAmount),
        category: periodicForm.category,
        startDate: periodicForm.startDate,
        months: parseInt(periodicForm.months),
        description: periodicForm.description,
        isActive: true,
        createdAt: new Date().toISOString()
      };
      
      await storageManager.savePeriodicBill(periodicBill);
      const start = new Date(periodicForm.startDate);
      await storageManager.ensurePeriodicBillsForMonth(start.getFullYear(), start.getMonth() + 1);
      
      // 刷新全局账单数据
      await loadBills();
      
      // 重置表单
      setPeriodicForm({
        totalAmount: '',
        category: '食品餐饮',
        startDate: new Date().toISOString().split('T')[0],
        months: '3',
        description: ''
      });
      
      // 重新加载周期记账列表
      const updated = await storageManager.getActivePeriodicBills();
      setPeriodicBills(updated);
      
      setShowPeriodicForm(false);
      success('周期记账设置成功！');
    } catch (err) {
      console.error('添加周期记账失败:', err);
      error('添加失败，请重试');
    }
  };

  const formatCurrency = (amount: number) => {
    return `¥${amount.toFixed(2)}`;
  };

  const getCategoryByName = (categoryName: string) => {
    return state.categories.find(cat => cat.name === categoryName);
  };

  const handleSaveArkSettings = async () => {
    const trimmedKey = arkApiKey.trim();
    const trimmedModelId = arkModelId.trim();

    // 1. 优先保存 Model ID
    try {
      await storageManager.saveArkModelId(trimmedModelId);
    } catch (e) {
      console.error('Failed to save model ID', e);
      error('Model ID 保存失败');
      return;
    }

    // 2. 校验并保存 API Key
    if (trimmedKey !== '' && (trimmedKey.length < 20 || trimmedKey.includes(' '))) {
      error('Model ID 已保存，但 API Key 格式错误');
      return;
    }

    try {
      await storageManager.saveArkApiKey(trimmedKey);
      success('AI 设置已保存');
    } catch (e) {
      console.error('Failed to save API Key', e);
      error('Model ID 已保存，但 API Key 保存失败');
    }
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
            <h1 className="text-xl font-bold text-gray-900 ml-2">设置</h1>
          </div>
        </div>
      </header>

      {/* 主要内容 */}
      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* 用户名设置 */}
        <Card className="p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">个人信息</h2>
          
          <div className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="flex-1 w-full">
              <Input
                label="用户名"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="请输入您的用户名"
              />
            </div>
            <Button
              onClick={handleSaveUsername}
              icon={<Save size={18} />}
              className="w-full sm:w-auto"
            >
              保存
            </Button>
          </div>
        </Card>

        {/* 预算设置 */}
        <Card className="p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">预算管理</h2>
          
          <div className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="flex-1 w-full">
              <Input
                label="本月预算 (元)"
                type="number"
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(parseFloat(e.target.value) || 0)}
                min="0"
                step="0.01"
              />
            </div>
            <Button
              onClick={handleSaveBudget}
              disabled={monthlyBudget <= 0}
              icon={<Save size={18} />}
              className="w-full sm:w-auto"
            >
              保存
            </Button>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            设置本月消费预算，帮助您更好地控制支出
          </p>
        </Card>

        {/* AI解析设置 */}
        <Card className="p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">AI解析设置</h2>
          <div className="flex flex-col gap-4">
            <div className="w-full">
              <Input
                label="Ark API Key"
                type="text"
                value={arkApiKey}
                onChange={(e) => setArkApiKey(e.target.value)}
                placeholder="请输入 Doubao Ark 平台的 API Key"
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-4 items-end">
              <div className="flex-1 w-full">
                <Input
                  label="Model ID"
                  type="text"
                  value={arkModelId}
                  onChange={(e) => setArkModelId(e.target.value)}
                  placeholder="doubao-seed-1-6-lite-251015"
                />
              </div>
              <Button
                onClick={handleSaveArkSettings}
                className="w-full sm:w-auto"
              >
                保存
              </Button>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            使用 Doubao-Seed-1.6 模型进行解析，需在火山方舟控制台获取 API Key。
            <br />
            默认 Model ID: doubao-seed-1-6-lite-251015
          </p>
        </Card>

        {/* 周期记账 */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold text-gray-900">周期记账</h2>
            <Button
              variant={showPeriodicForm ? "secondary" : "primary"}
              onClick={() => setShowPeriodicForm(!showPeriodicForm)}
              icon={<Plus size={18} />}
              size="sm"
            >
              {showPeriodicForm ? "取消添加" : "添加"}
            </Button>
          </div>

          {/* 周期记账表单 */}
          {showPeriodicForm && (
            <div className="mb-8 p-5 bg-gray-50/50 border border-gray-100 rounded-2xl animate-fadeIn">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="总金额 (元)"
                  type="number"
                  value={periodicForm.totalAmount}
                  onChange={(e) => setPeriodicForm({...periodicForm, totalAmount: e.target.value})}
                  placeholder="请输入总金额"
                />
                
                <div onClick={() => setCategoryPickerVisible(true)}>
                  <Input
                    label="类别"
                    value={periodicForm.category}
                    readOnly
                    icon={<ChevronDown size={16} className="text-gray-400" />}
                    className="cursor-pointer"
                  />
                </div>
                
                <div onClick={() => setDatePickerVisible(true)}>
                  <Input
                    label="开始日期"
                    value={periodicForm.startDate}
                    readOnly
                    icon={<ChevronDown size={16} className="text-gray-400" />}
                    className="cursor-pointer"
                  />
                </div>
                
                <Input
                  label="分期月数"
                  type="number"
                  value={periodicForm.months}
                  onChange={(e) => setPeriodicForm({...periodicForm, months: e.target.value})}
                  min="1"
                  max="60"
                />
                
                <div className="md:col-span-2">
                  <Input
                    label="描述 (可选)"
                    type="text"
                    value={periodicForm.description}
                    onChange={(e) => setPeriodicForm({...periodicForm, description: e.target.value})}
                    placeholder="请输入描述信息"
                  />
                </div>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <Button
                  variant="secondary"
                  onClick={() => setShowPeriodicForm(false)}
                >
                  取消
                </Button>
                <Button
                  onClick={handleAddPeriodicBill}
                  disabled={!periodicForm.totalAmount || parseFloat(periodicForm.totalAmount) <= 0}
                >
                  确定添加
                </Button>
              </div>
            </div>
          )}

          {/* 周期记账列表 */}
          <div className="space-y-4">
            {periodicBills.length === 0 ? (
              <div className="text-center py-12 text-gray-400 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                暂无周期记账设置
              </div>
            ) : (
              periodicBills.map((bill) => {
                const category = getCategoryByName(bill.category);
                const monthlyAmount = bill.totalAmount / bill.months;
                
                return (
                  <div key={bill.id} className="p-4 border border-gray-100 rounded-2xl hover:shadow-sm transition-shadow bg-gray-50/30">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <CategoryIcon 
                          categoryName={bill.category} 
                          size={24}
                        />
                        <div>
                          <div className="font-bold text-gray-900">{bill.category}</div>
                          <div className="text-xs text-gray-500 mt-0.5">
                            {new Date(bill.startDate).toLocaleDateString('zh-CN')} 开始
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-gray-900 text-lg">
                          {formatCurrency(bill.totalAmount)}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5 bg-gray-100 px-2 py-0.5 rounded-full inline-block">
                          分 {bill.months} 期
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-4 text-sm pt-4 border-t border-gray-100">
                      <div>
                        <div className="text-gray-400 text-xs mb-1">每月摊销</div>
                        <div className="font-semibold text-gray-900">{formatCurrency(monthlyAmount)}</div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-xs mb-1">开始日期</div>
                        <div className="font-semibold text-gray-900">
                          {new Date(bill.startDate).toLocaleDateString('zh-CN')}
                        </div>
                      </div>
                      <div>
                        <div className="text-gray-400 text-xs mb-1">状态</div>
                        <div className="font-semibold text-green-600">进行中</div>
                      </div>
                    </div>
                    
                    {bill.description && (
                      <div className="mt-3 p-2.5 bg-gray-100 rounded-lg text-xs text-gray-600">
                        {bill.description}
                      </div>
                    )}
                  </div>
                );
              })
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
              {filteredCategories.map(category => (
                <List.Item
                  key={category.id}
                  prefix={<CategoryIcon categoryName={category.name} size={24} />}
                  onClick={() => {
                    setPeriodicForm({ ...periodicForm, category: category.name });
                    setCategoryPickerVisible(false);
                  }}
                  arrow={false}
                  extra={periodicForm.category === category.name ? <span className="text-green-500">✓</span> : null}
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
        visible={datePickerVisible}
        onClose={() => setDatePickerVisible(false)}
        defaultValue={new Date(periodicForm.startDate)}
        onConfirm={val => {
          // Format date to YYYY-MM-DD
          const year = val.getFullYear();
          const month = String(val.getMonth() + 1).padStart(2, '0');
          const day = String(val.getDate()).padStart(2, '0');
          setPeriodicForm({ ...periodicForm, startDate: `${year}-${month}-${day}` });
        }}
      />
    </div>
  );
};

export default Settings;
