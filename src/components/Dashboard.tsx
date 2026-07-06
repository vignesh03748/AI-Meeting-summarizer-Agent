import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Upload,
  Mic,
  Square,
  Clock,
  ListTodo,
  CheckCircle2,
  Calendar,
  Sparkles,
  Loader2,
  ChevronRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Meeting, DashboardStats } from '../types';

interface DashboardProps {
  meetings: Meeting[];
  stats: DashboardStats;
  onUploadSuccess: (newMeeting: Meeting) => void;
  setView: (view: 'dashboard' | 'history' | 'meeting-detail') => void;
  setSelectedMeetingId: (id: string) => void;
  addToast: (message: string, type: 'success' | 'error' | 'info') => void;
  token: string | null;
}

export const Dashboard: React.FC<DashboardProps> = ({
  meetings,
  stats,
  onUploadSuccess,
  setView,
  setSelectedMeetingId,
  addToast,
  token,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [waveformData, setWaveformData] = useState<number[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<any>(null);

  // Simulated waveform animator for recording
  useEffect(() => {
    if (isRecording) {
      const interval = setInterval(() => {
        const newData = Array.from({ length: 15 }, () => Math.floor(Math.random() * 24) + 4);
        setWaveformData(newData);
      }, 100);
      return () => clearInterval(interval);
    } else {
      setWaveformData([]);
    }
  }, [isRecording]);

  // Duration Formatter
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const hours = (seconds / 3600).toFixed(1);
    if (mins < 60) return `${mins} mins`;
    return `${hours} hrs`;
  };

  // Recording Timer
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Start Live Audio Recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach((track) => track.stop()); // Stop all tracks

        // Convert blob to base64
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const base64data = reader.result as string;
          const cleanBase64 = base64data.split(',')[1];
          await processMeetingUpload(cleanBase64, 'live_recorded_meeting.wav', recordingTime);
        };
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      addToast('Microphone recording started', 'info');
    } catch (err: any) {
      console.error(err);
      addToast('Could not access microphone: ' + (err.message || err), 'error');
    }
  };

  // Stop Live Audio Recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  };

  // Handle Drag Events
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      validateAndProcessFile(files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      validateAndProcessFile(files[0]);
    }
  };

  // Validate Audio Upload File
  const validateAndProcessFile = (file: File) => {
    const validExtensions = ['.mp3', '.wav', '.m4a', '.mp4', '.ogg'];
    const fileName = file.name.toLowerCase();
    const isValid = validExtensions.some((ext) => fileName.endsWith(ext));

    if (!isValid) {
      addToast('Invalid format. Please upload MP3, WAV, M4A, OGG, or MP4 audio.', 'error');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      addToast('File too large. Maximum size allowed is 25MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadstart = () => {
      setIsUploading(true);
      setUploadProgress(10);
    };
    reader.onprogress = (event) => {
      if (event.lengthComputable) {
        const progress = Math.round((event.loaded / event.total) * 90);
        setUploadProgress(progress);
      }
    };
    reader.onloadend = async () => {
      setUploadProgress(95);
      const base64data = reader.result as string;
      const cleanBase64 = base64data.split(',')[1];
      // Estimate duration based on file size if metadata load fails
      const simulatedDuration = Math.round(file.size / 30000) || 60;
      await processMeetingUpload(cleanBase64, file.name, simulatedDuration);
    };
  };

  // Send Audio file to Express and process via Gemini API
  const processMeetingUpload = async (base64Audio: string, filename: string, durationSecs: number) => {
    setIsUploading(true);
    setUploadProgress(99);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: filename.replace(/\.[^/.]+$/, "").replace(/_/g, " "),
          fileName: filename,
          fileData: base64Audio,
          duration: durationSecs,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Transcription and summary processing failed');
      }

      onUploadSuccess(data);
      addToast('Meeting transcription & summarization completed!', 'success');
      setSelectedMeetingId(data.id);
      setView('meeting-detail');
    } catch (err: any) {
      console.error(err);
      addToast(err.message || 'Error processing audio file.', 'error');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  // Trigger Sample Simulation for direct testing
  const handleAnalyzeSample = async () => {
    setIsUploading(true);
    setUploadProgress(20);
    const interval = setInterval(() => {
      setUploadProgress((prev) => {
        if (prev >= 90) {
          clearInterval(interval);
          return 90;
        }
        return prev + 15;
      });
    }, 400);

    try {
      const sampleBlob = new Blob([new ArrayBuffer(100)], { type: 'audio/wav' });
      const reader = new FileReader();
      reader.readAsDataURL(sampleBlob);
      reader.onloadend = async () => {
        const base64data = reader.result as string;
        const cleanBase64 = base64data.split(',')[1];
        await processMeetingUpload(cleanBase64, 'Q3_Product_Roadmap_Sync.wav', 124);
      };
    } catch (err: any) {
      addToast(err.message, 'error');
      clearInterval(interval);
      setIsUploading(false);
    }
  };

  const PRIORITY_COLORS = {
    High: '#f43f5e',
    Medium: '#f59e0b',
    Low: '#10b981',
  };

  return (
    <div className="space-y-8" id="dashboard-view">
      {/* Intro Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-display font-bold dark:text-white text-slate-900 tracking-tight">
            Dashboard
          </h1>
          <p className="dark:text-slate-400 text-slate-500 text-sm mt-1 font-medium">
            Transcribe, analyze, and keep track of all meeting action items securely.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleAnalyzeSample}
            disabled={isUploading || isRecording}
            className="px-4 py-2 dark:bg-[#111827] bg-white hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 dark:text-slate-200 text-slate-700 text-xs font-semibold rounded-2xl border dark:border-slate-800 border-slate-200 transition-all cursor-pointer flex items-center gap-2 shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>Process Mock Sample</span>
          </button>
        </div>
      </div>

      {/* Stats Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            title: 'Total Meetings',
            value: stats.totalMeetings,
            desc: 'Sessions registered',
            icon: <Calendar className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />,
            border: 'dark:border-indigo-500/10 border-indigo-500/10 dark:hover:border-indigo-500/30 hover:border-indigo-500/30',
          },
          {
            title: 'Minutes Recorded',
            value: formatDuration(stats.totalDuration),
            desc: 'Aggregate audio processing',
            icon: <Clock className="w-5 h-5 text-emerald-500 dark:text-emerald-400" />,
            border: 'dark:border-emerald-500/10 border-emerald-500/10 dark:hover:border-emerald-500/30 hover:border-emerald-500/30',
          },
          {
            title: 'Completed Tasks',
            value: stats.completedActions,
            desc: 'Action item milestones achieved',
            icon: <CheckCircle2 className="w-5 h-5 text-blue-500 dark:text-blue-400" />,
            border: 'dark:border-blue-500/10 border-blue-500/10 dark:hover:border-blue-500/30 hover:border-blue-500/30',
          },
          {
            title: 'Pending Action Items',
            value: stats.pendingActions,
            desc: 'Awaiting completion tags',
            icon: <ListTodo className="w-5 h-5 text-rose-500 dark:text-rose-400" />,
            border: 'dark:border-rose-500/10 border-rose-500/10 dark:hover:border-rose-500/30 hover:border-rose-500/30',
          },
        ].map((card, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className={`dark:bg-[#111827] bg-white border ${card.border} rounded-3xl p-6 shadow-sm hover:shadow-md transition-all`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs dark:text-slate-400 text-slate-500 font-bold uppercase tracking-wider">
                {card.title}
              </span>
              <div className="p-2.5 rounded-xl dark:bg-[#0b0f19] bg-slate-50 border dark:border-slate-800 border-slate-100">
                {card.icon}
              </div>
            </div>
            <div className="mt-4">
              <h3 className="text-3xl font-display font-bold dark:text-white text-slate-900 tracking-tight">
                {card.value}
              </h3>
              <p className="text-[11px] dark:text-slate-500 text-slate-500 font-semibold mt-1">
                {card.desc}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Main Upload and Live Recording Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upload Card */}
        <div className="lg:col-span-8 dark:bg-[#111827] bg-white border dark:border-slate-800 border-slate-200 rounded-3xl p-6 relative overflow-hidden flex flex-col justify-between min-h-[340px] shadow-sm">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/5 rounded-full blur-3xl pointer-events-none" />

          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-display font-bold dark:text-white text-slate-900">
                Transcribe New Meeting
              </h2>
              <span className="text-[11px] dark:bg-[#0b0f19] bg-indigo-50 dark:text-indigo-400 text-indigo-600 font-bold px-2.5 py-1 rounded-full border dark:border-indigo-500/20 border-indigo-200">
                Powered by Gemini 2.5 Flash
              </span>
            </div>
            <p className="dark:text-slate-400 text-slate-500 text-sm mb-6 font-medium">
              Upload a recorded meeting audio file or capture audio directly from your mic.
            </p>
          </div>

          <AnimatePresence mode="wait">
            {isUploading ? (
              <motion.div
                key="uploading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center p-8 dark:bg-[#0b0f19]/60 bg-slate-50/60 rounded-2xl border dark:border-slate-800 border-slate-200"
              >
                <Loader2 className="w-10 h-10 text-indigo-500 animate-spin mb-4" />
                <h4 className="text-base font-semibold dark:text-white text-slate-900">Processing Meeting Intelligence</h4>
                <p className="text-xs dark:text-slate-400 text-slate-500 text-center max-w-xs mt-1.5 font-medium">
                  Gemini is transcribing, structuralizing discussion points, risks, and extracting action items...
                </p>
                <div className="w-full max-w-xs dark:bg-slate-800 bg-slate-200 h-1.5 rounded-full mt-5 overflow-hidden border dark:border-slate-700/30 border-slate-300/30">
                  <motion.div
                    className="bg-indigo-500 h-full rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${uploadProgress}%` }}
                    transition={{ ease: 'easeInOut' }}
                  />
                </div>
                <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-mono mt-2 font-bold">
                  {uploadProgress}% Analyzing
                </span>
              </motion.div>
            ) : isRecording ? (
              <motion.div
                key="recording"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col items-center justify-center p-8 dark:bg-rose-950/20 bg-rose-50/40 border border-rose-500/20 rounded-2xl"
              >
                <div className="relative mb-6">
                  <div className="absolute inset-0 bg-rose-500/20 rounded-full blur-xl scale-125 animate-ping" />
                  <div className="relative p-4 bg-rose-600 rounded-full text-white">
                    <Mic className="w-6 h-6 animate-pulse" />
                  </div>
                </div>

                <span className="text-3xl font-mono font-bold dark:text-white text-slate-900 leading-none">
                  {formatTime(recordingTime)}
                </span>
                <span className="text-xs dark:text-rose-400 text-rose-600 font-bold uppercase tracking-wider mt-2">
                  Recording Live Meeting Audio...
                </span>

                {/* Animated Waveform */}
                <div className="flex items-center justify-center gap-1.5 mt-6 h-10 w-full max-w-xs">
                  {waveformData.map((val, idx) => (
                    <motion.div
                      key={idx}
                      className="bg-rose-500 w-1 rounded-full"
                      animate={{ height: `${val * 1.5}px` }}
                      transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                    />
                  ))}
                </div>

                <button
                  onClick={stopRecording}
                  className="mt-6 flex items-center gap-2 px-5 py-2.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-rose-600/10 cursor-pointer transition-all"
                >
                  <Square className="w-4 h-4 fill-white" />
                  <span>Stop & Process Audio</span>
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="dropzone"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`flex-1 flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-2xl transition-all cursor-pointer ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-500/5'
                    : 'dark:border-slate-800 border-slate-300 dark:bg-[#0b0f19]/40 bg-slate-50/40 dark:hover:border-slate-700 hover:border-slate-400 dark:hover:bg-[#0b0f19]/60 hover:bg-slate-50/80'
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept=".mp3,.wav,.m4a,.mp4,.ogg"
                  className="hidden"
                />
                <div className="p-3 dark:bg-[#111827] bg-white border dark:border-slate-800 border-slate-200 rounded-2xl text-indigo-500 dark:text-indigo-400 mb-4 shadow-sm">
                  <Upload className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-semibold dark:text-white text-slate-900">Drag & drop your meeting audio here</h4>
                <p className="text-xs dark:text-slate-500 text-slate-500 text-center max-w-xs mt-1.5 leading-relaxed font-medium">
                  Supports MP3, WAV, M4A, OGG, or MP4 audio format. Up to 25MB file size limit.
                </p>
                <div className="flex items-center gap-2 mt-5 text-[11px] text-indigo-600 dark:text-indigo-400 font-bold dark:bg-indigo-500/5 bg-indigo-50 px-3 py-1 rounded-full border dark:border-indigo-500/10 border-indigo-200">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Click to select file from finder</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Live Recorder Quick Trigger Card */}
        <div className="lg:col-span-4 dark:bg-[#111827] bg-white border dark:border-slate-800 border-slate-200 rounded-3xl p-6 flex flex-col justify-between relative overflow-hidden min-h-[340px] shadow-sm">
          <div className="absolute top-0 left-0 w-48 h-48 bg-rose-600/5 rounded-full blur-2xl pointer-events-none" />

          <div>
            <h2 className="text-xl font-display font-bold dark:text-white text-slate-900 mb-2">
              Mic Recorder
            </h2>
            <p className="dark:text-slate-400 text-slate-500 text-sm leading-relaxed mb-6 font-medium">
              No recorded audio file? Record your discussion live directly from your web browser! Perfect for in-person syncs.
            </p>
          </div>

          <div className="dark:bg-[#0b0f19]/50 bg-amber-50/50 rounded-2xl p-4 border dark:border-slate-800 border-amber-100 mb-6 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
            <p className="text-[11px] dark:text-slate-400 text-slate-600 leading-normal font-medium">
              Ensure you grant ScribeAI microphone access inside your browser address bar prior to recording.
            </p>
          </div>

          <button
            onClick={startRecording}
            disabled={isRecording || isUploading}
            className="w-full flex items-center justify-center gap-2.5 py-3.5 bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 disabled:opacity-50 text-white font-semibold rounded-2xl transition-all shadow-md shadow-rose-600/5 cursor-pointer disabled:cursor-not-allowed group"
          >
            <Mic className="w-5 h-5 group-hover:scale-110 transition-transform" />
            <span>Record Live Meeting</span>
          </button>
        </div>
      </div>

      {/* Analytics Charts & Recent Meetings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Charts Container */}
        <div className="lg:col-span-7 dark:bg-[#111827] bg-white border dark:border-slate-800 border-slate-200 rounded-3xl p-6 flex flex-col justify-between min-h-[350px] shadow-sm">
          <div>
            <h3 className="text-lg font-display font-bold dark:text-white text-slate-900 mb-1">
              Analytics Dashboard
            </h3>
            <p className="dark:text-slate-400 text-slate-500 text-xs mb-6 font-medium">
              Overview of productivity indices, status tracking, and meeting volume.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 flex-1">
            {/* Meetings Volume BarChart */}
            <div className="flex flex-col h-full">
              <span className="text-xs dark:text-slate-400 text-slate-500 font-bold mb-4 block">Meeting Frequency</span>
              <div className="flex-1 min-h-[160px] w-full">
                {stats.meetingsByMonth.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs dark:text-slate-600 text-slate-400 font-medium">
                    No records to chart
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.meetingsByMonth} margin={{ top: 5, right: 5, left: -25, bottom: 5 }}>
                      <XAxis dataKey="month" stroke="#64748b" fontSize={10} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '12px' }}
                        itemStyle={{ color: '#f8fafc', fontSize: '11px' }}
                        labelStyle={{ color: '#94a3b8', fontSize: '10px', fontWeight: 'bold' }}
                      />
                      <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Actions Priority Donut Chart */}
            <div className="flex flex-col h-full">
              <span className="text-xs dark:text-slate-400 text-slate-500 font-bold mb-4 block">Action Items Priority</span>
              <div className="flex-1 min-h-[160px] w-full relative flex items-center justify-center">
                {stats.actionsByPriority.every((item) => item.value === 0) ? (
                  <div className="text-xs dark:text-slate-600 text-slate-400 font-medium">No action items yet</div>
                ) : (
                  <>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.actionsByPriority}
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={65}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {stats.actionsByPriority.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={PRIORITY_COLORS[entry.name as 'High' | 'Medium' | 'Low']} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: '#111827', borderColor: '#334155', borderRadius: '12px' }}
                          itemStyle={{ fontSize: '11px', color: '#f8fafc' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-[10px] dark:text-slate-500 text-slate-400 uppercase tracking-wider font-bold">Total</span>
                      <span className="text-lg font-bold dark:text-white text-slate-900">
                        {stats.actionsByPriority.reduce((acc, curr) => acc + curr.value, 0)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Recent Meetings Card */}
        <div className="lg:col-span-5 dark:bg-[#111827] bg-white border dark:border-slate-800 border-slate-200 rounded-3xl p-6 flex flex-col justify-between min-h-[350px] shadow-sm">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-lg font-display font-bold dark:text-white text-slate-900">
                Recent Meetings
              </h3>
              <button
                onClick={() => setView('history')}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 transition-colors font-bold flex items-center gap-1 cursor-pointer"
              >
                <span>View all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="dark:text-slate-400 text-slate-500 text-xs mb-6 font-medium">
              Select a meeting below to explore its transcription, decisions, and chat.
            </p>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[220px] pr-1">
            {meetings.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-6 border border-dashed dark:border-slate-800 border-slate-200 rounded-2xl text-center">
                <p className="text-xs dark:text-slate-500 text-slate-400 font-medium leading-relaxed">
                  No meetings cataloged. Upload an audio recording or record live to get started!
                </p>
              </div>
            ) : (
              meetings.slice(-4).reverse().map((meeting) => {
                const completedCount = meeting.actionItems.filter((i) => i.status === 'Completed').length;
                const totalCount = meeting.actionItems.length;

                return (
                  <button
                    key={meeting.id}
                    onClick={() => {
                      setSelectedMeetingId(meeting.id);
                      setView('meeting-detail');
                    }}
                    className="w-full text-left p-3.5 dark:bg-[#0b0f19]/60 bg-slate-50/80 border dark:border-slate-800 border-slate-100 hover:border-indigo-500/50 dark:hover:border-indigo-500/50 hover:bg-white dark:hover:bg-[#0b0f19]/95 rounded-2xl transition-all flex items-center justify-between group cursor-pointer shadow-sm"
                  >
                    <div className="flex-1 min-w-0 pr-3">
                      <h4 className="text-xs font-bold dark:text-white text-slate-900 truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {meeting.title}
                      </h4>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="text-[10px] dark:text-slate-400 text-slate-500 font-bold flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          {meeting.date}
                        </span>
                        <span className="text-[10px] dark:text-slate-400 text-slate-500 font-bold flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {formatDuration(meeting.duration)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end shrink-0">
                      <span className="text-[9px] dark:text-slate-500 text-slate-400 font-bold uppercase tracking-wider mb-1">
                        Actions
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        completedCount === totalCount && totalCount > 0
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                          : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
                      }`}>
                        {completedCount}/{totalCount}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
