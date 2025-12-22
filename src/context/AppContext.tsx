import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { Bill, Budget, Category, UserSettings } from '../types';
import { storageManager } from '../services/storage';

// 应用状态接口
interface AppState {
  userSettings: UserSettings | null;
  bills: Bill[];
  budgets: Budget[];
  categories: Category[];
  isLoading: boolean;
  error: string | null;
}

// 应用动作类型
export type AppAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_USER_SETTINGS'; payload: UserSettings }
  | { type: 'SET_BILLS'; payload: Bill[] }
  | { type: 'ADD_BILL'; payload: Bill }
  | { type: 'UPDATE_BILL'; payload: Bill }
  | { type: 'DELETE_BILL'; payload: string } // bill id
  | { type: 'SET_BUDGETS'; payload: Budget[] }
  | { type: 'UPDATE_BUDGET'; payload: Budget }
  | { type: 'SET_CATEGORIES'; payload: Category[] };

// 初始状态
const initialState: AppState = {
  userSettings: null,
  bills: [],
  budgets: [],
  categories: [],
  isLoading: false,
  error: null,
};

// Reducer函数
const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    
    case 'SET_USER_SETTINGS':
      return { ...state, userSettings: action.payload };
    
    case 'SET_BILLS':
      return { ...state, bills: action.payload };
    
    case 'ADD_BILL':
      return { ...state, bills: [action.payload, ...state.bills] };
    
    case 'UPDATE_BILL':
      return {
        ...state,
        bills: state.bills.map(bill =>
          bill.id === action.payload.id ? action.payload : bill
        ),
      };
    
    case 'DELETE_BILL':
      return {
        ...state,
        bills: state.bills.filter(bill => bill.id !== action.payload),
      };
    
    case 'SET_BUDGETS':
      return { ...state, budgets: action.payload };

    case 'UPDATE_BUDGET':
      const existingBudgetIndex = state.budgets.findIndex(
        b => b.year === action.payload.year && b.month === action.payload.month
      );
      if (existingBudgetIndex >= 0) {
        const newBudgets = [...state.budgets];
        newBudgets[existingBudgetIndex] = action.payload;
        return { ...state, budgets: newBudgets };
      } else {
        return { ...state, budgets: [...state.budgets, action.payload] };
      }
    
    case 'SET_CATEGORIES':
      return { ...state, categories: action.payload };
    
    default:
      return state;
  }
};

// Context接口
interface AppContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  // 业务方法
  initializeApp: () => Promise<void>;
  saveUserSettings: (settings: UserSettings) => Promise<void>;
  saveBudget: (budget: Budget) => Promise<void>;
  addBill: (bill: Bill) => Promise<void>;
  updateBill: (bill: Bill) => Promise<void>;
  deleteBill: (id: string) => Promise<void>;
  loadBills: () => Promise<void>;
  loadBudgets: () => Promise<void>;
  loadCategories: () => Promise<void>;
}

// 创建Context
const AppContext = createContext<AppContextType | undefined>(undefined);

// 自定义Hook
export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

// Provider组件
export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // 初始化应用
  const initializeApp = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      // 初始化数据库
      await storageManager.initializeDatabase();
      
      // 加载用户设置
      const userSettings = await storageManager.getUserSettings();
      if (userSettings) {
        dispatch({ type: 'SET_USER_SETTINGS', payload: userSettings });
      }
      
      // 加载分类数据
      await loadCategories();
      
      // 加载账单数据
      await loadBills();

      // 加载预算数据
      await loadBudgets();

      // 周期记账：生成当前月份的分期账单（若未生成）
      const now = new Date();
      await storageManager.ensurePeriodicBillsForMonth(now.getFullYear(), now.getMonth() + 1);
      await loadBills();
      
      dispatch({ type: 'SET_ERROR', payload: null });
    } catch (error) {
      console.error('Failed to initialize app:', error);
      dispatch({ type: 'SET_ERROR', payload: '应用初始化失败' });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  // 保存用户设置
  const saveUserSettings = async (settings: UserSettings) => {
    try {
      await storageManager.saveUserSettings(settings);
      dispatch({ type: 'SET_USER_SETTINGS', payload: settings });
    } catch (error) {
      console.error('Failed to save user settings:', error);
      dispatch({ type: 'SET_ERROR', payload: '保存用户设置失败' });
    }
  };

  // 保存预算
  const saveBudget = async (budget: Budget) => {
    try {
      // 检查是否存在同月预算，如果存在则使用现有ID
      const existing = await storageManager.getBudget(budget.year, budget.month);
      const budgetToSave = existing ? { ...budget, id: existing.id } : budget;
      
      await storageManager.saveBudget(budgetToSave);
      dispatch({ type: 'UPDATE_BUDGET', payload: budgetToSave });
    } catch (error) {
      console.error('Failed to save budget:', error);
      dispatch({ type: 'SET_ERROR', payload: '保存预算失败' });
      throw error;
    }
  };

  // 添加账单
  const addBill = async (bill: Bill) => {
    try {
      await storageManager.saveBill(bill);
      dispatch({ type: 'ADD_BILL', payload: bill });
    } catch (error) {
      console.error('Failed to add bill:', error);
      dispatch({ type: 'SET_ERROR', payload: '添加账单失败' });
    }
  };

  // 更新账单
  const updateBill = async (bill: Bill) => {
    try {
      await storageManager.updateBill(bill.id, bill);
      dispatch({ type: 'UPDATE_BILL', payload: bill });
    } catch (error) {
      console.error('Failed to update bill:', error);
      dispatch({ type: 'SET_ERROR', payload: '更新账单失败' });
    }
  };

  // 删除账单
  const deleteBill = async (id: string) => {
    try {
      await storageManager.deleteBill(id);
      dispatch({ type: 'DELETE_BILL', payload: id });
    } catch (error) {
      console.error('Failed to delete bill:', error);
      dispatch({ type: 'SET_ERROR', payload: '删除账单失败' });
    }
  };

  // 加载账单
  const loadBills = async () => {
    try {
      const bills = await storageManager.getBills();
      dispatch({ type: 'SET_BILLS', payload: bills });
    } catch (error) {
      console.error('Failed to load bills:', error);
      dispatch({ type: 'SET_ERROR', payload: '加载账单失败' });
    }
  };

  // 加载预算
  const loadBudgets = async () => {
    try {
      // 获取当前年份的预算，或者所有预算
      // 暂时获取所有预算
      const budgets = await storageManager.getAllBudgets();
      dispatch({ type: 'SET_BUDGETS', payload: budgets });
    } catch (error) {
      console.error('Failed to load budgets:', error);
      dispatch({ type: 'SET_ERROR', payload: '加载预算失败' });
    }
  };

  // 加载分类
  const loadCategories = async () => {
    try {
      const categories = await storageManager.getCategories();
      dispatch({ type: 'SET_CATEGORIES', payload: categories });
    } catch (error) {
      console.error('Failed to load categories:', error);
      dispatch({ type: 'SET_ERROR', payload: '加载分类失败' });
    }
  };

  // 初始化应用
  useEffect(() => {
    initializeApp();
  }, []);

  const contextValue: AppContextType = {
    state,
    dispatch,
    initializeApp,
    saveUserSettings,
    saveBudget,
    addBill,
    updateBill,
    deleteBill,
    loadBills,
    loadBudgets,
    loadCategories,
  };

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};
