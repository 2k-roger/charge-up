import React, { useEffect, useState, useMemo } from 'react';
import { Save, ChevronDown } from 'lucide-react';
import { Bill } from '../types';
import { useApp } from '../context/AppContext';
import Modal from './ui/Modal';
import Button from './ui/Button';
import Input from './ui/Input';
import { useToast } from '../context/ToastContext';
import { DatePicker, Popup, SearchBar, List, Picker } from 'antd-mobile';
import CategoryIcon from './ui/CategoryIcon';
import dayjs from 'dayjs';

interface EditBillModalProps {
  bill: Bill | null;
  onClose: () => void;
}

const EditBillModal: React.FC<EditBillModalProps> = ({ bill, onClose }) => {
  const { updateBill, state } = useApp();
  const { success, error } = useToast();
  const [form, setForm] = useState<Bill | null>(bill);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Mobile interaction states
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [categoryPickerVisible, setCategoryPickerVisible] = useState(false);
  const [categorySearchText, setCategorySearchText] = useState('');
  const [timePeriodPickerVisible, setTimePeriodPickerVisible] = useState(false);

  useEffect(() => {
    setForm(bill);
  }, [bill]);

  const filteredCategories = useMemo(() => {
    if (!categorySearchText) return state.categories;
    return state.categories.filter(c => 
      c.name.toLowerCase().includes(categorySearchText.toLowerCase())
    );
  }, [state.categories, categorySearchText]);

  const timePeriods = ['上午','中午','下午','晚上'];
  const timePeriodColumns = [timePeriods.map(p => ({ label: p, value: p }))];

  if (!bill || !form) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    try {
      await updateBill({ ...form, updatedAt: new Date().toISOString() });
      onClose();
      success('账单更新成功');
    } catch (err) {
      console.error('更新账单失败', err);
      error('更新失败，请重试');
    } finally {
      setIsProcessing(false);
    }
  };

  const footer = (
    <Button
      form="edit-bill-form"
      type="submit"
      disabled={isProcessing}
      isLoading={isProcessing}
      className="w-full"
      icon={<Save size={20} />}
    >
      保存
    </Button>
  );

  const getDisplayDescription = (desc: string) => {
    if (desc && desc.startsWith('PERIODIC:')) {
      const parts = desc.split('#');
      return parts.length > 1 ? parts.slice(1).join('#') : '';
    }
    return desc;
  };

  const getPrefix = (desc: string) => {
    if (desc && desc.startsWith('PERIODIC:')) {
      const parts = desc.split('#');
      return parts.length > 1 ? parts[0] + '#' : '';
    }
    return '';
  };

  return (
    <Modal
      isOpen={!!bill}
      onClose={onClose}
      title="编辑账单"
      footer={footer}
    >
      <form id="edit-bill-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="金额 (元)"
          type="number"
          value={form.amount}
          onChange={(e) => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })}
          step="0.01"
          min="0"
        />

        <div onClick={() => setCategoryPickerVisible(true)}>
          <Input
            label="类别"
            value={form.category}
            readOnly
            icon={<ChevronDown size={16} className="text-gray-400" />}
            className="cursor-pointer"
          />
        </div>

        <div onClick={() => setDatePickerVisible(true)}>
          <Input
            label="日期"
            value={form.billDate}
            readOnly
            icon={<ChevronDown size={16} className="text-gray-400" />}
            className="cursor-pointer"
          />
        </div>

        <div onClick={() => setTimePeriodPickerVisible(true)}>
          <Input
            label="时间段"
            value={form.timePeriod || '无'}
            readOnly
            icon={<ChevronDown size={16} className="text-gray-400" />}
            className="cursor-pointer"
          />
        </div>

        <Input
          label="描述"
          type="text"
          value={getDisplayDescription(form.description)}
          onChange={(e) => {
            const prefix = getPrefix(form.description);
            setForm({ ...form, description: prefix + e.target.value });
          }}
        />
      </form>
      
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
                    setForm({ ...form, category: category.name });
                    setCategoryPickerVisible(false);
                  }}
                  arrow={false}
                  extra={form.category === category.name ? <span className="text-green-500">✓</span> : null}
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
        defaultValue={new Date(form.billDate)}
        onConfirm={val => {
          const year = val.getFullYear();
          const month = String(val.getMonth() + 1).padStart(2, '0');
          const day = String(val.getDate()).padStart(2, '0');
          setForm({ ...form, billDate: `${year}-${month}-${day}` });
        }}
      />

      {/* Time Period Picker */}
      <Picker
        columns={timePeriodColumns}
        visible={timePeriodPickerVisible}
        onClose={() => setTimePeriodPickerVisible(false)}
        value={[form.timePeriod || '']}
        onConfirm={(val) => {
          setForm({ ...form, timePeriod: val[0] ? String(val[0]) : undefined });
        }}
      />
    </Modal>
  );
};

export default EditBillModal;
