import { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { 
  Upload, 
  Image, 
  Video, 
  FileAudio, 
  FileText, 
  X,
  Paperclip,
  Send
} from 'lucide-react';

interface MediaFile {
  id: string;
  file: File;
  preview: string;
  type: 'image' | 'video' | 'audio' | 'document';
  name: string;
  size: string;
}

interface GroupedMediaData {
  files: MediaFile[];
  caption: string;
  isGrouped: boolean;
}

interface MediaUploadProps {
  onSendMedia: (data: GroupedMediaData[]) => void;
  disabled?: boolean;
}

export default function MediaUpload({ onSendMedia, disabled = false }: MediaUploadProps) {
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<Set<string>>(new Set()); // Track uploaded files
  const [lastUploadTime, setLastUploadTime] = useState<number>(0); // Track last upload time
  const [caption, setCaption] = useState(''); // Text caption for media
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const getFileType = (file: File): 'image' | 'video' | 'audio' | 'document' => {
    if (file.type.startsWith('image/')) return 'image';
    if (file.type.startsWith('video/')) return 'video';
    if (file.type.startsWith('audio/')) return 'audio';
    return 'document';
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const createFileHash = (file: File): string => {
    return `${file.name}-${file.size}-${file.lastModified}`;
  };

  const createPreview = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.readAsDataURL(file);
      } else if (file.type.startsWith('video/')) {
        const video = document.createElement('video');
        video.onloadedmetadata = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 120;
          canvas.height = 80;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(video, 0, 0, 120, 80);
          resolve(canvas.toDataURL());
        };
        video.src = URL.createObjectURL(file);
      } else {
        // For audio and documents, use icon-based preview
        resolve('');
      }
    });
  };

  const handleFileSelect = async (files: FileList) => {
    const newMediaFiles: MediaFile[] = [];
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileHash = createFileHash(file);
      
      // Check if file was already uploaded
      if (uploadedFiles.has(fileHash)) {
        toast({
          title: "File already uploaded",
          description: `${file.name} was already uploaded`,
          variant: "destructive"
        });
        continue;
      }
      
      // Check if file is already in the current selection
      const isAlreadySelected = mediaFiles.some(existingFile => 
        createFileHash(existingFile.file) === fileHash
      );
      
      if (isAlreadySelected) {
        toast({
          title: "File already selected",
          description: `${file.name} is already in your selection`,
          variant: "destructive"
        });
        continue;
      }
      
      // Validate file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: `${file.name} is larger than 10MB`,
          variant: "destructive"
        });
        continue;
      }

      // Validate file types
      const allowedTypes = [
        'image/jpeg', 'image/png', 'image/gif', 'image/webp',
        'video/mp4', 'video/webm', 'video/ogg',
        'audio/mpeg', 'audio/ogg', 'audio/wav',
        'application/pdf', 'text/plain', 'application/msword'
      ];

      if (!allowedTypes.includes(file.type)) {
        toast({
          title: "Unsupported file type",
          description: `${file.name} is not a supported file type`,
          variant: "destructive"
        });
        continue;
      }

      const preview = await createPreview(file);
      const mediaFile: MediaFile = {
        id: Math.random().toString(36).substr(2, 9),
        file,
        preview,
        type: getFileType(file),
        name: file.name,
        size: formatFileSize(file.size)
      };
      
      newMediaFiles.push(mediaFile);
    }

    setMediaFiles(prev => [...prev, ...newMediaFiles]);
  };

  const removeFile = (id: string) => {
    setMediaFiles(prev => prev.filter(file => file.id !== id));
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  }, []);

  const handleSend = async () => {
    if (mediaFiles.length === 0 || isUploading) return;
    
    // Prevent rapid successive uploads (debounce)
    const now = Date.now();
    if (now - lastUploadTime < 2000) { // 2 second debounce
      toast({
        title: "Please wait",
        description: "Please wait a moment before uploading again",
        variant: "destructive"
      });
      return;
    }
    
    setIsUploading(true);
    setLastUploadTime(now);
    const currentFiles = [...mediaFiles]; // Create a copy to prevent race conditions
    const uploadId = Date.now().toString(); // Unique upload identifier
    
    console.log(`Starting upload batch ${uploadId} with ${currentFiles.length} files`);
    
    try {
      // Upload files to server
      const uploadedFilesResult = await Promise.all(
        currentFiles.map(async (mediaFile, index) => {
          console.log(`Uploading file ${index + 1}/${currentFiles.length}: ${mediaFile.name}`);
          
          const formData = new FormData();
          formData.append('file', mediaFile.file);
          
          const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
          });
          
          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || `Upload failed: ${response.status}`);
          }
          
          const result = await response.json();
          console.log(`File ${mediaFile.name} uploaded successfully:`, result);
          
          // Map the file type to the correct message type
          let messageType = result.messageType;
          if (result.messageType === 'photo') messageType = 'photo';
          else if (result.messageType === 'video') messageType = 'video';
          else if (result.messageType === 'voice') messageType = 'voice';
          else messageType = 'document';
          
          return {
            ...mediaFile,
            url: result.url,
            serverFilename: result.filename,
            messageType: messageType
          };
        })
      );

      console.log(`Upload batch ${uploadId} completed successfully`);

      // Track uploaded files to prevent duplicates
      const newUploadedFiles = new Set(uploadedFiles);
      currentFiles.forEach(file => {
        newUploadedFiles.add(createFileHash(file.file));
      });
      setUploadedFiles(newUploadedFiles);

      // Send media to chat - send all files as one grouped message
      const groupedMediaData: GroupedMediaData = {
        files: uploadedFilesResult,
        caption: caption || '',
        isGrouped: true
      };
      
      onSendMedia([groupedMediaData]);
      
      // Clear files and caption
      setMediaFiles([]);
      setCaption('');
      
      toast({
        title: "Media sent successfully",
        description: `${uploadedFilesResult.length} file(s) sent`
      });
    } catch (error) {
      console.error(`Upload batch ${uploadId} failed:`, error);
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload media files",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const getFileIcon = (type: string) => {
    switch (type) {
      case 'image': return <Image className="w-6 h-6 text-blue-500" />;
      case 'video': return <Video className="w-6 h-6 text-red-500" />;
      case 'audio': return <FileAudio className="w-6 h-6 text-green-500" />;
      case 'document': return <FileText className="w-6 h-6 text-gray-500" />;
      default: return <FileText className="w-6 h-6 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Drag & Drop Zone */}
      <div
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          isDragOver 
            ? 'border-blue-500 bg-blue-50/50' 
            : 'border-gray-300 hover:border-gray-400 bg-white/50'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
        <p className="text-sm text-gray-600 mb-2">
          Drag & drop files here, or{' '}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-blue-500 hover:text-blue-600 underline"
          >
            browse files
          </button>
        </p>
        <p className="text-xs text-gray-500">
          Supports: Images, Videos, Audio, Documents (Max: 10MB each)
        </p>
        
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.txt"
          onChange={(e) => e.target.files && handleFileSelect(e.target.files)}
          className="hidden"
        />
      </div>

      {/* Selected Files Preview */}
      {mediaFiles.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-gray-700">
              Selected Files ({mediaFiles.length})
            </h4>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMediaFiles([])}
              disabled={isUploading}
            >
              <X className="w-4 h-4 mr-1" />
              Clear All
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {mediaFiles.map((file) => (
              <div
                key={file.id}
                className="relative border border-gray-200 rounded-lg p-3 bg-white/50 backdrop-blur-sm"
              >
                <div className="flex items-start space-x-3">
                  {file.preview ? (
                    <div className="flex-shrink-0">
                      {file.type === 'image' ? (
                        <img
                          src={file.preview}
                          alt={file.name}
                          className="w-16 h-16 object-cover rounded"
                        />
                      ) : file.type === 'video' ? (
                        <img
                          src={file.preview}
                          alt={file.name}
                          className="w-16 h-16 object-cover rounded"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center">
                          {getFileIcon(file.type)}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-16 h-16 bg-gray-200 rounded flex items-center justify-center">
                      {getFileIcon(file.type)}
                    </div>
                  )}
                  
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {file.name}
                    </p>
                    <p className="text-xs text-gray-500">{file.size}</p>
                    <p className="text-xs text-gray-400 capitalize">{file.type}</p>
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => removeFile(file.id)}
                    className="flex-shrink-0 text-gray-400 hover:text-red-500"
                    disabled={isUploading}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Send Button */}
          <Button
            onClick={handleSend}
            disabled={isUploading || disabled}
            className="w-full"
          >
            {isUploading ? (
              <>
                <Upload className="w-4 h-4 mr-2 animate-pulse" />
                Uploading...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Send {mediaFiles.length} File(s)
              </>
            )}
          </Button>

          {/* Caption Input - Like Telegram */}
          <div className="mt-3">
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Add a caption... (optional - leave empty for media only)"
              className="w-full p-3 border border-gray-300 rounded-lg resize-none focus:border-blue-500 focus:ring-blue-500"
              rows={2}
              maxLength={1000}
            />
            <div className="flex justify-between items-center mt-2 text-xs text-gray-500">
              <span>Caption will be sent with your media (optional)</span>
              <span>{caption.length}/1000</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
} 