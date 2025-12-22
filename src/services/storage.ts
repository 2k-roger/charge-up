import Dexie, { Table } from 'dexie';
import { Bill, Budget, Category, PeriodicBill, UserSettings, DEFAULT_CATEGORIES } from '../types';
import CryptoJS from 'crypto-js';

// 数据库配置
const DB_CONFIG = {
  name: 'AccountingApp',
  version: 2,
};

// 数据加密配置
const ENCRYPTION_CONFIG = {
  secretKey: 'accounting-app-secret-key-2024',
  algorithm: 'AES'
};

class AccountingDatabase extends Dexie {
  bills!: Table<Bill>;
  budgets!: Table<Budget>;
  periodicBills!: Table<PeriodicBill>;
  categories!: Table<Category>;

  constructor() {
    super(DB_CONFIG.name);
    
    this.version(1).stores({
      bills: 'id, billDate, category, amount',
      budgets: 'id, year, month, monthlyAmount',
      periodicBills: 'id, isActive, startDate, category',
      categories: 'id, name, sortOrder'
    });
    this.version(2).stores({
      bills: 'id, billDate, category, amount, description, [billDate+description]',
      budgets: 'id, year, month, monthlyAmount, [year+month]',
      periodicBills: 'id, isActive, startDate, category',
      categories: 'id, name, sortOrder'
    });
  }

}

export const db = new AccountingDatabase();

// 本地存储管理器
export class LocalStorageManager {
  private static instance: LocalStorageManager;
  
  private constructor() {}
  
  static getInstance(): LocalStorageManager {
    if (!LocalStorageManager.instance) {
      LocalStorageManager.instance = new LocalStorageManager();
    }
    return LocalStorageManager.instance;
  }

  // 加密数据
  private encrypt(data: string): string {
    return CryptoJS.AES.encrypt(data, ENCRYPTION_CONFIG.secretKey).toString();
  }

  // 解密数据
  private decrypt(encryptedData: string): string {
    const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_CONFIG.secretKey);
    return bytes.toString(CryptoJS.enc.Utf8);
  }
 
  async getArkApiKey(): Promise<string | null> {
    try {
      const encrypted = localStorage.getItem('accounting_ark_api_key');
      if (!encrypted) return null;
      const decrypted = this.decrypt(encrypted);
      return decrypted || null;
    } catch {
      return null;
    }
  }
 
  async saveArkApiKey(key: string): Promise<void> {
    const encrypted = this.encrypt(key);
    localStorage.setItem('accounting_ark_api_key', encrypted);
  }

  async getArkModelId(): Promise<string | null> {
    try {
      return localStorage.getItem('accounting_ark_model_id');
    } catch {
      return null;
    }
  }

  async saveArkModelId(modelId: string): Promise<void> {
    localStorage.setItem('accounting_ark_model_id', modelId);
  }
 
  async appendApiLog(entry: {
    id?: string;
    time: string;
    endpoint: string;
    status: number | null;
    message: string;
    bodySnippet?: string;
  }): Promise<void> {
    const logsRaw = localStorage.getItem('accounting_api_logs');
    const logs = logsRaw ? JSON.parse(logsRaw) : [];
    const record = {
      id: entry.id ?? crypto.randomUUID(),
      time: entry.time,
      endpoint: entry.endpoint,
      status: entry.status,
      message: entry.message,
      bodySnippet: entry.bodySnippet ?? ''
    };
    logs.unshift(record);
    localStorage.setItem('accounting_api_logs', JSON.stringify(logs));
  }
 
  async getApiLogs(): Promise<
    Array<{ id: string; time: string; endpoint: string; status: number | null; message: string; bodySnippet: string }>
  > {
    const logsRaw = localStorage.getItem('accounting_api_logs');
    return logsRaw ? JSON.parse(logsRaw) : [];
  }

  // 初始化数据库
  async initializeDatabase(): Promise<void> {
    try {
      await db.open();
      
      // 检查是否需要初始化分类数据
      const categoryCount = await db.categories.count();
      if (categoryCount === 0) {
        await db.categories.bulkAdd(DEFAULT_CATEGORIES);
      }
      
      console.log('Database initialized successfully');
    } catch (error) {
      console.error('Failed to initialize database:', error);
      throw error;
    }
  }

  // 用户设置相关方法
  async getUserSettings(): Promise<UserSettings | null> {
    try {
      const settings = localStorage.getItem('accounting_user_settings');
      return settings ? JSON.parse(settings) : null;
    } catch (error) {
      console.error('Failed to get user settings:', error);
      return null;
    }
  }

  async saveUserSettings(settings: UserSettings): Promise<void> {
    try {
      localStorage.setItem('accounting_user_settings', JSON.stringify(settings));
    } catch (error) {
      console.error('Failed to save user settings:', error);
      throw error;
    }
  }

  // 账单相关方法
  async saveBill(bill: Bill): Promise<void> {
    try {
      await db.bills.put(bill);
    } catch (error) {
      console.error('Failed to save bill:', error);
      throw error;
    }
  }

  async getBills(filter?: {
    startDate?: string;
    endDate?: string;
    category?: string;
  }): Promise<Bill[]> {
    try {
      let collection = db.bills.orderBy('billDate').reverse();
      
      if (filter?.startDate && filter?.endDate) {
        collection = db.bills
          .where('billDate')
          .between(filter.startDate, filter.endDate)
          .reverse();
      }
      
      if (filter?.category) {
        collection = collection.and(item => item.category === filter.category);
      }
      
      return await collection.toArray();
    } catch (error) {
      console.error('Failed to get bills:', error);
      return [];
    }
  }

  async getBillsByMonth(year: number, month: number): Promise<Bill[]> {
    try {
      const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
      const endDate = new Date(year, month, 0).toISOString().split('T')[0];
      
      return await this.getBills({ startDate, endDate });
    } catch (error) {
      console.error('Failed to get bills by month:', error);
      return [];
    }
  }

  async updateBill(id: string, updates: Partial<Bill>): Promise<void> {
    try {
      await db.bills.update(id, { ...updates, updatedAt: new Date().toISOString() });
    } catch (error) {
      console.error('Failed to update bill:', error);
      throw error;
    }
  }

  async deleteBill(id: string): Promise<void> {
    try {
      await db.bills.delete(id);
    } catch (error) {
      console.error('Failed to delete bill:', error);
      throw error;
    }
  }

  // 预算相关方法
  async getBudget(year: number, month: number): Promise<Budget | null> {
    try {
      return await db.budgets
        .where('[year+month]')
        .equals([year, month])
        .first();
    } catch (error) {
      console.error('Failed to get budget:', error);
      return null;
    }
  }

  async getAllBudgets(): Promise<Budget[]> {
    try {
      return await db.budgets.toArray();
    } catch (error) {
      console.error('Failed to get all budgets:', error);
      return [];
    }
  }

  async saveBudget(budget: Budget): Promise<void> {
    try {
      await db.budgets.put(budget);
    } catch (error) {
      console.error('Failed to save budget:', error);
      throw error;
    }
  }

  // 分类相关方法
  async getCategories(): Promise<Category[]> {
    try {
      return await db.categories.orderBy('sortOrder').toArray();
    } catch (error) {
      console.error('Failed to get categories:', error);
      return DEFAULT_CATEGORIES;
    }
  }

  // 周期记账相关方法
  async getActivePeriodicBills(): Promise<PeriodicBill[]> {
    try {
      return await db.periodicBills
        .filter((pb) => pb.isActive === true)
        .toArray();
    } catch (error) {
      console.error('Failed to get periodic bills:', error);
      return [];
    }
  }

  async savePeriodicBill(periodicBill: PeriodicBill): Promise<void> {
    try {
      await db.periodicBills.put(periodicBill);
    } catch (error) {
      console.error('Failed to save periodic bill:', error);
      throw error;
    }
  }

  // 为指定年月生成周期记账账单（若不存在）
  async ensurePeriodicBillsForMonth(year: number, month: number): Promise<void> {
    try {
      const active = await this.getActivePeriodicBills();
      const day = (dateStr: string) => new Date(dateStr).getDate();
      const monthStr = String(month).padStart(2, '0');

      for (const pb of active) {
        const billDate = `${year}-${monthStr}-${String(day(pb.startDate)).padStart(2, '0')}`;
        
        // 查找是否已存在该周期账单（支持旧格式精确匹配和新格式前缀匹配）
        const existing = await db.bills
          .where('billDate')
          .equals(billDate)
          .filter(b => b.description === `PERIODIC:${pb.id}` || b.description.startsWith(`PERIODIC:${pb.id}#`))
          .first()
          .catch(() => undefined as any);

        if (!existing) {
          // 计算期数
          const start = new Date(pb.startDate);
          const issueIndex = (year - start.getFullYear()) * 12 + (month - (start.getMonth() + 1)) + 1;
          
          const descText = pb.description ? pb.description : '周期账单';
          // 生成新格式描述：PERIODIC:uuid#描述文本 (期数/总期数)
          const newDescription = `PERIODIC:${pb.id}#${descText} (${issueIndex}/${pb.months})`;

          const monthlyAmount = Number((pb.totalAmount / pb.months).toFixed(2));
          const newBill: Bill = {
            id: crypto.randomUUID(),
            amount: monthlyAmount,
            category: pb.category,
            billDate,
            timePeriod: undefined,
            description: newDescription,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          await db.bills.put(newBill);
        }
      }
    } catch (error) {
      console.error('Failed to ensure periodic bills for month:', error);
    }
  }

  // 数据导出相关方法
  async exportAllData(): Promise<string> {
    try {
      const data = {
        userSettings: await this.getUserSettings(),
        bills: await db.bills.toArray(),
        budgets: await db.budgets.toArray(),
        periodicBills: await db.periodicBills.toArray(),
        categories: await db.categories.toArray(),
        exportDate: new Date().toISOString()
      };
      
      return JSON.stringify(data, null, 2);
    } catch (error) {
      console.error('Failed to export data:', error);
      throw error;
    }
  }

  async importFromJSON(jsonData: string): Promise<boolean> {
    try {
      const data = JSON.parse(jsonData);
      
      if (data.userSettings) {
        await this.saveUserSettings(data.userSettings);
      }
      
      if (data.bills && Array.isArray(data.bills)) {
        await db.bills.bulkPut(data.bills);
      }
      
      if (data.budgets && Array.isArray(data.budgets)) {
        await db.budgets.bulkPut(data.budgets);
      }
      
      if (data.periodicBills && Array.isArray(data.periodicBills)) {
        await db.periodicBills.bulkPut(data.periodicBills);
      }
      
      if (data.categories && Array.isArray(data.categories)) {
        await db.categories.bulkPut(data.categories);
      }
      
      return true;
    } catch (error) {
      console.error('Failed to import data:', error);
      return false;
    }
  }

  // 清理所有数据
  async clearAllData(): Promise<void> {
    try {
      await db.bills.clear();
      await db.budgets.clear();
      await db.periodicBills.clear();
      localStorage.removeItem('accounting_user_settings');
      
      // 重新初始化分类数据
      await db.categories.clear();
      await db.categories.bulkAdd(DEFAULT_CATEGORIES);
    } catch (error) {
      console.error('Failed to clear all data:', error);
      throw error;
    }
  }
}

// 创建单例实例
export const storageManager = LocalStorageManager.getInstance();
