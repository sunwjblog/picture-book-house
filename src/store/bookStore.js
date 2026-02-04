import { create } from 'zustand';
import localforage from 'localforage';

const bookStore = localforage.createInstance({
  name: 'PictureBookHouse',
  storeName: 'books',
});

const fileStore = localforage.createInstance({
  name: 'PictureBookHouse',
  storeName: 'bookfiles',
});

const useBookStore = create((set, get) => ({
  books: [],
  currentBook: null,
  currentPage: 0,
  isLoading: false,
  error: null,

  loadBooks: async () => {
    set({ isLoading: true });
    try {
      const books = await bookStore.getItem('books');
      console.log('Loaded books:', books);
      if (books) {
        set({ books: Array.isArray(books) ? books : [] });
      }
    } catch (error) {
      console.error('Error loading books:', error);
      set({ error: error.message });
    } finally {
      set({ isLoading: false });
    }
  },

  addBook: async (bookData) => {
    set({ isLoading: true });
    try {
      const { books } = get();
      const bookId = bookData.fileId || Date.now().toString();
      const newBook = {
        id: bookId,
        ...bookData,
        addedAt: new Date().toISOString(),
        lastRead: null,
        currentPage: 0,
      };
      const updatedBooks = [...books, newBook];
      await bookStore.setItem('books', updatedBooks);
      set({ books: updatedBooks });
      console.log('Book added:', bookId);
      return newBook;
    } catch (error) {
      console.error('Error adding book:', error);
      set({ error: error.message });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  deleteBook: async (bookId) => {
    set({ isLoading: true });
    try {
      const { books } = get();
      const updatedBooks = books.filter(book => book.id !== bookId);
      await bookStore.setItem('books', updatedBooks);
      await fileStore.removeItem(bookId);
      set({ books: updatedBooks });
      console.log('Book deleted:', bookId);
    } catch (error) {
      console.error('Error deleting book:', error);
      set({ error: error.message });
      throw error;
    } finally {
      set({ isLoading: false });
    }
  },

  updateBookProgress: async (bookId, page) => {
    try {
      const { books } = get();
      const updatedBooks = books.map(book => {
        if (book.id === bookId) {
          return {
            ...book,
            currentPage: page,
            lastRead: new Date().toISOString(),
          };
        }
        return book;
      });
      await bookStore.setItem('books', updatedBooks);
      set({ books: updatedBooks, currentPage: page });
    } catch (error) {
      console.error('Error updating progress:', error);
      set({ error: error.message });
    }
  },

  setCurrentBook: (book) => {
    set({ currentBook: book, currentPage: book?.currentPage || 0 });
  },

  clearCurrentBook: () => {
    set({ currentBook: null, currentPage: 0 });
  },

  getBookProgress: (bookId) => {
    const { books } = get();
    const book = books.find(b => b.id === bookId);
    return book ? { page: book.currentPage, lastRead: book.lastRead } : null;
  },
}));

export default useBookStore;
