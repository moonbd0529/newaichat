import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import MessageBubble from './message-bubble';
import ChatInput from './chat-input';
import { Download, User, Bot } from 'lucide-react';

interface ChatAreaProps {
  selectedUser: string | null;
}

interface MediaFile {
  id: string;
  file: File;
  preview: string;
  type: string;
  name: string;
  size: string;
  url?: string;
  serverFilename?: string;
  caption?: string;
}

interface GroupedMediaData {
  files: MediaFile[];
  caption?: string | undefined;
  isGrouped: boolean;
}

export default function ChatArea({ selectedUser }: ChatAreaProps) {
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch messages for selected user
  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['/api/messages', selectedUser],
    enabled: !!selectedUser,
    queryFn: async () => {
      if (!selectedUser) return [];
      const response = await fetch(`/api/messages/${selectedUser}`);
      if (!response.ok) throw new Error('Failed to fetch messages');
      const messages = await response.json();
      
      // Deduplicate messages by content, mediaUrl, and timestamp
      const uniqueMessages = messages.filter((message: any, index: number, self: any[]) => {
        // Create a unique key for each message
        const key = `${message.content || ''}-${message.mediaUrl || ''}-${message.timestamp || ''}-${message.isFromAdmin ? 'admin' : 'user'}`;
        
        // Find the first occurrence of this message
        const firstIndex = self.findIndex((m: any) => {
          const mKey = `${m.content || ''}-${m.mediaUrl || ''}-${m.timestamp || ''}-${m.isFromAdmin ? 'admin' : 'user'}`;
          return mKey === key;
        });
        
        // Only keep the first occurrence
        return index === firstIndex;
      });
      
      // Sort messages by timestamp to ensure proper order
      uniqueMessages.sort((a: any, b: any) => {
        const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return timeA - timeB;
      });
      
      return uniqueMessages;
    }
  });

  // Fetch user info
  const { data: userInfo } = useQuery({
    queryKey: ['/api/users', selectedUser],
    enabled: !!selectedUser,
    queryFn: async () => {
      if (!selectedUser) return null;
      const response = await fetch(`/api/users`);
      if (!response.ok) throw new Error('Failed to fetch users');
      const users = await response.json();
      return users.find((u: any) => u.telegramId === selectedUser);
    }
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId: selectedUser,
          content,
          messageType: 'text',
          isFromAdmin: true
        })
      });
      if (!response.ok) throw new Error('Failed to send message');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/messages', selectedUser] });
      queryClient.invalidateQueries({ queryKey: ['/api/messages/unread/count'] });
      queryClient.invalidateQueries({ queryKey: ['/api/recent-activity'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive"
      });
    }
  });

  // Send media mutation
  const sendMediaMutation = useMutation({
    mutationFn: async (mediaData: GroupedMediaData[]) => {
      console.log('Sending grouped media data:', mediaData);
      const results = [];
      
      for (const group of mediaData) {
        console.log('Processing group:', group);
        
        if (group.isGrouped && group.files.length > 0) {
          // Send grouped media as one message
          const messagePayload = {
            telegramId: selectedUser,
            content: group.caption || '',
            messageType: 'grouped_media',
            mediaFiles: group.files.map(file => ({
              url: file.url,
              type: file.type,
              name: file.name
            })),
            isFromAdmin: true
          };
          
          console.log('Sending grouped media payload:', messagePayload);
          
          const response = await fetch('/api/messages', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(messagePayload)
          });
          
          if (!response.ok) {
            const errorText = await response.text();
            console.error('Grouped media send failed:', response.status, errorText);
            throw new Error(`Failed to send grouped media message: ${response.status}`);
          }
          
          const result = await response.json();
          console.log('Grouped media sent successfully:', result);
          results.push(result);
        } else {
          // Handle single media files (fallback)
          for (const mediaFile of group.files || []) {
            let messageType = mediaFile.type;
            if (mediaFile.type === 'image') messageType = 'photo';
            if (mediaFile.type === 'audio') messageType = 'voice';
            
            const response = await fetch('/api/messages', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                telegramId: selectedUser,
                content: group.caption || '',
                messageType: messageType,
                mediaUrl: mediaFile.url,
                isFromAdmin: true
              })
            });
            
            if (!response.ok) throw new Error('Failed to send media message');
            results.push(await response.json());
          }
        }
      }
      
      return results;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/messages', selectedUser] });
      queryClient.invalidateQueries({ queryKey: ['/api/messages/unread/count'] });
      queryClient.invalidateQueries({ queryKey: ['/api/recent-activity'] });
      
      toast({
        title: "Success",
        description: "Media message sent successfully"
      });
    },
    onError: (error) => {
      console.error('Media send error:', error);
      toast({
        title: "Error",
        description: "Failed to send media message",
        variant: "destructive"
      });
    }
  });

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Mark messages as read when chat is opened
  useEffect(() => {
    if (selectedUser && messages.length > 0) {
      // Mark all unread messages from this user as read
      const unreadMessages = messages.filter((msg: any) => !msg.isRead && !msg.isFromAdmin);
      if (unreadMessages.length > 0) {
        console.log(`Marking ${unreadMessages.length} messages as read for user ${selectedUser}`);
        
        // Mark each unread message as read
        unreadMessages.forEach(async (message: any) => {
          try {
            const response = await fetch(`/api/messages/${message.id}/read`, { method: 'PATCH' });
            if (response.ok) {
              console.log(`Message ${message.id} marked as read`);
              // Invalidate queries to refresh unread count
              queryClient.invalidateQueries({ queryKey: ['/api/messages/unread/count'] });
              queryClient.invalidateQueries({ queryKey: ['/api/stats'] });
            }
          } catch (error) {
            console.error('Failed to mark message as read:', error);
          }
        });
      }
    }
  }, [selectedUser, messages, queryClient]);

  const handleSendMessage = (content: string) => {
    if (!selectedUser) return;
    sendMessageMutation.mutate(content);
  };

  const handleSendMedia = (mediaData: GroupedMediaData[]) => {
    console.log('handleSendMedia called with:', mediaData);
    console.log('selectedUser:', selectedUser);
    
    if (!selectedUser) {
      console.error('No user selected, cannot send media');
      toast({
        title: "Error",
        description: "Please select a user to send media to",
        variant: "destructive"
      });
      return;
    }
    
    console.log('Sending media to user:', selectedUser);
    sendMediaMutation.mutate(mediaData);
  };

  const handleDownload = (url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: "Download started",
      description: `Downloading ${filename}`
    });
  };

  if (!selectedUser) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Select a user to start chatting</h3>
          <p className="text-gray-500">Choose a user from the list to view and send messages</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-500">Loading messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-white">
      {/* Chat Header */}
      <div className="border-b border-gray-200 px-6 py-4">
          <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
            <User className="w-6 h-6 text-blue-600" />
            </div>
            <div>
            <h3 className="text-lg font-medium text-gray-900">
              {userInfo?.fullName || userInfo?.username || selectedUser}
              </h3>
            <p className="text-sm text-gray-500">
              {userInfo?.isOnline ? '🟢 Online' : '⚫ Offline'}
              {userInfo?.lastSeen && ` • Last seen ${new Date(userInfo.lastSeen).toLocaleString()}`}
            </p>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-gray-50">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <Bot className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p>No messages yet</p>
            <p className="text-sm">Start the conversation by sending a message!</p>
          </div>
        ) : (
              messages.map((message: any) => (
            <MessageBubble
              key={`${message.id}-${message.content}-${message.mediaUrl}-${message.timestamp}`}
              message={message}
              isFromAdmin={message.isFromAdmin}
              onDownload={handleDownload}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Chat Input */}
      <ChatInput
        onSendMessage={handleSendMessage}
        onSendMedia={handleSendMedia}
        disabled={sendMessageMutation.isPending || sendMediaMutation.isPending}
        placeholder={`Message ${userInfo?.fullName || userInfo?.username || selectedUser}...`}
      />
    </div>
  );
}