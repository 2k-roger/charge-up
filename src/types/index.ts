// 用户设置接口
export interface UserSettings {
  username: string;
  accountingStartDate: string;
  createdAt: string;
  updatedAt: string;
}

// 账单数据接口
export interface Bill {
  id: string; // UUID
  amount: number;
  category: string;
  billDate: string; // ISO日期字符串
  timePeriod?: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

// 预算数据接口
export interface Budget {
  id: string; // UUID
  monthlyAmount: number;
  year: number;
  month: number;
  createdAt: string;
}

// 周期记账接口
export interface PeriodicBill {
  id: string; // UUID
  totalAmount: number;
  category: string;
  startDate: string;
  months: number;
  description: string;
  isActive: boolean;
  createdAt: string;
}

// 分类数据接口
export interface Category {
  id: string; // UUID
  name: string;
  icon: string;
  color: string;
  sortOrder: number;
}

// 自然语言处理结果接口
export interface NLPResult {
  date: Date;
  timePeriod?: string;
  amount: number;
  category: string;
  description: string;
}

// 本地存储键名
export const STORAGE_KEYS = {
  USER_SETTINGS: 'accounting_user_settings',
  BILLS: 'accounting_bills',
  BUDGETS: 'accounting_budgets',
  PERIODIC_BILLS: 'accounting_periodic_bills',
  CATEGORIES: 'accounting_categories'
} as const;

// 预定义分类数据
export const DEFAULT_CATEGORIES: Category[] = [
  { id: '1', name: '食品餐饮', icon: '🍽️', color: '#FF6B6B', sortOrder: 1 },
  { id: '2', name: '出行交通', icon: '🚗', color: '#4ECDC4', sortOrder: 2 },
  { id: '3', name: '购物消费', icon: '🛍️', color: '#45B7D1', sortOrder: 3 },
  { id: '4', name: '人情往来', icon: '🎁', color: '#96CEB4', sortOrder: 4 },
  { id: '5', name: '生活缴费', icon: '💡', color: '#FFEAA7', sortOrder: 5 },
  { id: '6', name: '健康医疗', icon: '🏥', color: '#DDA0DD', sortOrder: 6 },
  { id: '7', name: '文化教育', icon: '📚', color: '#74B9FF', sortOrder: 7 },
  { id: '8', name: '休闲娱乐', icon: '🎮', color: '#FD79A8', sortOrder: 8 },
  { id: '9', name: '家居生活', icon: '🏠', color: '#FDCB6E', sortOrder: 9 }
];