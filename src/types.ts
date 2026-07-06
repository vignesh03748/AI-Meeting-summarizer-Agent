export interface User {
  id: string;
  email: string;
  createdAt: string;
}

export interface ActionItem {
  id: string;
  person: string;
  task: string;
  deadline: string;
  priority: 'High' | 'Medium' | 'Low';
  status: 'Pending' | 'Completed';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
}

export interface Meeting {
  id: string;
  userId: string;
  title: string;
  date: string;
  duration: number; // in seconds
  participants: string[];
  transcript: string;
  executiveSummary: string;
  keyDiscussionPoints: string[];
  decisionsTaken: string[];
  risks: string[];
  actionItems: ActionItem[];
  nextMeetingSuggestions?: string;
  overallMeetingOutcome?: string;
  createdAt: string;
  chatHistory: ChatMessage[];
}

export interface DashboardStats {
  totalMeetings: number;
  totalDuration: number; // in seconds
  completedActions: number;
  pendingActions: number;
  meetingsByMonth: { month: string; count: number }[];
  actionsByPriority: { name: string; value: number }[];
}
