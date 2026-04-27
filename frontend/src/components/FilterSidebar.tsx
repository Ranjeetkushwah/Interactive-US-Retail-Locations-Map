import React, { useState, useEffect } from 'react';
import { FilterOptions, Filters } from '../types';
import apiService from '../services/api';

interface FilterSidebarProps {
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
  isOpen: boolean;
  onToggle: () => void;
}

const FilterSidebar: React.FC<FilterSidebarProps> = ({
  filters,
  onFiltersChange,
  isOpen,
  onToggle,
}) => {
  const [filterOptions, setFilterOptions] = useState<FilterOptions>({
    states: [],
    brands: [],
    statuses: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFilterOptions = async () => {
      try {
        const options = await apiService.getFilterOptions();
        setFilterOptions(options);
      } catch (error) {
        console.error('Failed to load filter options:', error);
      } finally {
        setLoading(false);
      }
    };

    loadFilterOptions();
  }, []);

  const handleCheckboxChange = (
    category: keyof Filters,
    value: string,
    checked: boolean
  ) => {
    const currentFilters = filters[category];
    let newFilters: string[];

    if (checked) {
      newFilters = [...currentFilters, value];
    } else {
      newFilters = currentFilters.filter(item => item !== value);
    }

    onFiltersChange({
      ...filters,
      [category]: newFilters,
    });
  };

  const clearFilters = () => {
    onFiltersChange({ state: [], brand: [], status: [] });
  };

  if (!isOpen) {
    return (
      <button
        onClick={onToggle}
        className="fixed top-4 left-4 z-10 bg-white p-2 rounded-lg shadow-lg hover:bg-gray-50"
        style={{ fontFamily: 'Arial, sans-serif' }}
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="3" y1="12" x2="21" y2="12"></line>
          <line x1="3" y1="6" x2="21" y2="6"></line>
          <line x1="3" y1="18" x2="21" y2="18"></line>
        </svg>
      </button>
    );
  }

  return (
    <div className="fixed top-0 left-0 h-full w-80 bg-white shadow-xl z-20 overflow-y-auto" style={{ fontFamily: 'Arial, sans-serif' }}>
      <div className="p-4">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold">Filters</h2>
          <button onClick={onToggle} className="text-gray-500 hover:text-gray-700">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <button
          onClick={clearFilters}
          className="mb-4 px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300 w-full"
        >
          Clear All Filters
        </button>

        {loading ? (
          <div className="text-center py-8">Loading filter options...</div>
        ) : (
          <>
            {/* State Filter */}
            <div className="mb-6">
              <h3 className="font-semibold mb-3">State</h3>
              <div className="max-h-48 overflow-y-auto border border-gray-200 rounded">
                {filterOptions.states.map(state => (
                  <label key={state} className="flex items-center p-2 hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={filters.state.includes(state)}
                      onChange={(e) => handleCheckboxChange('state', state, e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm">{state}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Brand Filter */}
            <div className="mb-6">
              <h3 className="font-semibold mb-3">Brand</h3>
              <div className="max-h-48 overflow-y-auto border border-gray-200 rounded">
                {filterOptions.brands.map(brand => (
                  <label key={brand} className="flex items-center p-2 hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={filters.brand.includes(brand)}
                      onChange={(e) => handleCheckboxChange('brand', brand, e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm">{brand}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Status Filter */}
            <div className="mb-6">
              <h3 className="font-semibold mb-3">Status</h3>
              <div className="max-h-48 overflow-y-auto border border-gray-200 rounded">
                {filterOptions.statuses.map(status => (
                  <label key={status} className="flex items-center p-2 hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={filters.status.includes(status)}
                      onChange={(e) => handleCheckboxChange('status', status, e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm">{status}</span>
                  </label>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default FilterSidebar;
