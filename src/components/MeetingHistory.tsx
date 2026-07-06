import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  ArrowUpDown,
  Trash2,
  FileDown,
  ExternalLink,
  Calendar,
  Clock,
  User,
  AlertTriangle,
  FolderOpen
} from 'lucide-react';
import { Meeting } from '../types';
import { generateMeetingMinutesPDF } from '../utils';

interface MeetingHistoryProps {
  meetings: Meeting[];
  onDeleteMeeting: (id: string) => void;
  setView: (view: 'dashboard' | 'history' | 'meeting-detail') => void;
  setSelectedMeetingId: (id: string) => void;
  addToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export const MeetingHistory: React.FC<MeetingHistoryProps> = ({
  meetings,
  onDeleteMeeting,
  setView,
  setSelectedMeetingId,
  addToast,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'title-asc' | 'title-desc' | 'duration-desc'>('date-desc');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Search filter
  const filteredMeetings = meetings.filter((meeting) => {
    const query = searchQuery.toLowerCase();
    const titleMatch = meeting.title.toLowerCase().includes(query);
    const participantMatch = meeting.participants.some((p) => p.toLowerCase().includes(query));
    const transcriptMatch = meeting.transcript.toLowerCase().includes(query);
    const dateMatch = meeting.date.includes(query);

    return titleMatch || participantMatch || transcriptMatch || dateMatch;
  });

  // Sort logic
  const sortedMeetings = [...filteredMeetings].sort((a, b) => {
    if (sortBy === 'date-desc') {
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    }
    if (sortBy === 'date-asc') {
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    }
    if (sortBy === 'title-asc') {
      return a.title.localeCompare(b.title);
    }
    if (sortBy === 'title-desc') {
      return b.title.localeCompare(a.title);
    }
    if (sortBy === 'duration-desc') {
      return b.duration - a.duration;
    }
    return 0;
  });

  const handleDeleteClick = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteId(id);
  };

  const handleConfirmDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirmDeleteId) {
      await onDeleteMeeting(confirmDeleteId);
      addToast('Meeting minutes record deleted successfully', 'success');
      setConfirmDeleteId(null);
    }
  };

  const handleDownloadPDF = (meeting: Meeting, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      generateMeetingMinutesPDF(meeting);
      addToast('PDF downloaded successfully!', 'success');
    } catch (err: any) {
      console.error(err);
      addToast('Could not generate PDF: ' + err.message, 'error');
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const hours = (seconds / 3600).toFixed(1);
    if (mins < 60) return `${mins} mins`;
    return `${hours} hrs`;
  };

  return (
    <div className="space-y-6" id="history-view">
      {/* Header */}
      <div>
        <h1 className="text-4xl font-display font-bold dark:text-white text-slate-900 tracking-tight">
          All Meetings
        </h1>
        <p className="dark:text-slate-400 text-slate-500 text-sm mt-1 font-medium">
          Review, search, and export the comprehensive minutes catalog.
        </p>
      </div>

      {/* Control Bar: Search and Sort */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 dark:bg-[#111827] bg-white p-4 rounded-3xl border dark:border-slate-800 border-slate-200 shadow-sm">
        {/* Search input */}
        <div className="md:col-span-8 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 dark:text-slate-500 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 dark:bg-[#0b0f19] bg-slate-50 border dark:border-slate-800 border-slate-200 rounded-2xl dark:text-slate-100 text-slate-900 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm font-medium"
            placeholder="Search meetings by Title, Participant name, Date, or Transcript keywords..."
          />
        </div>

        {/* Sort Select */}
        <div className="md:col-span-4 relative">
          <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 flex items-center pointer-events-none">
            <ArrowUpDown className="w-4 h-4 mr-1.5 text-slate-400 dark:text-slate-500" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Sort:</span>
          </div>
          <select
            value={sortBy}
            onChange={(e: any) => setSortBy(e.target.value)}
            className="w-full pl-20 pr-4 py-2.5 dark:bg-[#0b0f19] bg-slate-50 border dark:border-slate-800 border-slate-200 rounded-2xl dark:text-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all text-sm font-medium appearance-none cursor-pointer"
          >
            <option value="date-desc">Newest Date</option>
            <option value="date-asc">Oldest Date</option>
            <option value="title-asc">Title A-Z</option>
            <option value="title-desc">Title Z-A</option>
            <option value="duration-desc">Longest Duration</option>
          </select>
        </div>
      </div>

      {/* History List */}
      <div className="space-y-4">
        {filteredMeetings.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 border border-dashed dark:border-slate-800 border-slate-200 dark:bg-[#111827]/40 bg-white rounded-3xl text-center">
            <FolderOpen className="w-10 h-10 text-slate-400 dark:text-slate-600 mb-3" />
            <h3 className="text-sm font-bold dark:text-slate-300 text-slate-700">No matching records found</h3>
            <p className="text-xs dark:text-slate-500 text-slate-400 max-w-xs mt-1.5 leading-relaxed font-medium">
              Try adjusting your query words or clear filters to locate your meeting transcription.
            </p>
          </div>
        ) : (
          sortedMeetings.map((meeting) => {
            const completedCount = meeting.actionItems.filter((i) => i.status === 'Completed').length;
            const totalCount = meeting.actionItems.length;
            const completionPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

            return (
              <motion.div
                key={meeting.id}
                layout
                onClick={() => {
                  setSelectedMeetingId(meeting.id);
                  setView('meeting-detail');
                }}
                className="group relative dark:bg-[#111827] bg-white border dark:border-slate-800/80 border-slate-200 hover:border-indigo-500/50 dark:hover:border-indigo-500/50 hover:shadow-md rounded-3xl p-6 shadow-sm transition-all cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-6 overflow-hidden"
              >
                {/* Ambient Highlight */}
                <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-indigo-500 to-violet-500 opacity-0 group-hover:opacity-100 transition-opacity" />

                {/* Left Metadata Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <h3 className="text-base font-bold dark:text-white text-slate-900 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate">
                      {meeting.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-y-2 gap-x-4 mt-3">
                    <span className="text-xs dark:text-slate-400 text-slate-500 font-bold flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                      {meeting.date}
                    </span>
                    <span className="text-xs dark:text-slate-400 text-slate-500 font-bold flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                      {formatDuration(meeting.duration)}
                    </span>
                    <span className="text-xs dark:text-slate-400 text-slate-500 font-bold flex items-center gap-1.5 max-w-xs truncate">
                      <User className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                      {meeting.participants.join(', ')}
                    </span>
                  </div>
                </div>

                {/* Progress bar info */}
                <div className="w-full md:w-48 shrink-0 flex flex-col">
                  <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                    <span className="dark:text-slate-400 text-slate-500">Action Progress</span>
                    <span className="dark:text-white text-slate-900">{completionPercent}%</span>
                  </div>
                  <div className="w-full dark:bg-[#0b0f19] bg-slate-100 h-1.5 rounded-full overflow-hidden border dark:border-slate-800 border-slate-200">
                    <div
                      className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${completionPercent}%` }}
                    />
                  </div>
                  <span className="text-[10px] dark:text-slate-500 text-slate-400 mt-1 font-bold">
                    {completedCount} of {totalCount} action items completed
                  </span>
                </div>

                {/* Right quick Actions */}
                <div className="flex items-center gap-2 md:pl-4 md:border-l dark:border-slate-800 border-slate-200">
                  {/* Download PDF button */}
                  <button
                    onClick={(e) => handleDownloadPDF(meeting, e)}
                    className="p-2.5 text-indigo-500 dark:text-indigo-400 dark:hover:text-white hover:text-white dark:hover:bg-indigo-500/15 hover:bg-indigo-600 rounded-xl border dark:border-indigo-500/20 border-indigo-200 hover:border-indigo-500 transition-all cursor-pointer"
                    title="Export Meeting Minutes PDF"
                  >
                    <FileDown className="w-4 h-4" />
                  </button>

                  {/* Delete button */}
                  <button
                    onClick={(e) => handleDeleteClick(meeting.id, e)}
                    className="p-2.5 text-rose-500 hover:text-white dark:hover:bg-rose-500/15 hover:bg-rose-600 rounded-xl border dark:border-rose-500/20 border-rose-200 hover:border-rose-500 transition-all cursor-pointer"
                    title="Delete Record"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  {/* Explore / View button */}
                  <button
                    onClick={() => {
                      setSelectedMeetingId(meeting.id);
                      setView('meeting-detail');
                    }}
                    className="px-4 py-2.5 dark:bg-slate-800 dark:hover:bg-slate-700 bg-slate-100 hover:bg-slate-200 dark:text-white text-slate-800 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 border dark:border-slate-700/60 border-slate-300"
                  >
                    <span>Analyze</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Delete Confirmation Dialog Modal */}
      <AnimatePresence>
        {confirmDeleteId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="dark:bg-[#111827] bg-white border dark:border-slate-800 border-slate-200 p-6 rounded-3xl max-w-sm w-full shadow-2xl relative"
            >
              <div className="flex items-center gap-3 text-rose-600 dark:text-rose-500 mb-4">
                <AlertTriangle className="w-6 h-6 shrink-0" />
                <h3 className="text-lg font-display font-bold">Delete Meeting record?</h3>
              </div>
              <p className="dark:text-slate-400 text-slate-600 text-xs leading-relaxed mb-6 font-medium">
                Are you sure you want to permanently delete these meeting minutes and action items? This action cannot be undone.
              </p>
              <div className="flex items-center gap-3 justify-end">
                <button
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-4 py-2 dark:bg-slate-800 dark:hover:bg-slate-700 bg-slate-100 hover:bg-slate-200 dark:text-slate-300 text-slate-700 text-xs font-semibold rounded-xl transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDelete}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-xl shadow-md shadow-rose-600/10 cursor-pointer transition-all"
                >
                  Delete Record
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
