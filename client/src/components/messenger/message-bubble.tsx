import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  Download, 
  Play, 
  Pause, 
  Volume2, 
  FileText,
  Image as ImageIcon,
  Video as VideoIcon,
  FileAudio as AudioIcon
} from 'lucide-react';
import type { Message } from '@shared/schema';

interface MessageBubbleProps {
  message: Message & { mediaFiles?: any[] };
  isFromAdmin: boolean;
  onDownload?: (url: string, filename: string) => void;
}

export default function MessageBubble({ message, isFromAdmin, onDownload }: MessageBubbleProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioRef, setAudioRef] = useState<HTMLAudioElement | null>(null);

  const isMediaMessage = message.mediaUrl && message.mediaUrl.trim() !== '';
  const messageType = message.messageType || 'text';

  const handleAudioPlayPause = () => {
    if (audioRef) {
      if (isPlaying) {
        audioRef.pause();
      } else {
        audioRef.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleDownload = (url: string, filename: string) => {
    if (url && onDownload) {
      onDownload(url, filename);
    }
  };

  const renderMediaContent = () => {
    if (!message.mediaUrl) return null;

    // Handle grouped media messages
    if (message.messageType === 'grouped_media' && message.mediaFiles) {
      return (
        <div className="space-y-2 mb-2">
          {/* Grouped Media Grid */}
          <div className="grid grid-cols-2 gap-2 max-w-xs">
            {message.mediaFiles.map((mediaFile: any, index: number) => (
              <div key={index} className="relative group">
                {mediaFile.type === 'image' || mediaFile.type === 'photo' ? (
                  <img
                    src={mediaFile.url}
                    alt={mediaFile.name || 'Image'}
                    className="w-full h-24 object-cover rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                    onClick={() => window.open(mediaFile.url, '_blank')}
                  />
                ) : mediaFile.type === 'video' ? (
                  <video
                    src={mediaFile.url}
                    className="w-full h-24 object-cover rounded-lg"
                    preload="metadata"
                  />
                ) : (
                  <div className="w-full h-24 bg-gray-200 rounded-lg flex items-center justify-center">
                    <span className="text-xs text-gray-500">{mediaFile.type}</span>
                  </div>
                )}
                
                {/* Download button */}
                <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleDownload(mediaFile.url, mediaFile.name)}
                    className="bg-white/90 hover:bg-white w-6 h-6 p-0"
                  >
                    <Download className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          
          {/* Grouped Media Label */}
          <div className="text-xs text-gray-500 text-center">
            {message.mediaFiles.length} media file{message.mediaFiles.length > 1 ? 's' : ''}
          </div>
        </div>
      );
    }

    switch (messageType) {
      case 'photo':
      case 'image':
        return (
          <div className="relative group mb-2">
            <img
              src={message.mediaUrl}
              alt={message.content || 'Image'}
              className="max-w-full max-h-64 rounded-lg cursor-pointer hover:opacity-90 transition-opacity object-cover"
              onClick={() => message.mediaUrl && window.open(message.mediaUrl, '_blank')}
              onError={(e) => {
                // Fallback to document view if image fails to load
                const target = e.target as HTMLImageElement;
                target.style.display = 'none';
                const parent = target.parentElement;
                if (parent) {
                  parent.innerHTML = `
                    <div class="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg">
                      <div class="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <svg class="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
                        </svg>
                      </div>
                      <div class="flex-1">
                        <p class="text-sm font-medium text-black">${message.content || 'Image'}</p>
                        <p class="text-xs text-gray-600">${message.mediaUrl?.split('/').pop() || 'File'}</p>
                      </div>
                      <button class="p-2 text-gray-400 hover:text-blue-500" onclick="this.parentElement.parentElement.parentElement.querySelector('img').style.display='block'; this.parentElement.remove();">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path>
                        </svg>
                      </button>
                    </div>
                  `;
                }
              }}
            />
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => message.mediaUrl && handleDownload(message.mediaUrl, message.mediaUrl.split('/').pop() || 'download')}
                className="bg-white/90 hover:bg-white"
              >
                <Download className="w-4 h-4" />
              </Button>
            </div>
          </div>
        );

      case 'video':
        return (
          <div className="relative group mb-2">
            <video
              src={message.mediaUrl}
              controls
              className="max-w-full max-h-64 rounded-lg"
              preload="metadata"
              poster={message.mediaUrl + '?thumb=true'}
            />
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => message.mediaUrl && handleDownload(message.mediaUrl, message.mediaUrl.split('/').pop() || 'download')}
                className="bg-white/90 hover:bg-white"
              >
                <Download className="w-4 h-4" />
              </Button>
            </div>
          </div>
        );

      case 'voice':
        return (
          <div className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg mb-2 bg-white/50">
            <Button
              size="sm"
              variant="ghost"
              onClick={handleAudioPlayPause}
              className="w-10 h-10 rounded-full"
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </Button>
            <div className="flex-1">
              <div className="w-full bg-gray-300 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: '0%' }}></div>
              </div>
              <p className="text-xs text-black mt-1">Voice message</p>
            </div>
            <audio
              ref={setAudioRef}
              src={message.mediaUrl}
              onEnded={() => setIsPlaying(false)}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
            />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => message.mediaUrl && handleDownload(message.mediaUrl, message.mediaUrl.split('/').pop() || 'download')}
            >
              <Download className="w-4 h-4" />
            </Button>
          </div>
        );

      case 'gif':
        return (
          <div className="relative group mb-2">
            <img
              src={message.mediaUrl}
              alt={message.content || 'GIF'}
              className="max-w-full max-h-64 rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => message.mediaUrl && window.open(message.mediaUrl, '_blank')}
            />
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => message.mediaUrl && handleDownload(message.mediaUrl, message.mediaUrl.split('/').pop() || 'download')}
                className="bg-white/90 hover:bg-white"
              >
                <Download className="w-4 h-4" />
              </Button>
            </div>
          </div>
        );

      case 'sticker':
        return (
          <div className="relative group mb-2">
            <img
              src={message.mediaUrl}
              alt={message.content || 'Sticker'}
              className="max-w-32 max-h-32 rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => message.mediaUrl && window.open(message.mediaUrl, '_blank')}
            />
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => message.mediaUrl && handleDownload(message.mediaUrl, message.mediaUrl.split('/').pop() || 'download')}
                className="bg-white/90 hover:bg-white"
              >
                <Download className="w-4 h-4" />
              </Button>
            </div>
          </div>
        );

      default:
        // Check if it's actually an image file by extension
        const isImageFile = message.mediaUrl && /\.(jpg|jpeg|png|gif|webp|bmp)$/i.test(message.mediaUrl);
        
        if (isImageFile) {
          return (
            <div className="relative group mb-2">
              <img
                src={message.mediaUrl}
                alt={message.content || 'Image'}
                className="max-w-full max-h-64 rounded-lg cursor-pointer hover:opacity-90 transition-opacity object-cover"
                onClick={() => message.mediaUrl && window.open(message.mediaUrl, '_blank')}
              />
              <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => message.mediaUrl && handleDownload(message.mediaUrl, message.mediaUrl.split('/').pop() || 'download')}
                  className="bg-white/90 hover:bg-white"
                >
                  <Download className="w-4 h-4" />
                </Button>
              </div>
            </div>
          );
        }
        
        // Document or other file types
        return (
          <div className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg mb-2 bg-white/50">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-black">
                Document
              </p>
              <p className="text-xs text-gray-600">
                Click to download
              </p>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => message.mediaUrl && handleDownload(message.mediaUrl, message.mediaUrl.split('/').pop() || 'download')}
            >
              <Download className="w-4 h-4" />
            </Button>
          </div>
        );
    }
  };

  const getMessageTypeIcon = () => {
    switch (messageType) {
      case 'photo': return <ImageIcon className="w-4 h-4 text-blue-500" />;
      case 'video': return <VideoIcon className="w-4 h-4 text-red-500" />;
      case 'voice': return <AudioIcon className="w-4 h-4 text-green-500" />;
      case 'gif': return <ImageIcon className="w-4 h-4 text-purple-500" />;
      case 'sticker': return <ImageIcon className="w-4 h-4 text-yellow-500" />;
      default: return null;
    }
  };

  return (
    <div className={`flex ${isFromAdmin ? 'justify-end' : 'justify-start'} mb-4`}>
      <div
        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
          isFromAdmin
            ? 'bg-transparent text-black'  // No background for admin messages
            : 'bg-transparent text-black'  // No background for user messages
        }`}
      >
        {/* Media Content - No background, just the media */}
        {isMediaMessage && renderMediaContent()}

        {/* Text Content - Only show caption if it's not a file name */}
        {message.content && message.content.trim() !== '' && message.content !== null && (
          <div className={`${isMediaMessage ? 'mt-2' : ''}`}>
            {/* Only show content if it's not a file name (doesn't end with common extensions) */}
            {!isMediaMessage || !/\.(jpg|jpeg|png|gif|webp|bmp|mp4|webm|ogg|avi|mov|mp3|wav|ogg|m4a|pdf|doc|docx|txt)$/i.test(message.content) ? (
              <p className={`text-sm whitespace-pre-wrap ${
                isFromAdmin ? 'text-black' : 'text-black'  // Both admin and user messages use black text
              }`}>
                {message.content}
              </p>
            ) : null}
          </div>
        )}

        {/* Message Metadata */}
        <div className={`flex items-center justify-between mt-2 text-xs opacity-75 ${
          isFromAdmin ? 'text-gray-500' : 'text-gray-500'  // Both admin and user metadata use gray text
        }`}>
          <span>
            {message.timestamp ? new Date(message.timestamp).toLocaleTimeString() : 'Unknown'}
          </span>
          {isFromAdmin && (
            <span className="ml-2">✓</span>
          )}
        </div>
      </div>
    </div>
  );
} 