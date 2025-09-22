import React, { useState } from 'react';
import { Upload as UploadIcon, Camera, Image, X, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useNavigate } from 'react-router-dom';

const Upload: React.FC = () => {
  const { user } = useAuth();
  const { uploadContent } = useData();
  const navigate = useNavigate();
  
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingStatus, setProcessingStatus] = useState<'idle' | 'uploading' | 'processing' | 'completed' | 'failed'>('idle');

  // Sample images for demo purposes
  const sampleImages = [
    'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?w=800',
    'https://images.pexels.com/photos/1190297/pexels-photo-1190297.jpeg?w=800',
    'https://images.pexels.com/photos/416778/pexels-photo-416778.jpeg?w=800',
    'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?w=800',
    'https://images.pexels.com/photos/1047442/pexels-photo-1047442.jpeg?w=800',
    'https://images.pexels.com/photos/3184360/pexels-photo-3184360.jpeg?w=800',
    'https://images.pexels.com/photos/1181686/pexels-photo-1181686.jpeg?w=800',
    'https://images.pexels.com/photos/3861969/pexels-photo-3861969.jpeg?w=800'
  ];

  const handleUpload = async () => {
    if (!selectedFile || !title.trim() || !caption.trim()) return;

    setIsUploading(true);
    setProcessingStatus('uploading');
    setUploadProgress(0);
    
    try {
      // Simular progreso de subida
      const uploadInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 95) {
            clearInterval(uploadInterval);
            return 95;
          }
          return prev + Math.random() * 15;
        });
      }, 200);

      // Subir contenido usando el content-service
      await uploadContent(title.trim(), caption.trim(), selectedFile);
      
      clearInterval(uploadInterval);
      setUploadProgress(100);
      setProcessingStatus('processing');
      
      // Simular tiempo de procesamiento
      setTimeout(() => {
        setProcessingStatus('completed');
        setIsUploading(false);
        
        // Reset form
        setTitle('');
        setCaption('');
        setSelectedImage(null);
        setSelectedFile(null);
        setUploadProgress(0);
        
        setTimeout(() => {
          navigate('/');
        }, 2000);
      }, 8000);
      
    } catch (error) {
      console.error('Upload failed:', error);
      setProcessingStatus('failed');
      setIsUploading(false);
    }
  };

  const handleFileSelect = (imageUrl: string) => {
    setSelectedImage(imageUrl);
    
    // Crear un archivo simulado para el procesamiento
    fetch(imageUrl)
      .then(res => res.blob())
      .then(blob => {
        const file = new File([blob], 'video.mp4', { type: 'video/mp4' });
        setSelectedFile(file);
      })
      .catch(console.error);
  };

  return (
    <div className="max-w-md mx-auto bg-black min-h-screen">
      {/* Header */}
      <div className="sticky top-0 bg-black/90 backdrop-blur-lg border-b border-gray-800 z-10 p-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white">Create</h1>
          <div className="flex items-center space-x-2">
            <UploadIcon className="text-purple-400" size={24} />
          </div>
        </div>
      </div>

      <div className="p-6">
        {/* Media Selection */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center space-x-2">
            <Image size={20} />
            <span>Select Content</span>
          </h2>
          
          {selectedImage ? (
            <div className="relative">
              <img 
                src={selectedImage} 
                alt="Selected content" 
                className="w-full h-80 object-cover rounded-2xl"
              />
              <button 
                onClick={() => {
                  setSelectedImage(null);
                  setSelectedFile(null);
                }}
                className="absolute top-4 right-4 p-2 bg-black/70 backdrop-blur-sm rounded-full text-white hover:bg-black/80 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              {sampleImages.map((image, index) => (
                <button
                  key={index}
                  onClick={() => handleFileSelect(image)}
                  className="relative aspect-square rounded-xl overflow-hidden hover:scale-105 transition-transform"
                >
                  <img 
                    src={image} 
                    alt={`Option ${index + 1}`} 
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Title Input */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white mb-4">Title</h2>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Give your content a catchy title..."
            className="w-full bg-gray-900/50 border border-gray-700 rounded-xl p-4 text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
            maxLength={100}
          />
          <div className="flex justify-between items-center mt-2">
            <span className="text-sm text-gray-500">
              {title.length}/100 characters
            </span>
          </div>
        </div>

        {/* Caption Input */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-white mb-4">Caption</h2>
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Write a caption that will grab attention..."
            className="w-full h-32 bg-gray-900/50 border border-gray-700 rounded-xl p-4 text-white placeholder-gray-500 resize-none focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20"
            maxLength={500}
          />
          <div className="flex justify-between items-center mt-2">
            <span className="text-sm text-gray-500">
              {caption.length}/500 characters
            </span>
            <div className="text-xs text-gray-500">
              Use hashtags to reach more people!
            </div>
          </div>
        </div>

        {/* Upload Button */}
        {processingStatus !== 'idle' && (
          <div className="mb-6 p-4 bg-gray-900/50 rounded-xl border border-gray-700">
            <div className="flex items-center space-x-3 mb-3">
              {processingStatus === 'uploading' && (
                <>
                  <Clock className="text-blue-400" size={20} />
                  <span className="text-white font-medium">Uploading...</span>
                </>
              )}
              {processingStatus === 'processing' && (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-purple-500"></div>
                  <span className="text-white font-medium">Processing video...</span>
                </>
              )}
              {processingStatus === 'completed' && (
                <>
                  <CheckCircle className="text-green-400" size={20} />
                  <span className="text-white font-medium">Upload completed!</span>
                </>
              )}
              {processingStatus === 'failed' && (
                <>
                  <AlertCircle className="text-red-400" size={20} />
                  <span className="text-white font-medium">Upload failed</span>
                </>
              )}
            </div>
            
            {(processingStatus === 'uploading' || processingStatus === 'processing') && (
              <>
                <div className="w-full bg-gray-700 rounded-full h-2 mb-2">
                  <div 
                    className="bg-gradient-to-r from-purple-600 to-pink-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  ></div>
                </div>
                <p className="text-sm text-gray-400">
                  {processingStatus === 'uploading' 
                    ? `Uploading: ${Math.round(uploadProgress)}%`
                    : 'Transcoding video for optimal streaming...'
                  }
                </p>
              </>
            )}
            
            {processingStatus === 'processing' && (
              <div className="mt-3 text-xs text-gray-500">
                <p>• Generating 1080p, 720p, and 480p versions</p>
                <p>• Optimizing for adaptive bitrate streaming</p>
                <p>• Uploading to global CDN</p>
              </div>
            )}
          </div>
        )}
        
        <button
          onClick={handleUpload}
          disabled={!selectedFile || !title.trim() || !caption.trim() || isUploading}
          className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-full hover:from-purple-700 hover:to-pink-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
        >
          {processingStatus === 'completed' ? (
            <>
              <CheckCircle size={20} />
              <span>Successfully Uploaded!</span>
            </>
          ) : isUploading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              <span>
                {processingStatus === 'uploading' ? 'Uploading...' : 'Processing...'}
              </span>
            </>
          ) : (
            <>
              <UploadIcon size={20} />
              <span>Share to Trend</span>
            </>
          )}
        </button>

        {/* Tips */}
        <div className="mt-8 p-4 bg-gray-900/30 rounded-xl border border-gray-700">
          <h3 className="text-white font-semibold mb-2">
            {processingStatus === 'processing' ? 'What happens during processing:' : 'Tips for trending content:'}
          </h3>
          <ul className="text-sm text-gray-400 space-y-1">
            {processingStatus === 'processing' ? (
              <>
                <li>• Video is transcoded to multiple qualities (1080p, 720p, 480p)</li>
                <li>• Optimized for adaptive bitrate streaming</li>
                <li>• Uploaded to global CDN for fast delivery</li>
                <li>• Thumbnail generation and metadata extraction</li>
              </>
            ) : (
              <>
                <li>• Use trending hashtags</li>
                <li>• Post at peak hours</li>
                <li>• Engage with comments quickly</li>
                <li>• Create eye-catching thumbnails</li>
              </>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Upload;