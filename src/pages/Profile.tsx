import React, { useState, useRef } from 'react';
import { User, Calendar, Download, Upload, Trash2, Settings, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { storageManager } from '../services/storage';
import Card from '../components/ui/Card';
import { useToast } from '../context/ToastContext';
import { Dialog } from 'antd-mobile';

const Profile: React.FC = () => {
  const { state } = useApp();
  const { success, error, warning } = useToast();
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const handleExportData = async () => {
    try {
      setIsExporting(true);
      const jsonData = await storageManager.exportAllData();
      const fileName = `记账数据_${new Date().toISOString().split('T')[0]}.json`;
      
      // @ts-ignore
      if (window.plus) {
        // @ts-ignore
        const plus = window.plus;
        // 只支持 Android 10+
        if (plus.os.name === 'Android') {
           try {
             // 申请存储权限
             await new Promise<void>((resolve, reject) => {
               plus.android.requestPermissions(
                 ["android.permission.READ_EXTERNAL_STORAGE", "android.permission.WRITE_EXTERNAL_STORAGE"],
                 (e: any) => {
                   if (e.deniedAlways.length > 0 || e.deniedPresent.length > 0) {
                     reject(new Error('需要存储权限才能导出数据，请在设置中开启'));
                   } else {
                     resolve();
                   }
                 },
                 (e: any) => {
                   console.warn('Permission request failed', e);
                   resolve(); // 忽略错误，尝试继续
                 }
               );
             });

             const main = plus.android.runtimeMainActivity();
             const contentResolver = plus.android.invoke(main, "getContentResolver");
             const ContentValues = plus.android.importClass("android.content.ContentValues");
             const MediaStoreDownloads = plus.android.importClass("android.provider.MediaStore$Downloads");
             const Environment = plus.android.importClass("android.os.Environment");
             const MediaStoreMediaColumns = plus.android.importClass("android.provider.MediaStore$MediaColumns");
             
             const values = new ContentValues();
             values.put(MediaStoreMediaColumns.DISPLAY_NAME, fileName);
             values.put(MediaStoreMediaColumns.MIME_TYPE, "application/json");
             values.put(MediaStoreMediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
             
             const uri = plus.android.invoke(contentResolver, "insert", MediaStoreDownloads.EXTERNAL_CONTENT_URI, values);
             
             if (uri) {
               const outputStream = plus.android.invoke(contentResolver, "openOutputStream", uri);
               const String = plus.android.importClass("java.lang.String");
               const javaString = new String(jsonData);
               const bytes = javaString.getBytes();
               plus.android.invoke(outputStream, "write", bytes);
               plus.android.invoke(outputStream, "close");
               
               success('导出成功！');
               Dialog.alert({
                 content: `文件已保存至系统【下载】目录\n文件名: ${fileName}`,
               });
             } else {
               throw new Error('无法创建媒体库文件');
             }
           } catch (e: any) {
             console.error('Android Export Error:', e);
             error('导出失败: ' + e.message);
           }
        } else {
           error('当前设备不支持导出，仅支持 Android 设备');
        }
      } else {
        // Web 环境导出
        const blob = new Blob([jsonData], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        success('数据导出成功！');
      }
    } catch (err) {
      console.error('导出失败:', err);
      error('数据导出失败，请重试');
    } finally {
      setIsExporting(false);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const processImport = async (text: string) => {
    try {
      setIsImporting(true);
      const result = await storageManager.importFromJSON(text);
      
      if (result) {
        success('数据导入成功！页面即将刷新...');
        setTimeout(() => window.location.reload(), 1500);
      } else {
        error('数据导入失败，请检查文件格式');
      }
    } catch (err) {
      console.error('导入失败:', err);
      error('数据导入失败，请检查文件格式');
    } finally {
      setIsImporting(false);
    }
  };

  const handleImportClick = () => {
    // Android 10+ 及其他环境均使用系统文件选择器
    fileInputRef.current?.click();
  };

  const handleWebImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    // 检查文件名后缀
    if (!file.name.toLowerCase().endsWith('.json')) {
      error('请选择 JSON 格式的备份文件');
      event.target.value = '';
      return;
    }
    
    try {
      const text = await file.text();
      await processImport(text);
    } catch (err) {
       console.error('读取文件失败', err);
       error('读取文件失败');
    }
    event.target.value = '';
  };

  const handleClearData = async () => {
    const result = await Dialog.confirm({
      content: '确定要清空所有数据吗？此操作不可恢复！',
    });
    
    if (result) {
      const secondResult = await Dialog.confirm({
        content: '再次确认：真的要清空所有数据吗？',
      });
      
      if (secondResult) {
        storageManager.clearAllData().then(() => {
          success('数据已清空，页面即将刷新...');
          setTimeout(() => window.location.reload(), 1500);
        }).catch(err => {
          console.error('清空数据失败:', err);
          error('清空数据失败，请重试');
        });
      }
    }
  };

  const getUniqueDates = () => {
    const dates = new Set(state.bills.map(bill => bill.billDate));
    return dates.size;
  };

  const getTotalExpense = () => {
    return state.bills.reduce((total, bill) => total + bill.amount, 0);
  };

  const formatCurrency = (amount: number) => {
    return `¥${amount.toFixed(2)}`;
  };

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* 头部 */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-200/50">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">我的</h1>
        </div>
      </header>

      {/* 主要内容 */}
      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* 个人信息卡片 */}
        <Card className="p-6">
          <div className="flex items-center space-x-5 mb-8">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center shadow-inner">
              <User size={40} className="text-green-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                {state.userSettings?.username || '未设置用户名'}
              </h2>
              <div className="flex items-center mt-1 text-gray-500 text-sm font-medium">
                <Calendar size={14} className="mr-1.5" />
                <span>已坚持记账 {getUniqueDates()} 天</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-2xl">
              <div className="text-2xl font-bold text-gray-900">{state.bills.length}</div>
              <div className="text-xs font-medium text-gray-500 mt-1 uppercase tracking-wide">总账单数</div>
            </div>
            <div className="text-center p-4 bg-gray-50 rounded-2xl">
              <div className="text-2xl font-bold text-gray-900">{formatCurrency(getTotalExpense())}</div>
              <div className="text-xs font-medium text-gray-500 mt-1 uppercase tracking-wide">总支出</div>
            </div>
          </div>
        </Card>

        {/* 设置选项 */}
        <Card className="overflow-hidden">
          <div className="divide-y divide-gray-100">
            <Link
              to="/settings"
              className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors group"
            >
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 group-hover:bg-green-100 group-hover:text-green-600 transition-colors">
                  <Settings size={20} />
                </div>
                <span className="font-medium text-gray-900">设置</span>
              </div>
              <ChevronRight size={20} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
            </Link>
          </div>
        </Card>

        {/* 数据管理 */}
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
            <h3 className="font-semibold text-gray-900 text-sm">数据管理</h3>
          </div>
          
          <div className="divide-y divide-gray-100">
            {/* 数据导出 */}
            <button
              onClick={handleExportData}
              disabled={isExporting}
              className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors disabled:opacity-50 group text-left"
            >
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-100 transition-colors">
                  <Download size={20} />
                </div>
                <div>
                  <div className="font-medium text-gray-900">导出数据</div>
                  <div className="text-xs text-gray-500 mt-0.5">将数据导出为JSON文件</div>
                </div>
              </div>
              {isExporting ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-gray-300 border-t-green-600"></div>
              ) : (
                <ChevronRight size={20} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
              )}
            </button>

            {/* 数据导入 */}
            <button
              onClick={handleImportClick}
              disabled={isImporting}
              className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-colors group text-left"
            >
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-600 group-hover:bg-orange-100 transition-colors">
                  <Upload size={20} />
                </div>
                <div>
                  <div className="font-medium text-gray-900">导入数据</div>
                  <div className="text-xs text-gray-500 mt-0.5">从JSON文件导入数据</div>
                </div>
              </div>
              {isImporting ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-gray-300 border-t-green-600"></div>
              ) : (
                <ChevronRight size={20} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
              )}
            </button>
            <input
        ref={fileInputRef}
        type="file"
        accept="*/*"
        onChange={handleWebImport}
        className="hidden"
        disabled={isImporting}
      />

            {/* 清空数据 */}
            <button
              onClick={handleClearData}
              className="w-full flex items-center justify-between p-4 hover:bg-red-50 transition-colors text-left group"
            >
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-600 group-hover:bg-red-100 transition-colors">
                  <Trash2 size={20} />
                </div>
                <div>
                  <div className="font-medium text-red-600">清空数据</div>
                  <div className="text-xs text-red-400/80 mt-0.5">删除所有记账数据</div>
                </div>
              </div>
              <ChevronRight size={20} className="text-red-300 group-hover:text-red-500 transition-colors" />
            </button>
          </div>
        </Card>

        {/* 关于应用 */}
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
            <h3 className="font-semibold text-gray-900 text-sm">关于应用</h3>
          </div>
          <div className="p-4 space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600 font-medium">版本</span>
              <span className="text-gray-900 font-semibold bg-gray-100 px-2 py-0.5 rounded">1.0.0</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600 font-medium">数据存储</span>
              <span className="text-gray-900">本地存储 (IndexedDB)</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600 font-medium">最后更新</span>
              <span className="text-gray-900">
                {state.bills.length > 0
                  ? new Date(Math.max(...state.bills.map(b => new Date(b.updatedAt).getTime()))).toLocaleDateString('zh-CN')
                  : '暂无数据'}
              </span>
            </div>
          </div>
        </Card>
      </main>
    </div>
  );
};

export default Profile;
