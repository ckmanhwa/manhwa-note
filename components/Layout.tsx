
import React from 'react';
import { BookOpen, Globe, LayoutDashboard, History, Database } from 'lucide-react';
import { AppView } from '../types';

interface LayoutProps {
  children: React.ReactNode;
  currentView: AppView;
  onViewChange: (view: AppView) => void;
}

const Layout: React.FC<LayoutProps> = ({ children, currentView, onViewChange }) => {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <button 
            onClick={() => onViewChange('SEARCH')}
            className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
          >
            <div className="bg-slate-900 p-1.5 rounded-lg">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col text-left">
              <span className="text-sm font-bold text-slate-900 tracking-tight leading-none uppercase">Global Webtoon Institute</span>
              <span className="text-[10px] text-slate-500 font-medium tracking-widest uppercase">Archive Research Lab</span>
            </div>
          </button>
          <nav className="flex space-x-4 md:space-x-8 text-xs md:text-sm font-bold uppercase tracking-widest">
            <button 
              onClick={() => onViewChange('SEARCH')}
              className={`flex items-center space-x-1 py-2 border-b-2 transition-all ${currentView === 'SEARCH' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
            >
              <LayoutDashboard className="w-4 h-4 md:hidden" />
              <span className="hidden md:inline">아카이브 조사</span>
            </button>
            <button 
              onClick={() => onViewChange('RECORDS')}
              className={`flex items-center space-x-1 py-2 border-b-2 transition-all ${currentView === 'RECORDS' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
            >
              <History className="w-4 h-4 md:hidden" />
              <span className="hidden md:inline">연구실적</span>
            </button>
            <button 
              onClick={() => onViewChange('DATABASE')}
              className={`flex items-center space-x-1 py-2 border-b-2 transition-all ${currentView === 'DATABASE' ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
            >
              <Database className="w-4 h-4 md:hidden" />
              <span className="hidden md:inline">데이터베이스</span>
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-grow">
        {children}
      </main>

      <footer className="bg-slate-900 text-slate-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-b border-slate-800 pb-8 mb-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Globe className="w-4 h-4" />
                <span className="text-white font-bold uppercase tracking-wider text-xs">Global Webtoon Institute</span>
              </div>
              <p className="text-xs leading-relaxed">
                글로벌 웹툰 연구소는 전 세계 만화 및 웹툰 자산의 디지털 아카이빙과 <br/>
                학술적 분석을 수행하는 선도적 연구 기관입니다.
              </p>
            </div>
            <div className="text-xs">
              <h4 className="text-white font-bold mb-4 uppercase">Resources</h4>
              <ul className="space-y-2">
                <li>Mangapedia Open API Integration</li>
                <li>Wikipedia Foundation Data Mining</li>
                <li>Archive Intelligence Core</li>
              </ul>
            </div>
            <div className="text-xs">
              <h4 className="text-white font-bold mb-4 uppercase">Contact</h4>
              <p>dicaco@ck.ac.kr</p>
              <p>Archival Center, Digital Seoul</p>
            </div>
          </div>
          <div className="text-[10px] text-center uppercase tracking-widest">
            © 2024 Global Webtoon Institute Research Lab. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
