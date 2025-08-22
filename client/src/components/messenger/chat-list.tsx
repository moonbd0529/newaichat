import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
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
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-full"
            data-testid="button-new-chat"
          >
            <i className="fas fa-edit"></i>
          </button>
        </div>
        <div className="relative">
          <Input
            type="text"
            placeholder="Search conversations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-gray-100 rounded-full px-4 py-2 pl-10 text-sm focus:outline-none focus:ring-2 focus:ring-messenger-blue"
            data-testid="input-search-chats"
          />
          <i className="fas fa-search absolute left-3 top-2.5 text-gray-400 text-sm"></i>
        </div>
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {filteredUsers.length > 0 ? (
          filteredUsers.map((user: any) => (
            <div
              key={user.id}
              className={`p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 ${
                selectedUser === user.telegramId ? 'bg-blue-50 border-l-4 border-l-messenger-blue' : ''
              }`}
              onClick={() => onSelectUser(user.telegramId)}
              data-testid={`chat-item-${user.id}`}
            >
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className="w-12 h-12 bg-gray-300 rounded-full flex items-center justify-center">
                    <i className="fas fa-user text-gray-600"></i>
                  </div>
                  {user.isOnline && (
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-online-green rounded-full border-2 border-white"></div>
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
                    Click to start conversation...
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-gray-400" data-testid={`text-chat-username-${user.id}`}>
                      @{user.username || 'no_username'}
                    </span>
                    {/* Show unread message count if available */}
                    <span className="bg-messenger-blue text-white text-xs px-2 py-1 rounded-full opacity-0">
                      0
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="p-4 text-center text-gray-500" data-testid="text-no-chats">
            {searchTerm ? 'No conversations found.' : 'No users to chat with yet.'}
          </div>
        )}
      </div>
    </div>
  );
}
