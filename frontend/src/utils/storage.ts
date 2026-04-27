// Safe localStorage wrapper that handles access denied errors
export const safeStorage = {
  getItem: (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      console.warn('localStorage access denied, using memory storage instead');
      return memoryStorage.getItem(key);
    }
  },
  
  setItem: (key: string, value: string): void => {
    try {
      localStorage.setItem(key, value);
    } catch (error) {
      console.warn('localStorage access denied, using memory storage instead');
      memoryStorage.setItem(key, value);
    }
  },
  
  removeItem: (key: string): void => {
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.warn('localStorage access denied, using memory storage instead');
      memoryStorage.removeItem(key);
    }
  },
  
  clear: (): void => {
    try {
      localStorage.clear();
    } catch (error) {
      console.warn('localStorage access denied, using memory storage instead');
      memoryStorage.clear();
    }
  }
};

// Fallback in-memory storage
const memoryStorage = {
  data: new Map<string, string>(),
  
  getItem: (key: string): string | null => {
    return memoryStorage.data.get(key) || null;
  },
  
  setItem: (key: string, value: string): void => {
    memoryStorage.data.set(key, value);
  },
  
  removeItem: (key: string): void => {
    memoryStorage.data.delete(key);
  },
  
  clear: (): void => {
    memoryStorage.data.clear();
  }
};

// Override localStorage globally to use our safe version
if (typeof window !== 'undefined') {
  try {
    Object.defineProperty(window, 'localStorage', {
      get: function() {
        return safeStorage;
      },
      set: function(value) {
        // Allow setting localStorage if needed
      },
      configurable: true
    });
  } catch (error) {
    console.warn('Could not override localStorage:', error);
  }
}
