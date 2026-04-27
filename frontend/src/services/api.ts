import { Bounds, Filters, ApiResponse, FilterOptions } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:3001';

class ApiService {
  private cache = new Map<string, ApiResponse>();

  private getCacheKey(bounds: Bounds, zoom: number, filters: Filters): string {
    return `${bounds.ne.lat.toFixed(4)},${bounds.ne.lng.toFixed(4)},${bounds.sw.lat.toFixed(4)},${bounds.sw.lng.toFixed(4)},${zoom.toFixed(1)},${JSON.stringify(filters)}`;
  }

  async getLocations(bounds: Bounds, zoom: number, filters: Filters): Promise<ApiResponse> {
    const cacheKey = this.getCacheKey(bounds, zoom, filters);
    
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const params = new URLSearchParams({
      ne_lat: bounds.ne.lat.toString(),
      ne_lng: bounds.ne.lng.toString(),
      sw_lat: bounds.sw.lat.toString(),
      sw_lng: bounds.sw.lng.toString(),
      zoom: zoom.toString(),
    });

    // Add filters to params
    filters.state.forEach(state => params.append('state', state));
    filters.brand.forEach(brand => params.append('brand', brand));
    filters.status.forEach(status => params.append('status', status));

    try {
      const response = await fetch(`${API_BASE_URL}/api/locations?${params}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: ApiResponse = await response.json();
      
      // Cache the response
      this.cache.set(cacheKey, data);
      
      // Limit cache size
      if (this.cache.size > 100) {
        const firstKey = this.cache.keys().next().value;
        if (firstKey) {
          this.cache.delete(firstKey);
        }
      }
      
      return data;
    } catch (error) {
      console.error('Error fetching locations:', error);
      throw error;
    }
  }

  async getFilterOptions(): Promise<FilterOptions> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/locations/filters`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error fetching filter options:', error);
      throw error;
    }
  }

  clearCache(): void {
    this.cache.clear();
  }
}

const apiService = new ApiService();
export default apiService;
