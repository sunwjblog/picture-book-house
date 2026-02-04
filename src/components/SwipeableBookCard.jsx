import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Book, Clock, BookOpen, Trash2 } from 'lucide-react';
import localforage from 'localforage';
import useBookStore from '../store/bookStore';

const fileStore = localforage.createInstance({
  name: 'PictureBookHouse',
  storeName: 'bookfiles',
});

const SwipeableBookCard = ({ book, onDelete, onOpen, children }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [offsetX, setOffsetX] = useState(0);
  const startX = useRef(0);
  const cardRef = useRef(null);
  const { deleteBook } = useBookStore();

  const handleTouchStart = useCallback((e) => {
    startX.current = e.touches[0].clientX;
    setIsDragging(true);
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (!isDragging) return;
    const currentX = e.touches[0].clientX;
    const diff = currentX - startX.current;
    
    if (diff < 0) {
      setOffsetX(Math.max(diff, -100));
    }
  }, [isDragging]);

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false);
    
    if (offsetX < -50) {
      setShowDeleteConfirm(true);
    }
    
    setOffsetX(0);
  }, [offsetX]);

  const handleDelete = async () => {
    try {
      await fileStore.removeItem(book.id);
      await deleteBook(book.id);
      onDelete(book.id);
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '未阅读';
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN');
  };

  return (
    <>
      <div className="relative overflow-hidden">
        <motion.div
          ref={cardRef}
          style={{ x: offsetX }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="touch-friendly cursor-pointer"
          onClick={() => onOpen(book)}
        >
          <div className="bg-white rounded-3xl overflow-hidden shadow-lg border-4 border-secondary/20 hover:border-primary/40 transition-colors">
            <div className="aspect-[3/4] bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center relative overflow-hidden">
              {book.cover ? (
                <img 
                  src={book.cover} 
                  alt={book.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center p-4">
                  <Book size={64} className="mx-auto text-primary/50 mb-2" />
                  <span className="text-text-dark/60 text-sm">{book.fileType === 'application/pdf' ? 'PDF' : 'EPUB'}</span>
                </div>
              )}
            </div>

            <div className="p-4">
              <h3 className="font-bold text-text-dark text-lg leading-tight mb-1 line-clamp-2">
                {book.title}
              </h3>
              <p className="text-text-dark/60 text-sm mb-3">{book.author}</p>
              
              <div className="flex items-center justify-between text-xs text-text-dark/40">
                <div className="flex items-center gap-1">
                  <Clock size={12} />
                  <span>{formatDate(book.lastRead)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span>{book.totalPages}页</span>
                </div>
              </div>

              {book.currentPage > 0 && (
                <div className="mt-3">
                  <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${(book.currentPage / book.totalPages) * 100}%` }}
                      className="h-full bg-gradient-to-r from-primary to-secondary"
                    />
                  </div>
                  <p className="text-xs text-text-dark/40 mt-1">
                    已读 {book.currentPage} / {book.totalPages} 页
                  </p>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        <motion.button
          initial={{ x: 100 }}
          animate={{ x: offsetX < -30 ? 0 : 100 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          onClick={() => setShowDeleteConfirm(true)}
          className="absolute right-0 top-0 bottom-0 w-24 bg-red-500 flex items-center justify-center"
        >
          <Trash2 size={28} className="text-white" />
        </motion.button>
      </div>

      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setShowDeleteConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-sm w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Trash2 size={32} className="text-red-500" />
                </div>
                <h3 className="text-xl font-bold text-text-dark mb-2">确认删除</h3>
                <p className="text-text-dark/60 mb-6">
                  确定要删除《{book.title}》吗？<br />
                  <span className="text-sm text-text-dark/40">删除后无法恢复</span>
                </p>
                
                <div className="flex gap-3">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowDeleteConfirm(false)}
                    className="flex-1 py-3 bg-gray-100 text-text-dark rounded-xl font-bold"
                  >
                    取消
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      setShowDeleteConfirm(false);
                      handleDelete();
                    }}
                    className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold"
                  >
                    删除
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default SwipeableBookCard;
