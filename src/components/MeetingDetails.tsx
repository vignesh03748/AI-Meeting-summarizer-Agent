import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  User,
  CheckCircle,
  FileDown,
  Sparkles,
  Send,
  Loader2,
  ListTodo,
  AlertTriangle,
  Plus,
  Trash2,
  Copy,
  Check,
  Bot
} from 'lucide-react';
import { Meeting, ActionItem, ChatMessage } from '../types';
import { generateMeetingMinutesPDF } from '../utils';

interface MeetingDetailsProps {
  meeting: Meeting | null;
  onUpdateActionItems: (meetingId: string, updatedItems: ActionItem[]) => Promise<void>;
  setView: (view: 'dashboard' | 'history' | 'meeting-detail') => void;
  token: string | null;
  addToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export const MeetingDetails: React.FC<MeetingDetailsProps> = ({
  meeting,
  onUpdateActionItems,
  setView,
  token,
  addToast,
}) => {
  if (!meeting) return null;

  const [activeTab, setActiveTab] = useState<'summary' | 'transcript' | 'decisions'>('summary');
  const [copied, setCopied] = useState(false);

  // Action Items local additions/edits
  const [filterStatus, setFilterStatus] = useState<'All' | 'Pending' | 'Completed'>('All');
  const [newPerson, setNewPerson] = useState('');
  const [newTask, setNewTask] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [newPriority, setNewPriority] = useState<'High' | 'Medium' | 'Low'>('Medium');
  const [isAddingTask, setIsAddingTask] = useState(false);

  // Chat local states
  const [chatInput, setChatInput] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [meeting.chatHistory]);

  const handleCopyTranscript = () => {
    navigator.clipboard.writeText(meeting.transcript);
    setCopied(true);
    addToast('Transcript copied to clipboard', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleActionStatus = async (itemId: string) => {
    const updated = meeting.actionItems.map((item) => {
      if (item.id === itemId) {
        return { ...item, status: item.status === 'Pending' ? ('Completed' as const) : ('Pending' as const) };
      }
      return item;
    });
    await onUpdateActionItems(meeting.id, updated);
    addToast('Action item status updated', 'success');
  };

  const handleDeleteActionItem = async (itemId: string) => {
    const updated = meeting.actionItems.filter((item) => item.id !== itemId);
    await onUpdateActionItems(meeting.id, updated);
    addToast('Action item deleted', 'success');
  };

  const handleCreateActionItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPerson || !newTask || !newDeadline) {
      addToast('Please fill out all action item fields', 'error');
      return;
    }

    const newItem: ActionItem = {
      id: Math.random().toString(36).substr(2, 9),
      person: newPerson,
      task: newTask,
      deadline: newDeadline,
      priority: newPriority,
      status: 'Pending' as const,
    };

    const updated = [...meeting.actionItems, newItem];
    await onUpdateActionItems(meeting.id, updated);

    setNewPerson('');
    setNewTask('');
    setNewDeadline('');
    setNewPriority('Medium');
    setIsAddingTask(false);
    addToast('New action item added successfully', 'success');
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const msg = chatInput;
    setChatInput('');
    setIsSendingMessage(true);

    try {
      const response = await fetch(`/api/meetings/${meeting.id}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ message: msg }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to interact with chat agent');
      }

      // We trigger local state refresh by forcing the parent App to reload active meeting
      meeting.chatHistory = data.chatHistory;
    } catch (err: any) {
      console.error(err);
      addToast(err.message || 'Error processing query', 'error');
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleDownloadMinutes = () => {
    try {
      generateMeetingMinutesPDF(meeting);
      addToast('Meeting Minutes PDF downloaded!', 'success');
    } catch (err: any) {
      console.error(err);
      addToast('Could not download PDF: ' + err.message, 'error');
    }
  };

  const filteredActionItems = meeting.actionItems.filter((item) => {
    if (filterStatus === 'All') return true;
    return item.status === filterStatus;
  });

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const hours = (seconds / 3600).toFixed(1);
    if (mins < 60) return `${mins} mins`;
    return `${hours} hrs`;
  };

  const PRIORITY_BADGES = {
    High: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    Medium: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    Low: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  };

  return (
    <div className="space-y-6" id="meeting-detail-view">
      {/* Back & Export Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={() => setView('history')}
          className="inline-flex items-center gap-2 dark:text-slate-400 text-slate-500 hover:text-slate-900 dark:hover:text-white text-sm font-bold transition-colors cursor-pointer group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to All Meetings</span>
        </button>

        <button
          onClick={handleDownloadMinutes}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-2xl shadow-lg shadow-indigo-600/10 transition-all cursor-pointer"
        >
          <FileDown className="w-4 h-4" />
          <span>Export Professional Minutes (PDF)</span>
        </button>
      </div>

      {/* Main Title Metadata Card */}
      <div className="dark:bg-[#111827] bg-white border dark:border-slate-800 border-slate-200 rounded-3xl p-6 relative overflow-hidden shadow-sm">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] bg-indigo-500/15 text-indigo-500 dark:text-indigo-400 font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border border-indigo-500/10">
              Summarized Meeting
            </span>
            <span className="text-[10px] dark:bg-slate-950 bg-slate-50 dark:text-slate-400 text-slate-500 font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border dark:border-slate-800 border-slate-200">
              ID: {meeting.id.substr(0, 8)}
            </span>
          </div>

          <h1 className="text-3xl font-display font-bold dark:text-white text-slate-900 tracking-tight">
            {meeting.title}
          </h1>

          <div className="flex flex-wrap items-center gap-y-3 gap-x-6 pt-3 border-t dark:border-slate-800/60 border-slate-200">
            <div className="flex items-center gap-2 dark:text-slate-400 text-slate-500 text-xs font-bold">
              <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500" />
              <span>Date: <strong className="dark:text-slate-200 text-slate-800 font-bold">{meeting.date}</strong></span>
            </div>
            <div className="flex items-center gap-2 dark:text-slate-400 text-slate-500 text-xs font-bold">
              <Clock className="w-4 h-4 text-slate-400 dark:text-slate-500" />
              <span>Duration: <strong className="dark:text-slate-200 text-slate-800 font-bold">{formatDuration(meeting.duration)}</strong></span>
            </div>
            <div className="flex items-center gap-2 dark:text-slate-400 text-slate-500 text-xs font-bold max-w-lg truncate">
              <User className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
              <span>Participants: <strong className="dark:text-slate-200 text-slate-800 font-bold">{meeting.participants.join(', ')}</strong></span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Left tabs (Scribe analysis) & Right tabs (RAG Chat + Actions) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Tabs */}
        <div className="lg:col-span-7 space-y-4">
          {/* Tabs Selector */}
          <div className="flex p-1 dark:bg-[#111827] bg-slate-100 border dark:border-slate-800 border-slate-200 rounded-2xl shadow-sm">
            {[
              { id: 'summary', name: 'Executive Summary' },
              { id: 'transcript', name: 'Full Transcript' },
              { id: 'decisions', name: 'Decisions & Risks' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'dark:bg-slate-800 bg-white dark:text-white text-slate-900 shadow-sm'
                    : 'dark:text-slate-400 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </div>

          {/* Active Tab Body */}
          <div className="dark:bg-[#111827] bg-white border dark:border-slate-800 border-slate-200 rounded-3xl p-6 min-h-[420px] flex flex-col shadow-sm">
            <AnimatePresence mode="wait">
              {activeTab === 'summary' && (
                <motion.div
                  key="summary"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="space-y-6 flex-1"
                >
                  <div>
                    <h3 className="text-sm font-bold dark:text-slate-400 text-slate-500 uppercase tracking-wider mb-2">
                      Overview Statement
                    </h3>
                    <p className="dark:text-slate-200 text-slate-800 text-sm leading-relaxed dark:bg-[#0b0f19]/40 bg-slate-50 border dark:border-slate-800 border-slate-100 p-4 rounded-2xl font-medium">
                      {meeting.executiveSummary}
                    </p>
                  </div>

                  {meeting.overallMeetingOutcome && (
                    <div>
                      <h3 className="text-sm font-bold dark:text-slate-400 text-slate-500 uppercase tracking-wider mb-2">
                        Meeting Outcome & Sentiment
                      </h3>
                      <div className="dark:bg-emerald-950/10 bg-emerald-50 border dark:border-emerald-500/20 border-emerald-200 dark:text-emerald-200 text-emerald-800 text-xs font-semibold p-4 rounded-2xl flex items-start gap-2.5">
                        <CheckCircle className="w-5 h-5 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <p className="leading-relaxed font-bold">{meeting.overallMeetingOutcome}</p>
                      </div>
                    </div>
                  )}

                  {meeting.nextMeetingSuggestions && (
                    <div>
                      <h3 className="text-sm font-bold dark:text-slate-400 text-slate-500 uppercase tracking-wider mb-2">
                        Next Meeting suggestions
                      </h3>
                      <p className="dark:text-slate-300 text-slate-600 text-xs dark:bg-[#0b0f19]/20 bg-slate-50 border dark:border-slate-800 border-slate-100 p-4 rounded-2xl italic font-medium">
                        {meeting.nextMeetingSuggestions}
                      </p>
                    </div>
                  )}
                </motion.div>
              )}

              {activeTab === 'transcript' && (
                <motion.div
                  key="transcript"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="space-y-4 flex flex-col flex-1"
                >
                  <div className="flex items-center justify-between pb-3 border-b dark:border-slate-800 border-slate-200">
                    <span className="text-xs dark:text-slate-400 text-slate-500 font-bold">Word-for-Word Transcript Log</span>
                    <button
                      onClick={handleCopyTranscript}
                      className="text-xs dark:text-slate-400 text-slate-600 dark:bg-slate-850 bg-slate-100 dark:hover:bg-slate-800 hover:bg-slate-200 px-3 py-1.5 border dark:border-slate-800 border-slate-200 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer font-bold"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copied ? 'Copied' : 'Copy Full Text'}</span>
                    </button>
                  </div>

                  <div className="flex-1 dark:bg-[#0b0f19]/60 bg-slate-50 border dark:border-slate-800 border-slate-100 rounded-2xl p-4 overflow-y-auto max-h-[340px] dark:text-slate-300 text-slate-700 text-xs font-mono whitespace-pre-wrap leading-relaxed font-medium">
                    {meeting.transcript}
                  </div>
                </motion.div>
              )}

              {activeTab === 'decisions' && (
                <motion.div
                  key="decisions"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="space-y-6 flex-1"
                >
                  <div>
                    <h3 className="text-sm font-bold text-rose-500 dark:text-rose-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Key Decisions Taken
                    </h3>
                    <ul className="space-y-2">
                      {meeting.decisionsTaken.length === 0 ? (
                        <p className="text-xs text-slate-500 italic">No formal decisions recorded in this transcript.</p>
                      ) : (
                        meeting.decisionsTaken.map((decision, index) => (
                          <li key={index} className="text-xs dark:text-slate-300 text-slate-700 flex items-start gap-2 dark:bg-[#0b0f19]/40 bg-slate-50/80 p-3.5 rounded-2xl border dark:border-slate-800 border-slate-100 font-semibold shadow-sm">
                            <span className="text-indigo-600 dark:text-indigo-400 font-bold shrink-0">{index + 1}.</span>
                            <span>{decision}</span>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-amber-500 dark:text-amber-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Risks & Challenges Identified
                    </h3>
                    <ul className="space-y-2">
                      {meeting.risks.length === 0 ? (
                        <p className="text-xs text-slate-500 italic">No potential bottlenecks or risks highlighted.</p>
                      ) : (
                        meeting.risks.map((risk, index) => (
                          <li key={index} className="text-xs dark:text-slate-300 text-slate-700 flex items-start gap-2 dark:bg-[#0b0f19]/40 bg-slate-50/80 p-3.5 rounded-2xl border dark:border-slate-800 border-slate-100 font-semibold shadow-sm">
                            <span className="text-rose-500 dark:text-rose-400 font-bold shrink-0">●</span>
                            <span>{risk}</span>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Side: Action Tracker */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Action Tracker Card */}
          <div className="dark:bg-[#111827] bg-white border dark:border-slate-800 border-slate-200 rounded-3xl p-6 relative shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 dark:text-white text-slate-900">
                <ListTodo className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
                <h3 className="text-base font-bold">Action Items</h3>
              </div>

              <div className="flex items-center gap-2">
                {/* Filter selects */}
                <select
                  value={filterStatus}
                  onChange={(e: any) => setFilterStatus(e.target.value)}
                  className="px-2.5 py-1.5 dark:bg-[#0b0f19] bg-slate-50 border dark:border-slate-800 border-slate-200 rounded-xl text-slate-700 dark:text-slate-300 text-[10px] font-bold focus:outline-none cursor-pointer"
                >
                  <option value="All">All Status</option>
                  <option value="Pending">Pending</option>
                  <option value="Completed">Completed</option>
                </select>

                <button
                  onClick={() => setIsAddingTask(!isAddingTask)}
                  className="p-1.5 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-600/10 border dark:border-indigo-500/20 border-indigo-200 rounded-xl transition-all cursor-pointer"
                  title="Add manually"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Inline task creator */}
            <AnimatePresence>
              {isAddingTask && (
                <motion.form
                  onSubmit={handleCreateActionItem}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="dark:bg-[#0b0f19] bg-slate-50 p-4 border dark:border-slate-800 border-slate-200 rounded-2xl mb-4 space-y-3 overflow-hidden text-xs"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] dark:text-slate-400 text-slate-500 font-bold block mb-0.5">Assignee</label>
                      <input
                        type="text"
                        placeholder="John Doe"
                        value={newPerson}
                        onChange={(e) => setNewPerson(e.target.value)}
                        className="w-full dark:bg-[#111827] bg-white border dark:border-slate-800 border-slate-200 px-2.5 py-1.5 rounded-xl dark:text-slate-100 text-slate-900 placeholder-slate-400 focus:outline-none text-[11px] font-medium"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-[10px] dark:text-slate-400 text-slate-500 font-bold block mb-0.5">Deadline</label>
                      <input
                        type="text"
                        placeholder="Friday"
                        value={newDeadline}
                        onChange={(e) => setNewDeadline(e.target.value)}
                        className="w-full dark:bg-[#111827] bg-white border dark:border-slate-800 border-slate-200 px-2.5 py-1.5 rounded-xl dark:text-slate-100 text-slate-900 placeholder-slate-400 focus:outline-none text-[11px] font-medium"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] dark:text-slate-400 text-slate-500 font-bold block mb-0.5">Task Description</label>
                    <input
                      type="text"
                      placeholder="e.g. Finish security audits..."
                      value={newTask}
                      onChange={(e) => setNewTask(e.target.value)}
                      className="w-full dark:bg-[#111827] bg-white border dark:border-slate-800 border-slate-200 px-3 py-2 rounded-xl dark:text-slate-100 text-slate-900 placeholder-slate-400 focus:outline-none text-[11px] font-medium"
                      required
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold">Priority:</span>
                      {(['Low', 'Medium', 'High'] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setNewPriority(p)}
                          className={`px-2 py-0.5 rounded-lg text-[9px] font-bold transition-all border ${
                            newPriority === p
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'dark:bg-slate-800 bg-white border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <button
                      type="submit"
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold rounded-xl transition-all cursor-pointer"
                    >
                      Save Task
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* List Action items */}
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {filteredActionItems.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400 dark:text-slate-500 border border-dashed dark:border-slate-800 border-slate-200 rounded-2xl font-semibold">
                  No action items map status filters.
                </div>
              ) : (
                filteredActionItems.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-start gap-3 p-3.5 rounded-2xl border transition-all ${
                      item.status === 'Completed'
                        ? 'dark:bg-[#0b0f19]/40 bg-slate-50/40 dark:border-slate-900 border-slate-100 text-slate-400'
                        : 'dark:bg-[#0b0f19]/80 bg-slate-50 border-slate-200 dark:border-slate-800 dark:text-slate-200 text-slate-800 shadow-sm'
                    }`}
                  >
                    <button
                      onClick={() => handleToggleActionStatus(item.id)}
                      className={`mt-0.5 p-0.5 rounded-lg border transition-all cursor-pointer ${
                        item.status === 'Completed'
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'dark:border-slate-700 border-slate-300 hover:border-slate-500 text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[11px] font-bold ${item.status === 'Completed' ? 'line-through text-slate-400' : 'dark:text-slate-100 text-slate-900'}`}>
                          {item.person}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-lg border uppercase tracking-wider ${PRIORITY_BADGES[item.priority]}`}>
                            {item.priority}
                          </span>
                          <button
                            onClick={() => handleDeleteActionItem(item.id)}
                            className="text-slate-400 hover:text-rose-500 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className={`text-xs mt-1 leading-normal font-semibold ${item.status === 'Completed' ? 'line-through text-slate-400' : 'dark:text-slate-300 text-slate-700'}`}>
                        {item.task}
                      </p>
                      <div className="flex items-center gap-1 mt-1.5 text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                        <Clock className="w-3 h-3 text-slate-400" />
                        <span>Deadline: <strong className="dark:text-slate-400 text-slate-600 font-bold">{item.deadline}</strong></span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* AI Chat Agent Sidebar (RAG) */}
          <div className="dark:bg-[#111827] bg-white border dark:border-slate-800 border-slate-200 rounded-3xl p-6 relative flex flex-col h-[320px] shadow-sm">
            <div className="flex items-center gap-2 dark:text-white text-slate-900 pb-3 border-b dark:border-slate-800 border-slate-200 mb-3 shrink-0">
              <Bot className="w-5 h-5 text-indigo-500 dark:text-indigo-400 animate-pulse" />
              <div>
                <h3 className="text-sm font-bold">Ask ScribeAI</h3>
                <p className="text-[10px] dark:text-slate-400 text-slate-500 font-bold leading-none mt-0.5">RAG Conversational Assistant</p>
              </div>
            </div>

            {/* Chat message bubbles */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 mb-3 scroll-smooth">
              {meeting.chatHistory && meeting.chatHistory.length > 0 ? (
                meeting.chatHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`p-2.5 rounded-2xl text-xs max-w-[85%] leading-normal ${
                      msg.role === 'user'
                        ? 'bg-indigo-600 text-white rounded-tr-none shadow-sm font-semibold'
                        : 'dark:bg-[#0b0f19]/80 bg-slate-50 border dark:border-slate-850 border-slate-200 dark:text-slate-200 text-slate-800 rounded-tl-none shadow-sm font-semibold'
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <Bot className="w-8 h-8 text-slate-400 dark:text-slate-600 mb-2" />
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 font-bold leading-relaxed">
                    Ask me anything about the discussion. e.g. "What were yesterday's action items?", "What are the deadlines?"
                  </p>
                </div>
              )}
              {isSendingMessage && (
                <div className="flex justify-start">
                  <div className="p-2.5 dark:bg-[#0b0f19] bg-slate-50 border dark:border-slate-850 border-slate-200 rounded-2xl rounded-tl-none text-slate-400 dark:text-slate-400 text-xs flex items-center gap-2 font-semibold">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Analyzing transcript...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Chat inputs */}
            <form onSubmit={handleSendMessage} className="flex gap-2 shrink-0">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about details, assignees, or decisions..."
                className="flex-1 px-3.5 py-2.5 dark:bg-[#0b0f19] bg-slate-50 border dark:border-slate-800 border-slate-200 rounded-2xl dark:text-slate-200 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-xs font-semibold"
                disabled={isSendingMessage}
              />
              <button
                type="submit"
                className="p-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white rounded-2xl transition-all cursor-pointer"
                disabled={isSendingMessage || !chatInput.trim()}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>

        </div>
      </div>
    </div>
  );
};
