import React from 'react';
import { Trash2, Edit3 } from 'lucide-react';
import { Bill, Category } from '../types';
import CategoryIcon from './ui/CategoryIcon';

interface BillItemProps {
  bill: Bill;
  category: Category | undefined;
  onEdit: (bill: Bill) => void;
  onDelete: (id: string) => void;
}

const BillItem: React.FC<BillItemProps> = ({ bill, category, onEdit, onDelete }) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
  };

  const formatDescription = (desc: string) => {
    if (!desc) return null;

    if (desc.startsWith('PERIODIC:')) {
      const parts = desc.split('#');
      // 如果没有描述部分（即只有 ID），则不显示
      if (parts.length <= 1) return null;
      
      const displayText = parts[1];
      
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-blue-50 text-blue-600 border border-blue-100 max-w-full">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-400 mr-1.5 flex-shrink-0"></span>
          <span className="truncate">{displayText}</span>
        </span>
      );
    }
    
    return <span className="truncate">{desc}</span>;
  };

  return (
    <div className="group bg-white rounded-2xl p-4 shadow-sm border border-gray-100/50 hover:shadow-md transition-all duration-300 transform hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start space-x-4 flex-1">
          {/* 类别图标 */}
          <CategoryIcon 
            categoryName={category?.name || bill.category} 
            size={24}
          />

          {/* 账单信息 */}
          <div className="flex-1 min-w-0 pt-0.5">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-semibold text-gray-900 truncate pr-2">
                {category?.name || bill.category}
              </h3>
              <span className="text-lg font-bold text-gray-900 tracking-tight whitespace-nowrap">
                -¥{bill.amount.toFixed(2)}
              </span>
            </div>
            
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center text-xs font-medium text-gray-400 space-x-1.5">
                <span>{formatDate(bill.billDate)}</span>
                {bill.timePeriod && (
                  <>
                    <span className="w-0.5 h-0.5 rounded-full bg-gray-300" />
                    <span>{bill.timePeriod}</span>
                  </>
                )}
              </div>
              
              {bill.description && (
                <div className="text-sm text-gray-500 mt-1 flex">
                  {formatDescription(bill.description)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 操作按钮 - On mobile/touch this might need always visible or swipe, 
          but for now we use a nice opacity transition that works on hover/focus */}
      <div className="absolute right-4 bottom-4 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
        <button
          onClick={(e) => { e.stopPropagation(); onEdit(bill); }}
          className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all"
          title="编辑"
        >
          <Edit3 size={16} />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(bill.id); }}
          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
          title="删除"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
};

export default BillItem;
