import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Book, Plus, Search, Trash2, Clock, BookOpen } from 'lucide-react';
import useBookStore from '../store/bookStore';
import SwipeableBookCard from '../components/SwipeableBookCard';

const Library = ({ onOpenBook, onImport }) => {
  const { books, isLoading, loadBooks } = useBookStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [localBooks, setLocalBooks] = useState([]);
  const [deletedBook, setDeletedBook] = useState(null);

  useEffect(() => {
    setLocalBooks(books);
  }, [books]);

  const handleDeleteBook = useCallback(async (bookId) => {
    const book = localBooks.find(b => b.id === bookId);
    setDeletedBook(book);
    
    setTimeout(() => {
      setLocalBooks(prev => prev.filter(b => b.id !== bookId));
      setDeletedBook(null);
    }, 500);
  }, [localBooks]);

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const filteredBooks = localBooks
    .filter(book => 
      book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      book.author.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      switch (sortBy) {
        case 'recent':
          return new Date(b.addedAt) - new Date(a.addedAt);
        case 'title':
          return a.title.localeCompare(b.title, 'zh-CN');
        case 'lastRead':
          return new Date(b.lastRead || 0) - new Date(a.lastRead || 0);
        default:
          return 0;
      }
    });

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-primary to-secondary rounded-2xl flex items-center justify-center">
                <Book size={28} className="text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-text-dark">亲子绘本屋</h1>
                <p className="text-sm text-text-dark/60">共 {localBooks.length} 本绘本</p>
              </div>
            </div>
            
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={onImport}
              className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-2xl font-bold shadow-lg hover:shadow-xl transition-shadow touch-friendly"
            >
              <Plus size={24} />
              <span className="hidden sm:inline">添加绘本</span>
            </motion.button>
          </div>

          <div className="mt-4 flex gap-3">
            <div className="relative flex-1">
              <Search size={20} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-dark/40" />
              <input
                type="text"
                placeholder="搜索绘本名称或作者..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-gray-100 rounded-xl text-text-dark placeholder-text-dark/40 focus:outline-none focus:ring-2 focus:ring-primary/30 touch-friendly"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-3 bg-gray-100 rounded-xl text-text-dark focus:outline-none focus:ring-2 focus:ring-primary/30 touch-friendly"
            >
              <option value="recent">最近添加</option>
              <option value="title">按书名</option>
              <option value="lastRead">最近阅读</option>
            </select>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
          </div>
        ) : filteredBooks.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20"
          >
            <div className="w-32 h-32 bg-gradient-to-br from-primary/20 to-secondary/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Book size={64} className="text-primary/50" />
            </div>
            <h2 className="text-2xl font-bold text-text-dark mb-2">
              {localBooks.length === 0 ? '还没有绘本呢' : '没有找到相关绘本'}
            </h2>
            <p className="text-text-dark/60 mb-6">
              {localBooks.length === 0 ? '点击右上角按钮添加第一本绘本吧！' : '试试其他搜索关键词'}
            </p>
            {localBooks.length === 0 && (
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={onImport}
                className="px-8 py-4 bg-primary text-white rounded-2xl font-bold shadow-lg touch-friendly"
              >
                立即添加绘本
              </motion.button>
            )}
          </motion.div>
        ) : (
          <motion.div 
            layout
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"
          >
            <AnimatePresence>
              {filteredBooks.map((book) => (
                <motion.div
                  key={book.id}
                  layout
                  initial={{ opacity: 1, scale: 1 }}
                  animate={deletedBook?.id === book.id ? { opacity: 0, scale: 0.8, x: -100 } : { opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                >
                  <SwipeableBookCard
                    book={book}
                    onOpen={onOpenBook}
                    onDelete={handleDeleteBook}
                  >
                    <div className="bg-white rounded-3xl overflow-hidden shadow-lg border-4 border-secondary/20">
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
                            <span>{book.lastRead ? new Date(book.lastRead).toLocaleDateString('zh-CN') : '未阅读'}</span>
                          </div>
                          <span>{book.totalPages}页</span>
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
                  </SwipeableBookCard>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </main>

      <footer className="text-center py-8 text-text-dark/40 text-sm">
        <p>亲子绘本屋 - 陪伴孩子的阅读时光</p>
        <p className="text-xs mt-1">提示：向左滑动绘本卡片可删除</p>
      </footer>
    </div>
  );
};

export default Library;
