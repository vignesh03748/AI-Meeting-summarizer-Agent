import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Navbar } from './components/Navbar';
import { Dashboard } from './components/Dashboard';
import { MeetingHistory } from './components/MeetingHistory';
import { MeetingDetails } from './components/MeetingDetails';
import { AuthModal } from './components/AuthModal';
import { ToastContainer, ToastMessage } from './components/Toast';
import { Meeting, DashboardStats, ActionItem } from './types';

export default function App() {
  // Auth states
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('scribe_token'));
  const [userEmail, setUserEmail] = useState<string | null>(() => localStorage.getItem('scribe_email'));

  // App routing and view states
  const [currentView, setView] = useState<'dashboard' | 'history' | 'meeting-detail'>('dashboard');
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);

  // Layout Theme toggle (default dark mode)
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);

  // Toast notifications array
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Add toast helper
  const addToast = (message: string, type: 'success' | 'error' | 'info') => {
    const newToast: ToastMessage = {
      id: Math.random().toString(36).substr(2, 9),
      message,
      type,
    };
    setToasts((prev) => [...prev, newToast]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Fetch all meetings from full-stack backend
  const fetchMeetings = async (authToken: string) => {
    try {
      const response = await fetch('/api/meetings', {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });
      const data = await response.json();
      if (response.ok) {
        setMeetings(data);
      } else {
        throw new Error(data.error || 'Could not load meetings');
      }
    } catch (err: any) {
      addToast(err.message || 'Error loading meeting history', 'error');
    }
  };

  // Run on load and whenever token changes
  useEffect(() => {
    if (token) {
      fetchMeetings(token);
    }
  }, [token]);

  // Auth Success hook
  const handleAuthSuccess = (newToken: string, email: string) => {
    localStorage.setItem('scribe_token', newToken);
    localStorage.setItem('scribe_email', email);
    setToken(newToken);
    setUserEmail(email);
    setView('dashboard');
  };

  // Logout clear states
  const handleLogout = () => {
    localStorage.removeItem('scribe_token');
    localStorage.removeItem('scribe_email');
    setToken(null);
    setUserEmail(null);
    setMeetings([]);
    setSelectedMeetingId(null);
    setView('dashboard');
    addToast('Logged out successfully', 'info');
  };

  // Toggle visual theme
  const handleToggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    addToast(`Switched to ${!isDarkMode ? 'Dark' : 'Light'} Mode`, 'info');
  };

  // Live Sync theme changes on html container
  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      document.body.style.backgroundColor = '#0b0f19'; // Bento background
      document.body.style.color = '#f8fafc'; // slate-50
    } else {
      root.classList.remove('dark');
      document.body.style.backgroundColor = '#f1f5f9'; // Bento light background
      document.body.style.color = '#0b0f19'; // deep text
    }
  }, [isDarkMode]);

  // Append meeting and navigate
  const handleUploadSuccess = (newMeeting: Meeting) => {
    setMeetings((prev) => [...prev, newMeeting]);
    setSelectedMeetingId(newMeeting.id);
  };

  // Update Action items via PUT call
  const handleUpdateActionItems = async (meetingId: string, updatedItems: ActionItem[]) => {
    try {
      const response = await fetch(`/api/meetings/${meetingId}/action-items`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ actionItems: updatedItems }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update action items');
      }

      // Update local meetings state
      setMeetings((prev) =>
        prev.map((m) => (m.id === meetingId ? { ...m, actionItems: updatedItems } : m))
      );
    } catch (err: any) {
      addToast(err.message || 'Error updating action items', 'error');
    }
  };

  // Delete Meeting minutes call
  const handleDeleteMeeting = async (meetingId: string) => {
    try {
      const response = await fetch(`/api/meetings/${meetingId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete meeting minutes');
      }

      setMeetings((prev) => prev.filter((m) => m.id !== meetingId));
      if (selectedMeetingId === meetingId) {
        setSelectedMeetingId(null);
        setView('dashboard');
      }
    } catch (err: any) {
      addToast(err.message || 'Error deleting meeting minutes', 'error');
    }
  };

  // Active meeting finder
  const activeMeeting = useMemo(() => {
    if (!selectedMeetingId) return null;
    return meetings.find((m) => m.id === selectedMeetingId) || null;
  }, [meetings, selectedMeetingId]);

  // Real-time Dashboard Stats calculator
  const stats: DashboardStats = useMemo(() => {
    const totalMeetings = meetings.length;
    let totalDuration = 0;
    let completedActions = 0;
    let pendingActions = 0;

    // Monthly volume aggregator
    const monthCounts: { [key: string]: number } = {};
    const priorityCounts = { High: 0, Medium: 0, Low: 0 };

    meetings.forEach((m) => {
      totalDuration += m.duration;
      m.actionItems.forEach((item) => {
        if (item.status === 'Completed') {
          completedActions += 1;
        } else {
          pendingActions += 1;
        }

        if (item.priority in priorityCounts) {
          priorityCounts[item.priority as 'High' | 'Medium' | 'Low'] += 1;
        }
      });

      // Group by YYYY-MM
      try {
        const dateObj = new Date(m.date);
        const monthLabel = dateObj.toLocaleString('default', { month: 'short' });
        monthCounts[monthLabel] = (monthCounts[monthLabel] || 0) + 1;
      } catch {
        monthCounts['Unknown'] = (monthCounts['Unknown'] || 0) + 1;
      }
    });

    const meetingsByMonth = Object.entries(monthCounts).map(([month, count]) => ({
      month,
      count,
    }));

    const actionsByPriority = Object.entries(priorityCounts).map(([name, value]) => ({
      name,
      value,
    }));

    return {
      totalMeetings,
      totalDuration,
      completedActions,
      pendingActions,
      meetingsByMonth,
      actionsByPriority,
    };
  }, [meetings]);

  return (
    <div className={`min-h-screen flex flex-col font-sans transition-colors duration-300 ${isDarkMode ? 'bg-[#0b0f19] text-slate-100' : 'bg-[#f1f5f9] text-slate-900'}`}>
      
      {/* Visual Navigation Header */}
      <Navbar
        userEmail={userEmail}
        onLogout={handleLogout}
        isDarkMode={isDarkMode}
        onToggleTheme={handleToggleTheme}
        currentView={currentView}
        setView={setView}
      />

      {/* Main Workspace Frame container */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!token ? (
          <AuthModal onAuthSuccess={handleAuthSuccess} addToast={addToast} />
        ) : (
          <AnimatePresence mode="wait">
            {currentView === 'dashboard' && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
              >
                <Dashboard
                  meetings={meetings}
                  stats={stats}
                  onUploadSuccess={handleUploadSuccess}
                  setView={setView}
                  setSelectedMeetingId={setSelectedMeetingId}
                  addToast={addToast}
                  token={token}
                />
              </motion.div>
            )}

            {currentView === 'history' && (
              <motion.div
                key="history"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
              >
                <MeetingHistory
                  meetings={meetings}
                  onDeleteMeeting={handleDeleteMeeting}
                  setView={setView}
                  setSelectedMeetingId={setSelectedMeetingId}
                  addToast={addToast}
                />
              </motion.div>
            )}

            {currentView === 'meeting-detail' && activeMeeting && (
              <motion.div
                key="meeting-detail"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
              >
                <MeetingDetails
                  meeting={activeMeeting}
                  onUpdateActionItems={handleUpdateActionItems}
                  setView={setView}
                  token={token}
                  addToast={addToast}
                />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </main>

      {/* Static Footer credits */}
      <footer className="border-t border-slate-800 bg-slate-900/30 py-6 text-center text-xs text-slate-500 mt-12 shrink-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>&copy; {new Date().getFullYear()} ScribeAI. Professional Executive Scribe Meeting Agent.</span>
          <span className="text-[10px] bg-slate-900 px-3 py-1 rounded-full border border-slate-800">
            Secure full-stack hashing & local storage persistence
          </span>
        </div>
      </footer>

      {/* Toast Notification HUD */}
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}
