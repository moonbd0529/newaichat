import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, BellOff } from "lucide-react";
import type { StatsResponse, RecentActivity } from "@shared/api-types";

interface TopBarProps {
  activeTab: string;
  onNavigateToMessenger?: (telegramId?: string) => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
}

export default function TopBar({ activeTab, onNavigateToMessenger, soundEnabled = true, onToggleSound }: TopBarProps) {
  const [showNotifications, setShowNotifications] = useState(false);

  const { data: stats } = useQuery<StatsResponse>({
    queryKey: ['/api/stats'],
    refetchInterval: 30000
  });

  const { data: recentActivity } = useQuery<RecentActivity[]>({
    queryKey: ['/api/recent-activity'],
    refetchInterval: 10000
  });

  const getPageTitle = () => {
    const titleMap = {
      'dashboard': 'Dashboard Overview',
      'users': 'User Management', 
      'messenger': 'Messenger',
      'invite-links': 'Invite Links',
      'bot-config': 'Bot Configuration'
    };
    return titleMap[activeTab as keyof typeof titleMap] || 'Dashboard';
  };

  const totalNotifications = (stats?.todayJoins || 0) + (stats?.unreadMessages || 0);

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4" data-testid="topbar">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <button className="lg:hidden text-gray-600 hover:text-gray-900" data-testid="button-mobile-menu">
            <i className="fas fa-bars text-xl"></i>
          </button>
          <h2 className="text-2xl font-bold text-gray-900" data-testid="text-page-title">
            {getPageTitle()}
          </h2>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Audio Initialization Button */}
          <button 
            className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
            onClick={() => {
              // Trigger audio context initialization
              const event = new Event('click');
              document.dispatchEvent(event);
            }}
            title="Initialize audio for notifications"
            data-testid="button-audio-init"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          </button>
          
          {/* Sound Toggle */}
          {onToggleSound && (
            <button 
              className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
              onClick={onToggleSound}
              title={soundEnabled ? "Disable notification sounds" : "Enable notification sounds"}
              data-testid="button-sound-toggle"
            >
              {soundEnabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
            </button>
          )}
          
          {/* Notification Bell */}
          <div className="relative">
            <button 
              className="relative p-2 text-gray-600 hover:text-gray-900 transition-colors"
              onClick={() => setShowNotifications(!showNotifications)}
              data-testid="button-notifications"
            >
              <i className="fas fa-bell text-xl"></i>
              {totalNotifications > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center" data-testid="badge-total-notifications">
                  {totalNotifications}
                </span>
              )}
            </button>
            
            {/* Notification Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50" data-testid="dropdown-notifications">
                <div className="p-4 border-b border-gray-200">
                  <h3 className="font-semibold text-gray-900">Notifications</h3>
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {recentActivity && recentActivity.length > 0 ? (
                    recentActivity.slice(0, 5).map((activity: any, index: number) => (
                      <div 
                        key={index} 
                        className="p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer" 
                        data-testid={`notification-${index}`}
                        onClick={() => {
                          if (activity.type === 'message' && onNavigateToMessenger) {
                            onNavigateToMessenger(activity.data.telegramId);
                          } else if (activity.type === 'user_join' && onNavigateToMessenger) {
                            onNavigateToMessenger(activity.data.telegramId);
                          }
                          setShowNotifications(false);
                        }}
                      >
                        <div className="flex items-start space-x-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <i className={`fas ${activity.type === 'user_join' ? 'fa-user-plus' : 'fa-message'} text-blue-600 text-sm`}></i>
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-gray-900">
                              {activity.type === 'user_join' 
                                ? `New user joined` 
                                : 'New message received'
                              }
                            </p>
                            <p className="text-xs text-gray-600">
                              {activity.type === 'user_join'
                                ? `${activity.data.fullName || activity.data.username} joined`
                                : `From ${activity.data.telegramId}`
                              }
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              {activity.timestamp ? new Date(activity.timestamp).toLocaleTimeString() : 'Just now'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 text-center text-gray-500" data-testid="text-no-notifications">
                      No notifications
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          
          {/* Admin Profile */}
          <div className="flex items-center space-x-3">
            <img 
              src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=80&h=80" 
              alt="Admin Profile" 
              className="w-8 h-8 rounded-full object-cover" 
              data-testid="img-admin-profile"
            />
            <span className="text-sm font-medium text-gray-900" data-testid="text-admin-name">Admin User</span>
          </div>
        </div>
      </div>
    </header>
  );
}
