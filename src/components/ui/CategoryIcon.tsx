import React from 'react';
import { 
  Utensils, 
  Car, 
  ShoppingBag, 
  Gift, 
  Zap, 
  Heart, 
  BookOpen, 
  Gamepad2, 
  Home, 
  Banknote,
  LucideIcon
} from 'lucide-react';

interface CategoryIconProps {
  categoryName: string;
  size?: number;
  className?: string;
}

const iconMap: { [key: string]: LucideIcon } = {
  '食品餐饮': Utensils,
  '出行交通': Car,
  '购物消费': ShoppingBag,
  '人情往来': Gift,
  '生活缴费': Zap,
  '健康医疗': Heart,
  '文化教育': BookOpen,
  '休闲娱乐': Gamepad2,
  '家居生活': Home,
};

const CategoryIcon: React.FC<CategoryIconProps> = ({ 
  categoryName, 
  size = 24, 
  className = '' 
}) => {
  const IconComponent = iconMap[categoryName] || Banknote;

  return (
    <div 
      className={`flex items-center justify-center bg-gray-50 rounded-2xl border border-gray-100 ${className}`}
      style={{ width: size * 2, height: size * 2 }}
    >
      <IconComponent 
        size={size} 
        className="text-gray-600" 
        strokeWidth={1.5}
      />
    </div>
  );
};

export default CategoryIcon;
