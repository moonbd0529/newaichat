import { useState } from "react";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/topbar";
import StatsCards from "@/components/dashboard/stats-cards";
import RecentActivity from "@/components/dashboard/recent-activity";
import UsersTable from "@/components/users/users-table";
import ChatList from "@/components/messenger/chat-list";
import ChatArea from "@/components/messenger/chat-area";
import MessagePopup from "@/components/messenger/message-popup";
import LinkGenerator from "@/components/invite-links/link-generator";
import ConfigForm from "@/components/bot-config/config-form";
import { useWebSocket } from "@/hooks/use-websocket";
import { useNotifications } from "@/hooks/use-notifications";

type TabType = 'dashboard' | 'users' | 'messenger' | 'invite-links' | 'bot-config';

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [selectedChatUser, setSelectedChatUser] = useState<string | null>(null);
  
  // Initialize WebSocket connection
  useWebSocket();
  
  // Initialize notifications
  const { showPopup, hidePopup, popupData, soundEnabled, toggleSound } = useNotifications();

  const renderMainContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <main className="flex-1 overflow-auto p-6" data-testid="dashboard-content">
            <StatsCards />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
              <RecentActivity />
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  <button 
                    className="w-full bg-messenger-blue text-white px-4 py-3 rounded-lg hover:bg-blue-600 transition-colors font-medium"
                    onClick={() => setActiveTab('invite-links')}
                    data-testid="button-create-invite-link"
                  >
                    <i className="fas fa-plus mr-2"></i>Create New Invite Link
                  </button>
                  <button 
                    className="w-full bg-gray-100 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                    onClick={() => setActiveTab('messenger')}
                    data-testid="button-broadcast-message"
                  >
                    <i className="fas fa-bullhorn mr-2"></i>Open Messenger
                  </button>
                  <button 
                    className="w-full bg-gray-100 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-200 transition-colors font-medium"
                    data-testid="button-export-data"
                  >
                    <i className="fas fa-download mr-2"></i>Export User Data
                  </button>
                </div>
              </div>
            </div>
          </main>
        );
      
      case 'users':
        return (
          <main className="flex-1 overflow-auto p-6" data-testid="users-content">
            <UsersTable onMessageUser={(telegramId) => {
              setSelectedChatUser(telegramId);
              setActiveTab('messenger');
            }} />
          </main>
        );
      
      case 'messenger':
        return (
          <main className="flex-1 overflow-hidden" data-testid="messenger-content">
            <div className="flex h-full">
              <ChatList 
                selectedUser={selectedChatUser}
                onSelectUser={setSelectedChatUser}
              />
              <ChatArea selectedUser={selectedChatUser} />
            </div>
          </main>
        );
      
      case 'invite-links':
        return (
          <main className="flex-1 overflow-auto p-6" data-testid="invite-links-content">
            <LinkGenerator />
          </main>
        );
      
      case 'bot-config':
        return (
          <main className="flex-1 overflow-auto p-6" data-testid="bot-config-content">
            <ConfigForm />
          </main>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar 
          activeTab={activeTab} 
          onNavigateToMessenger={(telegramId) => {
            if (telegramId) {
              setSelectedChatUser(telegramId);
            }
            setActiveTab('messenger');
          }}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
        />
        {renderMainContent()}
      </div>

      {showPopup && popupData && (
        <MessagePopup
          user={popupData.user}
          message={popupData.message}
          onClose={hidePopup}
          onReply={() => {
            setSelectedChatUser(popupData.user.telegramId);
            setActiveTab('messenger');
            hidePopup();
          }}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
        />
      )}
    </div>
  );
}
