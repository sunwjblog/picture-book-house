import localforage from 'localforage';

const fileStore = localforage.createInstance({
  name: 'PictureBookHouse',
  storeName: 'bookfiles',
});

export const FILE_TYPES = {
  PDF: 'application/pdf',
  EPUB: 'application/epub+zip',
};

export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

export const validateFile = (file) => {
  const errors = [];

  if (!Object.values(FILE_TYPES).includes(file.type)) {
    errors.push('不支持的文件格式，请上传 PDF 或 EPUB 文件');
  }

  if (file.size > MAX_FILE_SIZE) {
    errors.push('文件大小不能超过 100MB');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
};

export const readFileAsArrayBuffer = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (e) => reject(e);
    reader.readAsArrayBuffer(file);
  });
};

export const readFileAsDataURL = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(file);
  });
};

export const generateBookCover = async (file, type) => {
  if (type === 'application/pdf') {
    return await generatePDFCover(file);
  } else if (type === 'application/epub+zip') {
    return await generateEPUBCover(file);
  }
  return null;
};

const generatePDFCover = async (file) => {
  try {
    const pdfjsLib = await import('pdfjs-dist');
    
    if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@5.4.624/build/pdf.worker.min.mjs';
    }
    
    const arrayBuffer = await readFileAsArrayBuffer(file);
    const pdf = await pdfjsLib.getDocument({ 
      data: arrayBuffer,
      useWorkerFetch: false,
      isEvalSupported: false,
      useSystemFonts: false
    }).promise;
    const page = await pdf.getPage(1);
    
    const viewport = page.getViewport({ scale: 0.5 });
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;
    
    await page.render({
      canvasContext: context,
      viewport: viewport,
    }).promise;
    
    return canvas.toDataURL('image/jpeg', 0.7);
  } catch (error) {
    console.error('Error generating PDF cover:', error);
    return null;
  }
};

const generateEPUBCover = async (file) => {
  try {
    const epubjs = await import('epubjs');
    const book = epubjs.default(file);
    await book.ready;
    
    const cover = await book.coverUrl();
    return cover;
  } catch (error) {
    console.error('Error generating EPUB cover:', error);
    return null;
  }
};

export const extractBookMetadata = async (file, type) => {
  const metadata = {
    title: file.name.replace(/\.(pdf|epub)$/i, ''),
    author: '未知作者',
    fileSize: file.size,
    fileType: type,
    totalPages: 0,
  };

  try {
    if (type === 'application/pdf') {
      const pdfjsLib = await import('pdfjs-dist');
      
      if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://unpkg.com/pdfjs-dist@5.4.624/build/pdf.worker.min.mjs';
      }
      
      const arrayBuffer = await readFileAsArrayBuffer(file);
      const pdf = await pdfjsLib.getDocument({ 
        data: arrayBuffer,
        useWorkerFetch: false,
        isEvalSupported: false,
        useSystemFonts: false
      }).promise;
      metadata.totalPages = pdf.numPages;
    } else if (type === 'application/epub+zip') {
      const epubjs = await import('epubjs');
      const book = epubjs.default(file);
      await book.ready;
      
      const bookPackage = await book.packaging;
      metadata.title = bookPackage.metadata.title || metadata.title;
      metadata.author = bookPackage.metadata.creator || metadata.author;
      metadata.totalPages = await book.locations.total() || 0;
    }
  } catch (error) {
    console.error('Error extracting metadata:', error);
  }

  return metadata;
};

export const storeBookFile = async (bookId, file) => {
  try {
    const arrayBuffer = await readFileAsArrayBuffer(file);
    await fileStore.setItem(bookId, arrayBuffer);
    console.log('File stored:', bookId, arrayBuffer.byteLength);
    return true;
  } catch (error) {
    console.error('Error storing book file:', error);
    throw error;
  }
};

export const getBookFile = async (bookId) => {
  try {
    const file = await fileStore.getItem(bookId);
    console.log('File retrieved:', bookId, file ? file.byteLength : 'null');
    return file;
  } catch (error) {
    console.error('Error getting book file:', error);
    throw error;
  }
};

export const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};
