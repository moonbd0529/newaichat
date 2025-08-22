import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Paperclip, Send, Smile, Mic } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import MediaUpload from './media-upload';

interface ChatInputProps {
  onSendMessage: (content: string) => void;
  onSendMedia: (data: { files: any[]; caption?: string; isGrouped: boolean }[]) => void;
  disabled?: boolean;
  placeholder?: string;
}

export default function ChatInput({ 
  onSendMessage, 
  onSendMedia, 
  disabled = false,
  placeholder = "Type a message..."
}: ChatInputProps) {
  const [message, setMessage] = useState('');
  const [showMediaUpload, setShowMediaUpload] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim() && !disabled) {
      onSendMessage(message.trim());
      setMessage('');
      inputRef.current?.focus();
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  const toggleMediaUpload = () => {
    setShowMediaUpload(!showMediaUpload);
  };

  const handleMediaSend = (data: { files: any[]; caption?: string; isGrouped: boolean }[]) => {
    onSendMedia(data);
    setShowMediaUpload(false);
  };

  const startRecording = () => {
    // TODO: Implement voice recording
    setIsRecording(true);
    toast({
      title: "Voice recording started",
      description: "Click again to stop recording"
    });
  };

  const stopRecording = () => {
    setIsRecording(false);
    // TODO: Send voice message
    toast({
      title: "Voice recording stopped",
      description: "Processing voice message..."
    });
  };

  return (
    <div className="border-t border-gray-200 bg-white/80 backdrop-blur-sm p-4">
      {/* Media Upload Section */}
      {showMediaUpload && (
        <div className="mb-4">
          <MediaUpload
            onSendMedia={handleMediaSend}
            disabled={disabled}
          />
        </div>
      )}

      {/* Message Input */}
      <form onSubmit={handleSubmit} className="flex items-end space-x-2">
        {/* Media Toggle Button */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={toggleMediaUpload}
          disabled={disabled}
          className="flex-shrink-0 text-gray-600 hover:text-blue-600"
        >
          <Paperclip className="w-5 h-5" />
        </Button>

        {/* Voice Recording Button */}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={isRecording ? stopRecording : startRecording}
          disabled={disabled}
          className={`flex-shrink-0 ${isRecording ? 'text-red-500' : 'text-gray-600 hover:text-blue-600'}`}
        >
          <Mic className="w-5 h-5" />
        </Button>

        {/* Text Input */}
        <div className="flex-1">
          <Input
            ref={inputRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={placeholder}
            disabled={disabled}
            className="min-h-[40px] resize-none bg-white/90 border-gray-300 focus:border-blue-500 focus:ring-blue-500"
          />
        </div>

        {/* Send Button */}
        <Button
          type="submit"
          disabled={!message.trim() || disabled}
          className="flex-shrink-0  hover:bg-blue-600 text-white"
        >
          <Send className="w-5 h-5" />
        </Button>
      </form>

      {/* Quick Actions */}
      <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
        <div className="flex items-center space-x-4">
          <span>Press Enter to send</span>
          <span>Shift + Enter for new line</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <span>Max file size: 10MB</span>
          <span>Supported: Images, Videos, Audio, Documents</span>
        </div>
      </div>
    </div>
  );
} 