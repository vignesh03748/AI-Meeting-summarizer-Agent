import React from 'react';
import { LogOut, Mic, Sun, Moon, Sparkles, FolderKanban } from 'lucide-react';

interface NavbarProps {
  userEmail: string | null;
  onLogout: () => void;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  currentView: 'dashboard' | 'history' | 'meeting-detail';
  setView: (view: 'dashboard' | 'history' | 'meeting-detail') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  userEmail,
  onLogout,
  isDarkMode,
  onToggleTheme,
  currentView,
  setView,
}) => {
  return (
    <nav className="border-b dark:border-slate-800 border-slate-200 dark:bg-[#111827]/80 bg-white/80 backdrop-blur-md sticky top-0 z-30 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo Section */}
          <div className="flex items-center gap-8">
            <button
              onClick={() => setView('dashboard')}
              className="flex items-center gap-2.5 group cursor-pointer"
            >
              <div className="relative">
                <div className="absolute inset-0 bg-indigo-500/30 rounded-xl blur-md group-hover:scale-110 transition-transform" />
                <div className="relative p-2 bg-indigo-600 rounded-xl text-white">
                  <Mic className="w-5 h-5 animate-pulse" />
                </div>
              </div>
              <div className="flex flex-col text-left">
                <span className="font-display font-bold text-lg tracking-tight dark:text-white text-slate-900 leading-none">
                  ScribeAI
                </span>
                <span className="text-[10px] text-indigo-500 dark:text-indigo-400 font-semibold tracking-wider uppercase">
                  Meeting Agent
                </span>
              </div>
            </button>

            {/* Navigation Tabs */}
            {userEmail && (
              <div className="hidden sm:flex items-center gap-1.5 p-1 dark:bg-[#0b0f19] bg-slate-100 rounded-xl border dark:border-slate-800 border-slate-200">
                <button
                  onClick={() => setView('dashboard')}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    currentView === 'dashboard'
                      ? 'dark:bg-slate-800 bg-white dark:text-white text-slate-900 shadow-sm'
                      : 'dark:text-slate-400 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  Dashboard
                </button>
                <button
                  onClick={() => setView('history')}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    currentView === 'history'
                      ? 'dark:bg-slate-800 bg-white dark:text-white text-slate-900 shadow-sm'
                      : 'dark:text-slate-400 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  All Meetings
                </button>
              </div>
            )}
          </div>

          {/* Right Action Section */}
          <div className="flex items-center gap-4">
            {/* Theme Toggle Button */}
            <button
              onClick={onToggleTheme}
              className="p-2 dark:text-slate-400 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-xl border dark:border-slate-800 border-slate-200 dark:hover:bg-slate-800/40 hover:bg-slate-100 transition-all cursor-pointer"
              title="Toggle visual theme"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {userEmail ? (
              <div className="flex items-center gap-4 pl-4 border-l dark:border-slate-800 border-slate-200">
                <div className="hidden md:flex flex-col text-right">
                  <span className="text-xs dark:text-slate-400 text-slate-500 font-medium leading-none">Logged in</span>
                  <span className="text-xs font-semibold dark:text-white text-slate-900 mt-0.5">{userEmail}</span>
                </div>
                <button
                  onClick={onLogout}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-rose-500 hover:text-white hover:bg-rose-500/10 rounded-xl border border-rose-500/20 hover:border-rose-500/50 transition-all cursor-pointer group"
                >
                  <span>Log Out</span>
                  <LogOut className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-500 dark:text-indigo-400 dark:bg-indigo-500/10 bg-indigo-50/50 border dark:border-indigo-500/20 border-indigo-200 rounded-xl">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Zero-Knowledge Secure</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
