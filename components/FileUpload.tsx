
import React, { useState, useCallback } from 'react';
import { UploadCloud, File } from './Icons';

interface FileUploadProps {
  onProcess: (files: FileList) => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ onProcess }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragging(true);
    } else if (e.type === 'dragleave') {
      setIsDragging(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onProcess(e.dataTransfer.files);
    }
  }, [onProcess]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onProcess(e.target.files);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto text-center p-8">
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`relative block w-full border-2 ${
          isDragging ? 'border-cyan-400 bg-gray-800' : 'border-gray-600 border-dashed'
        } rounded-lg p-12 text-center hover:border-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-cyan-500 transition-all duration-300`}
      >
        <input
          type="file"
          id="file-upload"
          name="file-upload"
          multiple
          onChange={handleChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <label htmlFor="file-upload" className="cursor-pointer">
          <UploadCloud className="mx-auto h-12 w-12 text-gray-400" />
          <span className="mt-2 block text-lg font-semibold text-gray-200">
            Upload browser artifact files
          </span>
          <p className="mt-1 block text-sm text-gray-400">
            Drag & drop files here, or click to select.
          </p>
          <p className="mt-4 text-xs text-gray-500">
            Supports Chrome History, Downloads, and Cookies SQLite files.
          </p>
        </label>
      </div>
      <div className="mt-6 text-sm text-gray-500">
        <p>
          <strong className="text-gray-400">Note:</strong> All processing is simulated in your browser.
          No data is actually uploaded.
        </p>
      </div>
    </div>
  );
};

export default FileUpload;
