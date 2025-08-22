import { Button } from "@/components/ui/button";
import { Bell, BellOff } from "lucide-react";
import type { User, Message } from "@shared/schema";

interface MessagePopupProps {
  user: User;
  message: Message;
  onClose: () => void;
  onReply: () => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
}

export default function MessagePopup({ 
  user, 
  message, 
  onClose, 
  onReply, 
  soundEnabled = true,
  onToggleSound 
}: MessagePopupProps) {
  return (
    <div className="fixed bottom-4 right-4 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50 animate-in slide-in-from-bottom-2" data-testid="message-popup">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-blue-600 text-sm font-medium">
                {user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
              </span>
            </div>
            <div>
              <h4 className="font-medium text-gray-900" data-testid="text-popup-user-name">
                {user.fullName || 'Unknown User'}
              </h4>
              <p className="text-xs text-gray-500" data-testid="text-popup-username">
                @{user.username || 'no_username'}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {onToggleSound && (
              <button 
                className="text-gray-400 hover:text-gray-600 p-1"
                onClick={onToggleSound}
                title={soundEnabled ? "Disable sound" : "Enable sound"}
              >
                {soundEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
              </button>
            )}
            <button 
              className="text-gray-400 hover:text-gray-600 p-1"
              onClick={onClose}
              data-testid="button-close-popup"
            >
              <span className="text-lg">×</span>
            </button>
          </div>
        </div>
      </div>
      
      <div className="p-4">
        <div className="bg-gray-50 rounded-lg p-3 mb-3 border border-gray-100">
          {message.messageType === 'photo' && message.mediaUrl && (
            <img 
              src={message.mediaUrl} 
              alt="Shared image" 
              className="rounded w-full h-20 object-cover mb-2"
            />
          )}
          {message.messageType === 'video' && message.mediaUrl && (
            <div className="w-full h-20 bg-gray-200 rounded mb-2 flex items-center justify-center">
              <span className="text-gray-500 text-sm">📹 Video Message</span>
            </div>
          )}
          {message.messageType === 'voice' && message.mediaUrl && (
            <div className="w-full h-20 bg-gray-200 rounded mb-2 flex items-center justify-center">
              <span className="text-gray-500 text-sm">🎤 Voice Message</span>
            </div>
          )}
          <p className="text-sm text-gray-900" data-testid="text-popup-message">
            {message.content || `Sent a ${message.messageType}`}
          </p>
          <span className="text-xs text-gray-500 mt-1 block">
            {message.timestamp ? new Date(message.timestamp).toLocaleTimeString() : 'Just now'}
          </span>
        </div>
        
        <div className="flex space-x-2">
          <Button 
            onClick={onReply}
            className="flex-1 bg-blue-500 text-white text-sm py-2 rounded-md hover:bg-blue-600 transition-colors"
            data-testid="button-reply"
          >
            Reply
          </Button>
          <Button 
            onClick={onClose}
            variant="outline"
            className="px-4 py-2 text-gray-600 text-sm hover:bg-gray-100 rounded-md transition-colors"
            data-testid="button-mark-read"
          >
            Mark as Read
          </Button>
        </div>
      </div>
    </div>
  );
}
