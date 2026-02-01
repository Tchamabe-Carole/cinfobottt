import React, { useState, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Upload, Video, Image, Trash2 } from "lucide-react";

interface VideoUploadManagerProps {
  sessionId: string;
}

interface MediaFile {
  id: string;
  name: string;
  type: 'video' | 'image';
  size: number;
  duration?: number;
  location?: string;
  uploadProgress: number;
  url?: string;
}

const VideoUploadManager: React.FC<VideoUploadManagerProps> = ({ sessionId }) => {
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const locations = [
    { value: 'reception', label: 'Reception' },
    { value: 'auditorium', label: 'Auditorium' },
    { value: 'library', label: 'Library' },
    { value: 'cafeteria', label: 'Cafeteria' },
    { value: 'exit', label: 'Exit Routes' },
    { value: 'emergency', label: 'Emergency Procedures' },
    { value: 'advertisement', label: 'Advertisement' }
  ];

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      if (file.type.startsWith('video/') || file.type.startsWith('image/')) {
        const newFile: MediaFile = {
          id: Math.random().toString(36).substr(2, 9),
          name: file.name,
          type: file.type.startsWith('video/') ? 'video' : 'image',
          size: file.size,
          location: selectedLocation,
          uploadProgress: 0
        };

        setMediaFiles(prev => [...prev, newFile]);
        uploadFile(file, newFile.id);
      } else {
        toast({
          title: "Invalid File Type",
          description: "Please upload only video or image files",
          variant: "destructive"
        });
      }
    });
  };

  const uploadFile = async (file: File, fileId: string) => {
    setIsUploading(true);
    
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('location', selectedLocation);
      formData.append('type', file.type.startsWith('video/') ? 'hologram' : 'advertisement');

      // Simulate upload progress
      let progress = 0;
      const progressInterval = setInterval(() => {
        progress += 10;
        setMediaFiles(prev => 
          prev.map(f => f.id === fileId ? { ...f, uploadProgress: progress } : f)
        );
        
        if (progress >= 100) {
          clearInterval(progressInterval);
        }
      }, 200);

      const response = await fetch('http://localhost:5000/api/admin/upload-media', {
        method: 'POST',
        headers: {
          'X-Session-ID': sessionId
        },
        body: formData
      });

      if (response.ok) {
        const result = await response.json();
        
        setMediaFiles(prev => 
          prev.map(f => f.id === fileId ? { 
            ...f, 
            uploadProgress: 100,
            url: result.url 
          } : f)
        );

        toast({
          title: "Upload Successful",
          description: `${file.name} has been uploaded successfully`
        });
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      setMediaFiles(prev => prev.filter(f => f.id !== fileId));
      toast({
        title: "Upload Failed",
        description: "Failed to upload file. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const deleteFile = async (fileId: string) => {
    try {
      const file = mediaFiles.find(f => f.id === fileId);
      if (!file) return;

      const response = await fetch(`/api/admin/delete-media/${fileId}`, {
        method: 'DELETE',
        headers: {
          'X-Session-ID': sessionId
        }
      });

      if (response.ok) {
        setMediaFiles(prev => prev.filter(f => f.id !== fileId));
        toast({
          title: "File Deleted",
          description: `${file.name} has been deleted`
        });
      }
    } catch (error) {
      toast({
        title: "Delete Failed",
        description: "Failed to delete file",
        variant: "destructive"
      });
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Video className="w-5 h-5" />
          Media Upload Manager
        </CardTitle>
        <CardDescription>
          Upload 3D videos for hologram display and images for advertisements
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="location">Content Location</Label>
            <Select value={selectedLocation} onValueChange={setSelectedLocation}>
              <SelectTrigger>
                <SelectValue placeholder="Select location..." />
              </SelectTrigger>
              <SelectContent>
                {locations.map((location) => (
                  <SelectItem key={location.value} value={location.value}>
                    {location.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="file-upload">Upload Media</Label>
            <div className="flex gap-2">
              <Input
                ref={fileInputRef}
                type="file"
                accept="video/*,image/*"
                multiple
                onChange={handleFileSelect}
                disabled={!selectedLocation || isUploading}
                className="hidden"
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={!selectedLocation || isUploading}
                className="w-full"
              >
                <Upload className="w-4 h-4 mr-2" />
                Choose Files
              </Button>
            </div>
          </div>
        </div>

        {mediaFiles.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold">Uploaded Files</h3>
            {mediaFiles.map((file) => (
              <div key={file.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  {file.type === 'video' ? (
                    <Video className="w-5 h-5 text-blue-500" />
                  ) : (
                    <Image className="w-5 h-5 text-green-500" />
                  )}
                  <div>
                    <p className="font-medium">{file.name}</p>
                    <p className="text-sm text-gray-500">
                      {formatFileSize(file.size)} • {file.location}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  {file.uploadProgress < 100 ? (
                    <div className="w-24">
                      <Progress value={file.uploadProgress} className="h-2" />
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => deleteFile(file.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <h4 className="font-medium mb-2">Upload Guidelines:</h4>
          <ul className="text-sm space-y-1 text-gray-600 dark:text-gray-300">
            <li>• Videos: MP4 format, max 50MB for hologram display</li>
            <li>• Images: JPG/PNG format, max 10MB for advertisements</li>
            <li>• 3D videos should be optimized for holographic projection</li>
            <li>• Advertisement images will be auto-resized to fit display</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default VideoUploadManager;
