import React, { useState, useEffect } from 'react';
import { Plus, Info } from 'lucide-react';
import { Bill, NLPResult } from '../types';
import { nlpEngine } from '../services/nlpEngine';
import { useApp } from '../context/AppContext';
import { v4 as uuidv4 } from 'uuid';
import Modal from './ui/Modal';
import Button from './ui/Button';
import Textarea from './ui/Textarea';
import { useToast } from '../context/ToastContext';
import { storageManager } from '../services/storage';
import { parseBillTextWithDoubao } from '../services/ai';
import { useNavigate } from 'react-router-dom';

interface AddBillModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AddBillModal: React.FC<AddBillModalProps> = ({ isOpen, onClose }) => {
  const { addBill } = useApp();
  const { success, error, warning } = useToast();
  const navigate = useNavigate();
  const [inputText, setInputText] = useState('');
  const [parsedResult, setParsedResult] = useState<NLPResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showExamples, setShowExamples] = useState(false);
  const formatLocalDate = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  // 当输入变化时实时解析
  useEffect(() => {
    if (inputText.trim()) {
      const result = nlpEngine.parseText(inputText);
      setParsedResult(result);
    } else {
      setParsedResult(null);
    }
  }, [inputText]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) {
      warning('请输入有效的记账信息，例如：今天早餐10块');
      return;
    }
    setIsProcessing(true);
    
    try {
      const key = await storageManager.getArkApiKey();
      let finalParsed: NLPResult | null = null;
      if (!key) {
        finalParsed = nlpEngine.parseText(trimmed);
      } else {
        try {
          finalParsed = await parseBillTextWithDoubao(key, trimmed);
        } catch {
          finalParsed = nlpEngine.parseText(trimmed);
        }
      }
      if (!finalParsed) {
        error('解析失败，请检查输入内容');
        return;
      }
      const newBill: Bill = {
        id: uuidv4(),
        amount: finalParsed.amount,
        category: finalParsed.category,
        billDate: formatLocalDate(finalParsed.date),
        timePeriod: finalParsed.timePeriod,
        description: finalParsed.description,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await addBill(newBill);
      
      // 重置表单
      setInputText('');
      setParsedResult(null);
      onClose();
      success('账单添加成功');
    } catch (err) {
      console.error('Failed to add bill:', err);
      error('添加账单失败，请重试');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExampleClick = (example: string) => {
    setInputText(example);
  };

  const footer = (
    <Button
      form="add-bill-form"
      type="submit"
      disabled={isProcessing || !parsedResult}
      isLoading={isProcessing}
      className="w-full"
      icon={<Plus size={20} />}
    >
      添加账单
    </Button>
  );

  const examples = nlpEngine.getExamples();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="添加账单"
      footer={footer}
    >
      <form id="add-bill-form" onSubmit={handleSubmit} className="space-y-4">
        {/* 输入框 */}
        <Textarea
          label="输入记账信息"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="例如：今天早餐10块、昨天午饭15元、上周三出行交通50元"
          rows={3}
          disabled={isProcessing}
          className="resize-none"
        />

        {/* 示例按钮 */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowExamples(!showExamples)}
            className="flex items-center text-sm text-green-600 hover:text-green-700 font-medium transition-colors"
          >
            <Info size={16} className="mr-1" />
            {showExamples ? '隐藏示例' : '查看示例'}
          </button>
        </div>

        {/* 示例列表 */}
        {showExamples && (
          <div className="bg-gray-50 rounded-xl p-3 animate-fadeIn">
            <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wider">支持的输入格式</p>
            <div className="flex flex-col gap-1">
              {examples.map((example, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => handleExampleClick(example)}
                  className="text-left text-sm text-gray-700 hover:text-green-700 py-1.5 px-2 rounded-lg hover:bg-white transition-all duration-200"
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 识别结果预览 */}
        {parsedResult && (
          <div className="bg-green-50/50 border border-green-100 rounded-xl p-4 animate-fadeIn">
            <h3 className="text-sm font-semibold text-green-800 mb-3">识别结果预览</h3>
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-gray-500">日期</span>
                <span className="text-gray-900 font-medium">
                  {parsedResult.date.toLocaleDateString('zh-CN')}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">金额</span>
                <span className="text-gray-900 font-bold text-lg">
                  ¥{parsedResult.amount.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">类别</span>
                <span className="text-gray-900 font-medium px-2 py-0.5 bg-green-100 text-green-700 rounded-md text-xs">
                  {parsedResult.category}
                </span>
              </div>
              {parsedResult.timePeriod && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">时间</span>
                  <span className="text-gray-900 font-medium">{parsedResult.timePeriod}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </form>
    </Modal>
  );
};

export default AddBillModal;
