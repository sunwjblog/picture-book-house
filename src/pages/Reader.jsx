import { useState, useEffect } from 'react';
import PDFReader from './PDFReader';

const Reader = ({ book, onBack }) => {
  const [readerType, setReaderType] = useState('pdf');

  useEffect(() => {
    if (book.fileType === 'application/epub+zip') {
      setReaderType('epub');
    } else {
      setReaderType('pdf');
    }
  }, [book]);

  if (readerType === 'pdf') {
    return <PDFReader book={book} onBack={onBack} />;
  }

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="text-center p-8">
        <div className="w-20 h-20 bg-secondary/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <span className="text-secondary text-4xl">E</span>
        </div>
        <h2 className="text-white text-2xl font-bold mb-2">EPUB 阅读器</h2>
        <p className="text-gray-400 mb-6">
          EPUB 格式阅读器正在开发中，敬请期待！
        </p>
        <p className="text-gray-500 mb-6 text-sm">
          当前绘本：《{book.title}》
        </p>
        <button
          onClick={onBack}
          className="px-6 py-3 bg-white text-gray-900 rounded-xl font-bold"
        >
          返回图书馆
        </button>
      </div>
    </div>
  );
};

export default Reader;
