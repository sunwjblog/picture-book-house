import { useState, useEffect } from 'react';
import Library from './pages/Library';
import Reader from './pages/Reader';
import ImportBook from './pages/ImportBook';
import useBookStore from './store/bookStore';
import './index.css';

function App() {
  const [currentView, setCurrentView] = useState('library');
  const [showImport, setShowImport] = useState(false);
  const { loadBooks, currentBook, clearCurrentBook } = useBookStore();

  useEffect(() => {
    loadBooks();
  }, [loadBooks]);

  const handleOpenBook = (book) => {
    useBookStore.getState().setCurrentBook(book);
    setCurrentView('reader');
  };

  const handleBackToLibrary = () => {
    clearCurrentBook();
    setCurrentView('library');
  };

  const handleImportComplete = () => {
    setShowImport(false);
    setCurrentView('library');
    loadBooks();
  };

  if (showImport) {
    return <ImportBook onComplete={handleImportComplete} onCancel={() => setShowImport(false)} />;
  }

  if (currentView === 'reader' && currentBook) {
    return <Reader book={currentBook} onBack={handleBackToLibrary} />;
  }

  return <Library onOpenBook={handleOpenBook} onImport={() => setShowImport(true)} />;
}

export default App;
