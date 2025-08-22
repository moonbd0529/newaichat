import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWebSocket } from "@/hooks/use-websocket";
import type { User, Message } from "@shared/schema";

interface ChatAreaProps {
  selectedUser: string | null;
}

export default function ChatArea({ selectedUser }: ChatAreaProps) {
  const [messageText, setMessageText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const { sendMessage } = useWebSocket();

  const { data: messages, isLoading } = useQuery<Message[]>({
    queryKey: ['/api/messages', selectedUser],
    enabled: !!selectedUser,
    refetchInterval: 1000,
    staleTime: 0
  });

  const { data: users } = useQuery<User[]>({
    queryKey: ['/api/users'],
    enabled: !!selectedUser,
    refetchInterval: 5000
  });

  const user = users?.find((u: User) => u.telegramId === selectedUser);

  const sendMessageMutation = useMutation({
    mutationFn: async (messageData: any) => {
      // Send via WebSocket for real-time delivery
      sendMessage(messageData);
      return messageData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/messages', selectedUser] });
      queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
      queryClient.invalidateQueries({ queryKey: ['/api/recent-activity'] });
      setMessageText("");
    }
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() || !selectedUser) return;

    sendMessageMutation.mutate({
      type: 'send_message',
      telegramId: selectedUser,
      content: messageText.trim(),
      messageType: 'text',
      isFromAdmin: true
    });
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(e);
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!selectedUser) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      
      if (response.ok) {
        const result = await response.json();
        
        let messageType = 'file';
        if (file.type.startsWith('image/')) messageType = 'photo';
        else if (file.type.startsWith('video/')) messageType = 'video';
        else if (file.type.startsWith('audio/')) messageType = 'voice';
        
        sendMessageMutation.mutate({
          type: 'send_message',
          telegramId: selectedUser,
          content: file.name,
          messageType,
          mediaUrl: result.url,
          isFromAdmin: true
        });
      }
    } catch (error) {
      console.error('File upload failed:', error);
    }
  };

  if (!selectedUser) {
    return (
      <div className="flex-1 flex items-center justify-center bg-chat-bg" data-testid="chat-area-empty">
        <div className="text-center text-gray-500">
          <i className="fas fa-comments text-6xl text-gray-300 mb-4"></i>
          <h3 className="text-xl font-medium mb-2">Select a conversation</h3>
          <p>Choose a user from the chat list to start messaging</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col" data-testid="chat-area">
      {/* Chat Header */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="relative">
              <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                <i className="fas fa-user text-gray-600"></i>
              </div>
              {user && user.isOnline && (
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-online-green rounded-full border-2 border-white"></div>
              )}
            </div>
            <div>
              <h3 className="font-semibold text-gray-900" data-testid="text-chat-user-name">
                {user ? user.fullName || 'Unknown User' : 'Unknown User'}
              </h3>
              <p className="text-sm text-gray-600" data-testid="text-chat-user-status">
                {user && user.isOnline ? 'Active now' : user && user.lastSeen ? `Last seen ${new Date(user.lastSeen).toLocaleString()}` : 'Unknown status'}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button 
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-full"
              data-testid="button-call-user"
            >
              <i className="fas fa-phone"></i>
            </button>
            <button 
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-full"
              data-testid="button-video-call"
            >
              <i className="fas fa-video"></i>
            </button>
            <button 
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-full"
              data-testid="button-chat-info"
            >
              <i className="fas fa-info-circle"></i>
            </button>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 bg-chat-bg" data-testid="messages-container">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-messenger-blue"></div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages && messages.length > 0 ? (
              messages.map((message: any) => (
                <div
                  key={message.id}
                  className={`flex items-start space-x-2 ${
                    message.isFromAdmin ? 'justify-end' : ''
                  }`}
                  data-testid={`message-${message.id}`}
                >
                  {!message.isFromAdmin && (
                    <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center flex-shrink-0">
                      <i className="fas fa-user text-gray-600 text-xs"></i>
                    </div>
                  )}
                  
                  <div className="max-w-xs lg:max-w-md">
                    <div className={`rounded-2xl px-4 py-2 shadow-sm ${
                      message.isFromAdmin 
                        ? 'bg-messenger-blue text-white' 
                        : 'bg-white text-gray-900'
                    }`}>
                      {message.messageType === 'photo' && message.mediaUrl && (
                        <img 
                          src={message.mediaUrl} 
                          alt="Shared image" 
                          className="rounded-xl w-full h-auto mb-2 max-w-xs"
                        />
                      )}
                      {message.messageType === 'video' && message.mediaUrl && (
                        <video 
                          src={message.mediaUrl} 
                          controls 
                          className="rounded-xl w-full h-auto mb-2 max-w-xs"
                        />
                      )}
                      {message.messageType === 'voice' && message.mediaUrl && (
                        <audio 
                          src={message.mediaUrl} 
                          controls 
                          className="mb-2"
                        />
                      )}
                      <p className="text-sm">{message.content}</p>
                    </div>
                    <span className={`text-xs text-gray-500 mt-1 block ${
                      message.isFromAdmin ? 'text-right mr-4' : 'ml-4'
                    }`}>
                      {message.timestamp ? new Date(message.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ''}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center text-gray-500 py-8" data-testid="text-no-messages">
                <i className="fas fa-comment text-3xl text-gray-300 mb-2"></i>
                <p>No messages yet. Start the conversation!</p>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Message Input */}
      <div className="bg-white border-t border-gray-200 p-4">
        <form onSubmit={handleSendMessage} className="flex items-center space-x-3">
          <button 
            type="button"
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-full"
            onClick={() => fileInputRef.current?.click()}
            data-testid="button-attach-file"
          >
            <i className="fas fa-plus"></i>
          </button>
          
          <button 
            type="button"
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-full"
            onClick={() => fileInputRef.current?.click()}
            data-testid="button-attach-image"
          >
            <i className="fas fa-image"></i>
          </button>
          
          <button 
            type="button"
            className="p-2 text-gray-600 hover:bg-gray-100 rounded-full"
            data-testid="button-attach-gif"
          >
            <i className="fas fa-gif text-lg"></i>
          </button>
          
          <div className="flex-1 relative">
            <Input
              type="text"
              placeholder="Type a message..."
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyPress={handleKeyPress}
              className="w-full bg-gray-100 rounded-full px-4 py-2 pr-20 focus:outline-none focus:ring-2 focus:ring-messenger-blue"
              data-testid="input-message"
            />
            <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center space-x-1">
              <button 
                type="button"
                className="p-1 text-gray-600 hover:text-messenger-blue"
                data-testid="button-add-emoji"
              >
                <i className="fas fa-smile"></i>
              </button>
              <button 
                type="button"
                className={`p-1 ${isRecording ? 'text-red-600' : 'text-gray-600'} hover:text-messenger-blue`}
                onClick={() => setIsRecording(!isRecording)}
                data-testid="button-record-voice"
              >
                <i className="fas fa-microphone"></i>
              </button>
            </div>
          </div>
          
          <Button
            type="submit"
            disabled={!messageText.trim() || sendMessageMutation.isPending}
            className="p-2 bg-messenger-blue text-white rounded-full hover:bg-blue-600 transition-colors disabled:opacity-50"
            data-testid="button-send-message"
          >
            <i className="fas fa-paper-plane"></i>
          </Button>
        </form>
        
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*,audio/*"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              handleFileUpload(file);
            }
          }}
          className="hidden"
        />
      </div>
    </div>
  );
}
