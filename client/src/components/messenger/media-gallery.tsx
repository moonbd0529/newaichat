import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  Image, 
  Video, 
  FileAudio, 
  FileText, 
  Download,
  X,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

interface MediaItem {
  id: string;
  url: string;
  type: string;
  name: string;
  timestamp: string;
}

interface MediaGalleryProps {
  mediaItems: MediaItem[];
  onClose: () => void;
  onDownload: (url: string, filename: string) => void;
}

export default function MediaGallery({ mediaItems, onClose, onDownload }: MediaGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (mediaItems.length === 0) return null;

  const selectedMedia = mediaItems[selectedIndex];
  const hasMultiple = mediaItems.length > 1;

  const nextItem = () => {
    setSelectedIndex((prev) => (prev + 1) % mediaItems.length);
  };

  const prevItem = () => {
    setSelectedIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
  };

  const renderMediaContent = () => {
    switch (selectedMedia.type) {
      case 'photo':
      case 'gif':
      case 'sticker':
        return (
          <img
            src={selectedMedia.url}
            alt={selectedMedia.name}
            className="max-w-full max-h-full object-contain"
          />
        );
      
      case 'video':
        return (
          <video
            src={selectedMedia.url}
            controls
            className="max-w-full max-h-full"
            autoPlay
          />
        );
      
      case 'voice':
        return (
          <div className="text-center">
            <FileAudio className="w-24 h-24 text-gray-400 mx-auto mb-4" />
            <p className="text-lg font-medium text-gray-900 mb-2">Voice Message</p>
            <audio
              src={selectedMedia.url}
              controls
              className="mx-auto"
              autoPlay
            />
          </div>
        );
      
      default:
        return (
          <div className="text-center">
            <FileText className="w-24 h-24 text-gray-400 mx-auto mb-4" />
            <p className="text-lg font-medium text-gray-900 mb-2">{selectedMedia.name}</p>
            <p className="text-gray-500">Document preview not available</p>
          </div>
        );
    }
  };

  const getMediaIcon = (type: string) => {
    switch (type) {
      case 'photo':
      case 'gif':
      case 'sticker':
        return <Image className="w-4 h-4" />;
      case 'video':
        return <Video className="w-4 h-4" />;
      case 'voice':
        return <FileAudio className="w-4 h-4" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center">
      <div className="relative w-full h-full flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 bg-black bg-opacity-50 text-white">
          <div className="flex items-center space-x-3">
            {getMediaIcon(selectedMedia.type)}
            <span className="font-medium">{selectedMedia.name}</span>
            <span className="text-sm text-gray-300">
              {new Date(selectedMedia.timestamp).toLocaleDateString()}
            </span>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDownload(selectedMedia.url, selectedMedia.name)}
              className="text-white hover:bg-white hover:text-black"
            >
              <Download className="w-4 h-4 mr-2" />
              Download
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-white hover:bg-white hover:text-black"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Media Content */}
        <div className="flex-1 flex items-center justify-center p-4">
          {renderMediaContent()}
        </div>

        {/* Navigation */}
        {hasMultiple && (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={prevItem}
              className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white hover:bg-white hover:text-black"
            >
              <ChevronLeft className="w-6 h-6" />
            </Button>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={nextItem}
              className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white hover:bg-white hover:text-black"
            >
              <ChevronRight className="w-6 h-6" />
            </Button>
          </>
        )}

        {/* Thumbnail Navigation */}
        {hasMultiple && (
          <div className="p-4 bg-black bg-opacity-50">
            <div className="flex space-x-2 overflow-x-auto">
              {mediaItems.map((item, index) => (
                <button
                  key={item.id}
                  onClick={() => setSelectedIndex(index)}
                  className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 ${
                    index === selectedIndex ? 'border-blue-500' : 'border-gray-600'
                  }`}
                >
                  {item.type === 'photo' || item.type === 'gif' || item.type === 'sticker' ? (
                    <img
                      src={item.url}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gray-700 flex items-center justify-center">
                      {getMediaIcon(item.type)}
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
} 