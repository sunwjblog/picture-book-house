import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, FileText, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import useBookStore from '../store/bookStore';
import { validateFile, generateBookCover, extractBookMetadata, storeBookFile, formatFileSize } from '../utils/fileUtils';

const ImportBook = ({ onComplete, onCancel }) => {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [errors, setErrors] = useState([]);
  const fileInputRef = useRef(null);

  const handleFiles = useCallback((newFiles) => {
    const validFiles = Array.from(newFiles).filter(file => {
      const validation = validateFile(file);
      if (!validation.isValid) {
        setErrors(prev => [...prev, ...validation.errors]);
        return false;
      }
      return true;
    });

    setFiles(prev => [...prev, ...validFiles.map(file => ({
      file,
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      status: 'pending',
      progress: 0,
    }))]);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const droppedFiles = e.dataTransfer.files;
    handleFiles(droppedFiles);
  }, [handleFiles]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
  }, []);

  const handleFileSelect = useCallback((e) => {
    const selectedFiles = e.target.files;
    handleFiles(selectedFiles);
  }, [handleFiles]);

  const removeFile = (fileId) => {
    setFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const uploadBooks = async () => {
    if (files.length === 0) return;
    
    setUploading(true);
    const { addBook } = useBookStore.getState();

    for (const fileData of files) {
      try {
        setUploadProgress(prev => ({
          ...prev,
          [fileData.id]: { status: 'uploading', progress: 10 }
        }));

        const metadata = await extractBookMetadata(fileData.file, fileData.file.type);
        
        setUploadProgress(prev => ({
          ...prev,
          [fileData.id]: { status: 'uploading', progress: 30 }
        }));

        const cover = await generateBookCover(fileData.file, fileData.file.type);
        
        setUploadProgress(prev => ({
          ...prev,
          [fileData.id]: { status: 'uploading', progress: 60 }
        }));

        const bookId = metadata.id || Date.now().toString();
        await storeBookFile(bookId, fileData.file);
        
        setUploadProgress(prev => ({
          ...prev,
          [fileData.id]: { status: 'uploading', progress: 90 }
        }));

        const book = await addBook({
          title: metadata.title,
          author: metadata.author,
          cover: cover,
          fileType: fileData.file.type,
          fileName: fileData.file.name,
          fileSize: fileData.file.size,
          totalPages: metadata.totalPages,
          fileId: bookId,
        });

        setUploadProgress(prev => ({
          ...prev,
          [fileData.id]: { status: 'success', progress: 100 }
        }));
      } catch (error) {
        console.error('Upload error:', error);
        setUploadProgress(prev => ({
          ...prev,
          [fileData.id]: { status: 'error', progress: 0, error: error.message }
        }));
      }
    }

    setUploading(false);
    
    setTimeout(() => {
      onComplete();
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-white shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center">
              <FileText size={24} className="text-white" />
            </div>
            <h1 className="text-xl font-bold text-text-dark">添加绘本</h1>
          </div>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={onCancel}
            className="p-2 text-text-dark/60 hover:text-text-dark touch-friendly"
          >
            <X size={24} />
          </motion.button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        <AnimatePresence>
          {errors.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl"
            >
              {errors.map((error, index) => (
                <div key={index} className="flex items-center gap-2 text-red-600">
                  <AlertCircle size={18} />
                  <span>{error}</span>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          className="relative"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.epub"
            multiple
            onChange={handleFileSelect}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          />
          
          <div className="border-4 border-dashed border-secondary/30 rounded-3xl p-12 text-center hover:border-primary/40 transition-colors bg-white/50">
            <div className="w-20 h-20 bg-gradient-to-br from-primary/20 to-secondary/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Upload size={40} className="text-primary" />
            </div>
            <h2 className="text-xl font-bold text-text-dark mb-2">
              拖拽绘本文件到此处
            </h2>
            <p className="text-text-dark/60 mb-4">
              或点击选择文件
            </p>
            <div className="flex items-center justify-center gap-2 text-sm text-text-dark/40">
              <span className="px-3 py-1 bg-gray-100 rounded-full">PDF</span>
              <span className="text-text-dark/30">•</span>
              <span className="px-3 py-1 bg-gray-100 rounded-full">EPUB</span>
              <span className="text-text-dark/30">•</span>
              <span>单个文件不超过 100MB</span>
            </div>
          </div>
        </motion.div>

        {files.length > 0 && (
          <div className="mt-6">
            <h3 className="text-lg font-bold text-text-dark mb-4">
              已选择 {files.length} 个文件
            </h3>
            <div className="space-y-3">
              <AnimatePresence>
                {files.map((fileData) => (
                  <motion.div
                    key={fileData.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="flex items-center gap-4 p-4 bg-white rounded-2xl shadow-sm"
                  >
                    <div className="w-12 h-12 bg-gradient-to-br from-primary/20 to-secondary/20 rounded-xl flex items-center justify-center flex-shrink-0">
                      <FileText size={24} className="text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-text-dark truncate">
                        {fileData.file.name}
                      </p>
                      <p className="text-sm text-text-dark/60">
                        {formatFileSize(fileData.file.size)}
                      </p>
                      {uploadProgress[fileData.id] && (
                        <div className="mt-2">
                          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${uploadProgress[fileData.id].progress}%` }}
                              className="h-full bg-gradient-to-r from-primary to-secondary"
                            />
                          </div>
                          <p className="text-xs text-text-dark/40 mt-1">
                            {uploadProgress[fileData.id].status === 'success' && (
                              <span className="flex items-center gap-1 text-green-600">
                                <CheckCircle size={12} /> 导入成功
                              </span>
                            )}
                            {uploadProgress[fileData.id].status === 'uploading' && (
                              <span className="flex items-center gap-1">
                                <Loader size={12} className="animate-spin" /> 导入中...
                              </span>
                            )}
                            {uploadProgress[fileData.id].status === 'error' && (
                              <span className="flex items-center gap-1 text-red-600">
                                <AlertCircle size={12} /> {uploadProgress[fileData.id].error || '导入失败'}
                              </span>
                            )}
                          </p>
                        </div>
                      )}
                    </div>
                    {!uploadProgress[fileData.id]?.status && (
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => removeFile(fileData.id)}
                        className="p-2 text-text-dark/40 hover:text-red-500 touch-friendly"
                      >
                        <X size={20} />
                      </motion.button>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        )}

        <div className="mt-8 flex gap-4">
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={onCancel}
            disabled={uploading}
            className="flex-1 py-4 bg-gray-100 text-text-dark rounded-2xl font-bold touch-friendly disabled:opacity-50"
          >
            取消
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={uploadBooks}
            disabled={files.length === 0 || uploading}
            className="flex-1 py-4 bg-primary text-white rounded-2xl font-bold shadow-lg touch-friendly disabled:opacity-50 disabled:shadow-none"
          >
            {uploading ? (
              <span className="flex items-center justify-center gap-2">
                <Loader size={20} className="animate-spin" /> 导入中...
              </span>
            ) : (
              `开始导入 ${files.length > 0 ? `(${files.length})` : ''}`
            )}
          </motion.button>
        </div>
      </main>
    </div>
  );
};

export default ImportBook;
