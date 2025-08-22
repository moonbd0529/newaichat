import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { MessageCircle, UserPlus, Circle } from "lucide-react";
import type { User } from "@shared/schema";
import type { UnreadCountResponse } from "@shared/api-types";

interface ChatListProps {
  selectedUser: string | null;
  onSelectUser: (telegramId: string) => void;
}

export default function ChatList({ selectedUser, onSelectUser }: ChatListProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: users } = useQuery<User[]>({
    queryKey: ['/api/users'],
    refetchInterval: 30000
  });

  const { data: unreadMessages } = useQuery<UnreadCountResponse>({
    queryKey: ['/api/messages/unread/count'],
    refetchInterval: 5000
  });

  // Get all unread counts for users in one query
  const { data: userUnreadCounts } = useQuery({
    queryKey: ['/api/messages/unread/counts'],
    queryFn: async () => {
      if (!users) return {};
      
      const counts: Record<string, number> = {};
      for (const user of users) {
        try {
          const response = await fetch(`/api/messages/unread/count/${user.telegramId}`);
          if (response.ok) {
            const data = await response.json();
            counts[user.telegramId] = data.count;
          }
        } catch (error) {
          counts[user.telegramId] = 0;
        }
      }
      return counts;
    },
    enabled: !!users,
    refetchInterval: 10000
  });

  const filteredUsers = users?.filter((user: any) =>
    user.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.username?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col" data-testid="chat-list">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Chats</h2>
          <button 
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
            data-testid="button-new-chat"
            title="New Chat"
          >
            <MessageCircle className="w-4 h-4" />
          </button>
        </div>
        <div className="relative">
          <Input
            type="text"
            placeholder="Search conversations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-100 rounded-full px-4 py-2 pl-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            data-testid="input-search-chats"
          />
          <svg className="w-4 h-4 absolute left-3 top-2.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {filteredUsers.length > 0 ? (
          filteredUsers.map((user: any) => {
            const hasUnread = (userUnreadCounts?.[user.telegramId] || 0) > 0;
            
            return (
              <div
                key={user.id}
                className={`p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 transition-colors ${
                  selectedUser === user.telegramId ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''
                }`}
                onClick={() => onSelectUser(user.telegramId)}
                data-testid={`chat-item-${user.id}`}
              >
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 text-lg font-medium">
                        {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
                      </span>
                    </div>
                    {/* Online Status */}
                    {user.isOnline && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white">
                        <Circle className="w-2 h-2 text-white" />
                      </div>
                    )}
                    {/* New User Indicator */}
                    {user.joinDate && new Date(user.joinDate).toDateString() === new Date().toDateString() && (
                      <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                        <UserPlus className="w-2 h-2 text-white" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-gray-900 truncate" data-testid={`text-chat-name-${user.id}`}>
                        {user.fullName || 'Unknown User'}
                      </p>
                      <span className="text-xs text-gray-500">
                        {user.lastSeen ? new Date(user.lastSeen).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 truncate">
                      {hasUnread ? `${userUnreadCounts?.[user.telegramId] || 0} unread message${(userUnreadCounts?.[user.telegramId] || 0) > 1 ? 's' : ''}` : 'Click to start conversation...'}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs text-gray-400" data-testid={`text-chat-username-${user.id}`}>
                        @{user.username || 'no_username'}
                      </span>
                      {/* Unread Message Count Badge */}
                      {hasUnread && (
                        <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full font-medium animate-pulse">
                          {userUnreadCounts?.[user.telegramId] || 0}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-4 text-center text-gray-500" data-testid="text-no-chats">
            {searchTerm ? 'No conversations found.' : 'No users to chat with yet.'}
          </div>
        )}
      </div>
    </div>
  );
}
