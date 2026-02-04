import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Settings, Music, Volume2, VolumeX, Bookmark, Upload, Play, Pause, Speaker } from 'lucide-react';
import useBookStore from '../store/bookStore';
import localforage from 'localforage';
import SoundControl from '../components/SoundControl';
import { playPageSound, preloadSounds, getSoundEnabled } from '../utils/soundPlayer';
import { getBookFile } from '../utils/fileUtils';

const musicStore = localforage.createInstance({
  name: 'PictureBookHouse',
  storeName: 'music',
});

let pdfjsLib = null;

const PDFReader = ({ book, onBack }) => {
  const [pdfDoc, setPdfDoc] = useState(null);
  const [currentPage, setCurrentPage] = useState(book.currentPage || 0);
  const [totalPages, setTotalPages] = useState(book.totalPages || 0);
  const [scale, setScale] = useState(1);
  const [showControls, setShowControls] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [musicVolume, setMusicVolume] = useState(0.5);
  const [bookmarkPage, setBookmarkPage] = useState(null);
  const [loadingStep, setLoadingStep] = useState('初始化中...');
  const [customMusic, setCustomMusic] = useState(null);
  const [showMusicPanel, setShowMusicPanel] = useState(false);
  const [selectedMusicType, setSelectedMusicType] = useState('none');
  const [showSoundPanel, setShowSoundPanel] = useState(false);
  const containerRef = useRef(null);
  const audioRef = useRef(null);

  useEffect(() => {
    initPDFJS();
    preloadSounds();
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    loadCustomMusic();
  }, []);

  const loadCustomMusic = async () => {
    try {
      const musicBlob = await musicStore.getItem('custom-music');
      if (musicBlob) {
        const url = URL.createObjectURL(musicBlob);
        setCustomMusic(url);
      }
    } catch (err) {
      console.error('Error loading custom music:', err);
    }
  };

  const handleMusicUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('audio/')) {
      alert('请选择音频文件');
      return;
    }

    try {
      await musicStore.setItem('custom-music', file);
      const url = URL.createObjectURL(file);
      setCustomMusic(url);
      setSelectedMusicType('custom');
      setIsPlayingMusic(true);
      setShowMusicPanel(true);
    } catch (err) {
      console.error('Error saving music:', err);
      alert('保存音乐失败');
    }
  };

  const playMusic = () => {
    if (selectedMusicType === 'custom' && customMusic) {
      if (!audioRef.current) {
        audioRef.current = new Audio(customMusic);
        audioRef.current.loop = true;
      }
      audioRef.current.src = customMusic;
      audioRef.current.volume = musicVolume;
      audioRef.current.play().catch(err => console.error('Play error:', err));
    }
  };

  const stopMusic = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
  };

  useEffect(() => {
    if (isPlayingMusic) {
      if (selectedMusicType === 'custom') {
        playMusic();
      }
    } else {
      stopMusic();
    }
  }, [isPlayingMusic, selectedMusicType]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = musicVolume;
    }
  }, [musicVolume]);

  const initPDFJS = async () => {
    try {
      pdfjsLib = await import('pdfjs-dist');
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@5.4.624/build/pdf.worker.min.mjs';
      loadPDF();
    } catch (err) {
      console.error('Error initializing PDF.js:', err);
      setError('PDF.js 初始化失败: ' + err.message);
      setIsLoading(false);
    }
  };

  const loadPDF = async () => {
    if (!pdfjsLib) return;
    
    setIsLoading(true);
    setLoadingStep('正在读取文件...');
    setError(null);
    
    try {
      const file = await getBookFile(book.fileId);
      console.log('Loading book file:', book.fileId, file ? 'found' : 'not found');
      
      if (!file) {
        throw new Error('找不到绘本文件');
      }
      
      setLoadingStep('正在解析PDF...');
      
      let arrayBuffer;
      if (file.arrayBuffer) {
        arrayBuffer = await file.arrayBuffer();
      } else {
        arrayBuffer = file;
      }
      
      console.log('PDF size:', arrayBuffer.byteLength);
      const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      
      setPdfDoc(pdf);
      setTotalPages(pdf.numPages);
      setCurrentPage(book.currentPage || 1);
      setIsLoading(false);
    } catch (err) {
      console.error('Error loading PDF:', err);
      setError(err.message || '加载失败，请重试');
      setIsLoading(false);
    }
  };

  const renderPage = useCallback(async () => {
    if (!pdfDoc || currentPage < 1 || currentPage > totalPages || !containerRef.current) return;

    try {
      const page = await pdfDoc.getPage(currentPage);
      const viewport = page.getViewport({ scale: scale * Math.min(window.innerWidth / 600, 1.5) });
      
      const canvas = containerRef.current;
      if (!canvas) return;
      
      const context = canvas.getContext('2d');
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      await page.render({
        canvasContext: context,
        viewport: viewport,
      }).promise;
    } catch (err) {
      console.error('Error rendering page:', err);
    }
  }, [pdfDoc, currentPage, scale, totalPages]);

  useEffect(() => {
    renderPage();
  }, [renderPage]);

  useEffect(() => {
    const saveProgress = async () => {
      if (currentPage > 0) {
        await useBookStore.getState().updateBookProgress(book.id, currentPage);
      }
    };
    
    const timer = setTimeout(saveProgress, 2000);
    return () => clearTimeout(timer);
  }, [currentPage, book.id]);

  const goToPage = useCallback((page) => {
    const newPage = Math.max(1, Math.min(page, totalPages));
    if (newPage !== currentPage) {
      setCurrentPage(newPage);
      playPageSound();
    }
  }, [totalPages, currentPage]);

  const nextPage = () => goToPage(currentPage + 1);
  const prevPage = () => goToPage(currentPage - 1);

  const zoomIn = () => setScale(s => Math.min(s + 0.25, 3));
  const zoomOut = () => setScale(s => Math.max(s - 0.25, 0.5));

  const toggleBookmark = () => {
    setBookmarkPage(bookmarkPage === currentPage ? null : currentPage);
  };

  const handleTouchStart = (e) => {
    const touchStartX = e.touches[0].clientX;
    const touchStartY = e.touches[0].clientY;
    
    const handleTouchEnd = (e) => {
      const touchEndX = e.changedTouches[0].clientX;
      const touchEndY = e.changedTouches[0].clientY;
      
      const diffX = touchStartX - touchEndX;
      const diffY = touchStartY - touchEndY;
      
      if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 50) {
        if (diffX > 0) {
          nextPage();
        } else {
          prevPage();
        }
      }
      
      document.removeEventListener('touchend', handleTouchEnd);
    };
    
    document.addEventListener('touchend', handleTouchEnd);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary border-t-transparent mx-auto mb-4"></div>
          <p className="text-white text-lg">{loadingStep}</p>
          <p className="text-gray-400 text-sm mt-2">{book.title}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center p-8 max-w-md">
          <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-red-500 text-4xl">!</span>
          </div>
          <p className="text-white text-lg mb-2">加载失败</p>
          <p className="text-gray-400 mb-6 text-sm">{error}</p>
          <div className="flex flex-col gap-3">
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={loadPDF}
              className="px-6 py-3 bg-primary text-white rounded-xl font-bold"
            >
              重新加载
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={onBack}
              className="px-6 py-3 bg-white/10 text-white rounded-xl font-bold"
            >
              返回图书馆
            </motion.button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen bg-gray-900 touch-friendly relative"
      onTouchStart={handleTouchStart}
    >
      <AnimatePresence>
        {showControls && (
          <>
            <motion.header
              initial={{ y: -80 }}
              animate={{ y: 0 }}
              exit={{ y: -80 }}
              className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-gray-900/90 to-transparent"
            >
              <div className="flex items-center justify-between px-4 py-4">
                <div className="flex items-center gap-3">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={onBack}
                    className="p-3 bg-white/10 backdrop-blur-sm rounded-full text-white touch-friendly"
                  >
                    <ArrowLeft size={24} />
                  </motion.button>
                  <div className="hidden sm:block">
                    <h1 className="text-white font-bold text-lg truncate max-w-[200px]">
                      {book.title}
                    </h1>
                    <p className="text-white/60 text-sm">
                      {currentPage} / {totalPages} 页
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={toggleBookmark}
                    className={`p-3 rounded-full touch-friendly ${
                      bookmarkPage === currentPage 
                        ? 'bg-yellow-500 text-white' 
                        : 'bg-white/10 backdrop-blur-sm text-white'
                    }`}
                  >
                    <Bookmark size={20} fill={bookmarkPage === currentPage ? 'currentColor' : 'none'} />
                  </motion.button>
                  
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowSoundPanel(!showSoundPanel)}
                    className={`p-3 rounded-full touch-friendly ${
                      getSoundEnabled() 
                        ? 'bg-secondary text-white' 
                        : 'bg-white/10 backdrop-blur-sm text-white'
                    }`}
                  >
                    <Speaker size={20} />
                  </motion.button>
                  
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowMusicPanel(!showMusicPanel)}
                    className={`p-3 rounded-full touch-friendly ${
                      isPlayingMusic 
                        ? 'bg-primary text-white' 
                        : 'bg-white/10 backdrop-blur-sm text-white'
                    }`}
                  >
                    <Music size={20} />
                  </motion.button>
                  
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowControls(false)}
                    className="p-3 bg-white/10 backdrop-blur-sm rounded-full text-white touch-friendly"
                  >
                    <Settings size={20} />
                  </motion.button>
                </div>
              </div>
            </motion.header>

            <motion.footer
              initial={{ y: 80 }}
              animate={{ y: 0 }}
              exit={{ y: 80 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-gradient-to-t from-gray-900/90 to-transparent"
            >
              <div className="flex items-center justify-center gap-4 px-4 py-6">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={prevPage}
                  disabled={currentPage <= 1}
                  className="p-4 bg-white/10 backdrop-blur-sm rounded-full text-white disabled:opacity-30 touch-friendly"
                >
                  <ChevronLeft size={32} />
                </motion.button>

                <div className="flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={zoomOut}
                    className="p-2 text-white touch-friendly"
                  >
                    <ZoomOut size={20} />
                  </motion.button>
                  <span className="text-white text-sm w-12 text-center">
                    {Math.round(scale * 100)}%
                  </span>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={zoomIn}
                    className="p-2 text-white touch-friendly"
                  >
                    <ZoomIn size={20} />
                  </motion.button>
                </div>

                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={nextPage}
                  disabled={currentPage >= totalPages}
                  className="p-4 bg-white/10 backdrop-blur-sm rounded-full text-white disabled:opacity-30 touch-friendly"
                >
                  <ChevronRight size={32} />
                </motion.button>
              </div>

              <div className="pb-6 px-4">
                <div className="flex items-center justify-center gap-2">
                  <input
                    type="range"
                    min={1}
                    max={totalPages}
                    value={currentPage}
                    onChange={(e) => goToPage(parseInt(e.target.value))}
                    className="w-full max-w-md h-2 bg-white/20 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer"
                  />
                </div>
              </div>
            </motion.footer>
          </>
        )}
      </AnimatePresence>

      {!showControls && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => setShowControls(true)}
          className="fixed top-4 right-4 z-50 p-3 bg-white/10 backdrop-blur-sm rounded-full text-white touch-friendly"
        >
          <Settings size={20} />
        </motion.button>
      )}

      <SoundControl 
        isOpen={showSoundPanel} 
        onClose={() => setShowSoundPanel(false)}
        position="top"
      />

      <AnimatePresence>
        {showMusicPanel && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-16 left-4 right-4 z-50 bg-gray-800/95 backdrop-blur-sm rounded-2xl p-4 shadow-2xl"
          >
            <div className="max-w-md mx-auto">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Music size={20} className="text-primary" />
                  <h3 className="text-white font-bold">背景音乐</h3>
                </div>
                <button
                  onClick={() => setShowMusicPanel(false)}
                  className="text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  if (isPlayingMusic) {
                    setIsPlayingMusic(false);
                  } else {
                    if (!customMusic) {
                      document.getElementById('music-upload-input').click();
                    } else {
                      setSelectedMusicType('custom');
                      setIsPlayingMusic(true);
                    }
                  }
                }}
                className={`w-full p-4 rounded-xl flex items-center gap-3 mb-4 ${
                  isPlayingMusic 
                    ? 'bg-primary text-white' 
                    : customMusic 
                      ? 'bg-green-600 text-white' 
                      : 'bg-gray-700 text-white'
                }`}
              >
                {isPlayingMusic ? (
                  <Pause size={24} />
                ) : (
                  <Play size={24} />
                )}
                <span className="flex-1 text-left">
                  {customMusic 
                    ? (isPlayingMusic ? '暂停播放' : '开始播放') 
                    : '点击上传音乐'}
                </span>
                {!customMusic && (
                  <label className="p-2 bg-white/20 rounded-lg cursor-pointer">
                    <Upload size={18} />
                    <input
                      id="music-upload-input"
                      type="file"
                      accept="audio/*"
                      onChange={handleMusicUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </motion.button>

              {customMusic && (
                <div className="bg-gray-700 rounded-xl p-4">
                  <div className="flex items-center gap-3 mb-3">
                    <Music size={20} className="text-primary" />
                    <span className="text-white text-sm flex-1 truncate">
                      自定义音乐
                    </span>
                    {isPlayingMusic && (
                      <div className="flex gap-1">
                        <motion.div
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ repeat: Infinity, duration: 0.5 }}
                          className="w-1 h-4 bg-primary rounded-full"
                        />
                        <motion.div
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ repeat: Infinity, duration: 0.5, delay: 0.2 }}
                          className="w-1 h-4 bg-primary rounded-full"
                        />
                        <motion.div
                          animate={{ scale: [1, 1.2, 1] }}
                          transition={{ repeat: Infinity, duration: 0.5, delay: 0.4 }}
                          className="w-1 h-4 bg-primary rounded-full"
                        />
                      </div>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setMusicVolume(Math.max(0, musicVolume - 0.1))}
                      className="p-2 text-white hover:text-primary transition-colors"
                    >
                      <VolumeX size={18} />
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.1}
                      value={musicVolume}
                      onChange={(e) => setMusicVolume(parseFloat(e.target.value))}
                      className="flex-1 h-1 bg-gray-600 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full"
                    />
                    <button
                      onClick={() => setMusicVolume(Math.min(1, musicVolume + 0.1))}
                      className="p-2 text-white hover:text-primary transition-colors"
                    >
                      <Volume2 size={18} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-center min-h-screen pt-20 pb-32 px-4">
        <div className="relative">
          <canvas
            ref={containerRef}
            className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-2xl"
          />
        </div>
      </div>
    </div>
  );
};

export default PDFReader;
