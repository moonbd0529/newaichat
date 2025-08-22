import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { User } from "@shared/schema";

interface UsersTableProps {
  onMessageUser: (telegramId: string) => void;
}

export default function UsersTable({ onMessageUser }: UsersTableProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: ['/api/users'],
    refetchInterval: 30000
  });

  const filteredUsers = users?.filter((user: any) =>
    user.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.telegramId?.includes(searchTerm)
  ) || [];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200" data-testid="users-table">
      <div className="p-6 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">User Management</h2>
          <div className="flex items-center space-x-3">
            <div className="relative">
              <Input
                type="text"
                placeholder="Search users..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-gray-100 rounded-lg px-4 py-2 pl-10 focus:outline-none focus:ring-2 focus:ring-messenger-blue"
                data-testid="input-search-users"
              />
              <i className="fas fa-search absolute left-3 top-2.5 text-gray-400"></i>
            </div>
            <Button
              className="bg-messenger-blue text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
              data-testid="button-export-users"
            >
              <i className="fas fa-download mr-2"></i>Export
            </Button>
          </div>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        {isLoading ? (
          <div className="p-6">
            <div className="animate-pulse space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded"></div>
                    <div className="h-3 bg-gray-200 rounded w-3/4"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Telegram ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Join Date</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invite Link</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user: any) => (
                  <tr key={user.id} className="hover:bg-gray-50" data-testid={`row-user-${user.id}`}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                          <i className="fas fa-user text-gray-600"></i>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900" data-testid={`text-user-name-${user.id}`}>
                            {user.fullName || 'Unknown User'}
                          </div>
                          <div className="text-sm text-gray-500" data-testid={`text-username-${user.id}`}>
                            @{user.username || 'no_username'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900" data-testid={`text-telegram-id-${user.id}`}>
                      {user.telegramId}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900" data-testid={`text-join-date-${user.id}`}>
                      {user.joinDate ? new Date(user.joinDate).toLocaleDateString() : 'Unknown'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500" data-testid={`text-invite-link-${user.id}`}>
                      {user.inviteLink || 'Direct'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        user.isOnline 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-gray-100 text-gray-800'
                      }`} data-testid={`status-${user.id}`}>
                        <div className={`w-2 h-2 ${user.isOnline ? 'bg-green-400' : 'bg-gray-400'} rounded-full mr-1`}></div>
                        {user.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button 
                        className="text-messenger-blue hover:text-blue-600"
                        onClick={() => onMessageUser(user.telegramId)}
                        title="Send Message"
                        data-testid={`button-message-user-${user.id}`}
                      >
                        <i className="fas fa-comment"></i>
                      </button>
                      <button 
                        className="text-gray-600 hover:text-gray-900"
                        title="View Details"
                        data-testid={`button-view-user-${user.id}`}
                      >
                        <i className="fas fa-eye"></i>
                      </button>
                      <button 
                        className="text-red-600 hover:text-red-800"
                        title="Block User"
                        data-testid={`button-block-user-${user.id}`}
                      >
                        <i className="fas fa-ban"></i>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500" data-testid="text-no-users">
                    {searchTerm ? 'No users found matching your search.' : 'No users yet.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
