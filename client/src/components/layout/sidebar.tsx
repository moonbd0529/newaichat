import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { 
  Home, 
  Users, 
  MessageSquare, 
  Link, 
  Settings,
  UserPlus,
  MessageCircle
} from "lucide-react";
import type { StatsResponse } from "@shared/api-types";

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export default function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const { data: stats } = useQuery<StatsResponse>({
    queryKey: ['/api/stats'],
    refetchInterval: 10000
  });

  const navItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: Home,
      badge: null
    },
    {
      id: 'users',
      label: 'Users',
      icon: Users,
      badge: stats?.todayJoins || 0,
      badgeType: 'new-users'
    },
    {
      id: 'messenger',
      label: 'Messenger',
      icon: MessageSquare,
      badge: stats?.unreadMessages || 0,
      badgeType: 'unread-messages'
    },
    {
      id: 'invite-links',
      label: 'Invite Links',
      icon: Link,
      badge: null
    },
    {
      id: 'bot-config',
      label: 'Bot Config',
      icon: Settings,
      badge: null
    }
  ];

  return (
    <aside className={`bg-white border-r border-gray-200 transition-all duration-300 ${
      isCollapsed ? 'w-16' : 'w-64'
    }`} data-testid="sidebar">
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            {!isCollapsed && (
              <h1 className="text-xl font-bold text-gray-900">BotLink</h1>
            )}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              
              return (
                <li key={item.id}>
                  <button
                    onClick={() => onTabChange(item.id)}
                    className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                    title={isCollapsed ? item.label : undefined}
                  >
                    <div className="relative">
                      <Icon className="w-5 h-5" />
                      {/* New User Indicator */}
                      {item.badgeType === 'new-users' && item.badge > 0 && (
                        <span className="absolute -top-2 -right-2 bg-green-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center animate-pulse">
                          <UserPlus className="w-3 h-3" />
                        </span>
                      )}
                      {/* Unread Messages Indicator */}
                      {item.badgeType === 'unread-messages' && item.badge > 0 && (
                        <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center animate-pulse">
                          <MessageCircle className="w-3 h-3" />
                        </span>
                      )}
                    </div>
                    
                    {!isCollapsed && (
                      <div className="flex items-center justify-between flex-1">
                        <span className="font-medium">{item.label}</span>
                        {item.badge && item.badge > 0 && (
                          <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                            item.badgeType === 'new-users' 
                              ? 'bg-green-100 text-green-700' 
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {item.badge}
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer */}
        {!isCollapsed && (
          <div className="p-4 border-t border-gray-200">
            <div className="text-center">
              <p className="text-xs text-gray-500">BotLink Connect</p>
              <p className="text-xs text-gray-400">v1.0.0</p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
