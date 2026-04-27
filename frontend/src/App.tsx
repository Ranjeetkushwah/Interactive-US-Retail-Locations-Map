import React, { useState } from 'react';
import { Filters } from './types';
import InteractiveMap from './components/InteractiveMap';
import FilterSidebar from './components/FilterSidebar';
import ErrorBoundary from './components/ErrorBoundary';
import './utils/storage'; // Import storage utilities early
import './App.css';

function App() {
  const [filters, setFilters] = useState<Filters>({
    state: [],
    brand: [],
    status: [],
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <ErrorBoundary>
      <div className="App">
        <FilterSidebar
          filters={filters}
          onFiltersChange={setFilters}
          isOpen={isSidebarOpen}
          onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        />
        <InteractiveMap filters={filters} />
      </div>
    </ErrorBoundary>
  );
}

export default App;
