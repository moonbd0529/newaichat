import { Button } from "@/components/ui/button";
import type { User, Message } from "@shared/schema";

interface MessagePopupProps {
  user: User;
  message: Message;
  onClose: () => void;
  onReply: () => void;
}

export default function MessagePopup({ user, message, onClose, onReply }: MessagePopupProps) {
  return (
    <div className="fixed bottom-4 right-4 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50 animate-in slide-in-from-bottom-2" data-testid="message-popup">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center">
              <i className="fas fa-user text-gray-600 text-sm"></i>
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
          <button 
            className="text-gray-400 hover:text-gray-600"
            onClick={onClose}
            data-testid="button-close-popup"
          >
            <i className="fas fa-times"></i>
          </button>
        </div>
      </div>
      
      <div className="p-4">
        <div className="bg-gray-100 rounded-lg p-3 mb-3">
          {message.messageType === 'photo' && message.mediaUrl && (
            <img 
              src={message.mediaUrl} 
              alt="Shared image" 
              className="rounded w-full h-20 object-cover mb-2"
            />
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
            className="flex-1 bg-messenger-blue text-white text-sm py-2 rounded-md hover:bg-blue-600 transition-colors"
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
