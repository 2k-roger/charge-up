import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Calendar, BarChart3, User } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const location = useLocation();

  const navItems = [
    { path: '/', icon: Home, label: '首页' },
    { path: '/calendar', icon: Calendar, label: '日历' },
    { path: '/statistics', icon: BarChart3, label: '统计' },
    { path: '/profile', icon: User, label: '我的' },
  ];

  return (
    <div className="min-h-screen bg-gray-50/50 flex flex-col font-sans text-gray-900">
      {/* 主要内容区域 */}
      <main className="flex-1 pb-24 max-w-4xl mx-auto w-full">
        {children}
      </main>

      {/* 底部导航 */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 px-4 pb-4 pt-2 pointer-events-none">
        <div className="max-w-md mx-auto bg-white/90 backdrop-blur-lg border border-gray-200/50 shadow-lg shadow-gray-200/50 rounded-2xl pointer-events-auto">
          <div className="flex justify-around items-center h-16">
            {navItems.map(({ path, icon: Icon, label }) => {
              const isActive = location.pathname === path;
              return (
                <Link
                  key={path}
                  to={path}
                  className={`relative flex flex-col items-center justify-center w-16 h-full transition-all duration-300 ${
                    isActive
                      ? 'text-green-600'
                      : 'text-gray-400 hover:text-gray-600'
                  }`}
                >
                  <div className={`
                    absolute top-0 w-8 h-1 rounded-b-full bg-green-500 transition-all duration-300
                    ${isActive ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-full'}
                  `} />
                  
                  <div className={`
                    p-1.5 rounded-xl transition-all duration-300
                    ${isActive ? 'bg-green-50 scale-110' : 'bg-transparent'}
                  `}>
                    <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                  </div>
                  <span className={`text-[10px] font-medium mt-1 transition-all duration-300 ${isActive ? 'opacity-100' : 'opacity-70'}`}>
                    {label}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </div>
  );
};

export default Layout;
