export interface StatsResponse {
  todayJoins: number;
  weeklyJoins: number;
  totalUsers: number;
  onlineUsers: number;
  unreadMessages: number;
}

export interface RecentActivity {
  type: 'message' | 'user_join';
  timestamp: Date | string;
  data: any;
}

export interface UnreadCountResponse {
  count: number;
}