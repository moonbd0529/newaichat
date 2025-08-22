import { useQuery } from "@tanstack/react-query";
import type { StatsResponse } from "@shared/api-types";

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: 'dashboard' | 'users' | 'messenger' | 'invite-links' | 'bot-config') => void;
}

export default function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const { data: stats } = useQuery<StatsResponse>({
    queryKey: ['/api/stats'],
    refetchInterval: 30000 // Refresh every 30 seconds
  });

  const getTabClass = (tab: string) => {
    return activeTab === tab
      ? "flex items-center space-x-3 px-4 py-3 text-messenger-blue bg-blue-50 rounded-lg transition-colors"
      : "flex items-center space-x-3 px-4 py-3 text-gray-600 hover:text-messenger-blue hover:bg-gray-50 rounded-lg transition-colors";
  };

  return (
    <div className="w-64 bg-white shadow-lg flex-shrink-0 hidden lg:block" data-testid="sidebar">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-messenger-blue rounded-lg flex items-center justify-center">
            <i className="fab fa-telegram-plane text-white text-xl"></i>
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Bot Manager</h1>
            <p className="text-sm text-gray-500">Admin Panel</p>
          </div>
        </div>
      </div>
      
      <nav className="mt-6">
        <div className="px-6 space-y-2">
          <button 
            onClick={() => onTabChange('dashboard')}
            className={getTabClass('dashboard')}
            data-testid="nav-dashboard"
          >
            <i className="fas fa-chart-pie w-5 h-5"></i>
            <span className="font-medium">Dashboard</span>
          </button>
          
          <button 
            onClick={() => onTabChange('users')}
            className={getTabClass('users')}
            data-testid="nav-users"
          >
            <i className="fas fa-users w-5 h-5"></i>
            <span className="font-medium">Users</span>
            {stats && stats.todayJoins && stats.todayJoins > 0 && (
              <span className="ml-auto bg-red-500 text-white text-xs px-2 py-1 rounded-full" data-testid="badge-new-users">
                {stats.todayJoins}
              </span>
            )}
          </button>
          
          <button 
            onClick={() => onTabChange('messenger')}
            className={getTabClass('messenger')}
            data-testid="nav-messenger"
          >
            <i className="fas fa-comments w-5 h-5"></i>
            <span className="font-medium">Messenger</span>
            {stats && stats.unreadMessages && stats.unreadMessages > 0 && (
              <span className="ml-auto bg-red-500 text-white text-xs px-2 py-1 rounded-full" data-testid="badge-unread-messages">
                {stats.unreadMessages}
              </span>
            )}
          </button>
          
          <button 
            onClick={() => onTabChange('invite-links')}
            className={getTabClass('invite-links')}
            data-testid="nav-invite-links"
          >
            <i className="fas fa-link w-5 h-5"></i>
            <span className="font-medium">Invite Links</span>
          </button>
          
          <button 
            onClick={() => onTabChange('bot-config')}
            className={getTabClass('bot-config')}
            data-testid="nav-bot-config"
          >
            <i className="fas fa-cog w-5 h-5"></i>
            <span className="font-medium">Bot Configuration</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
