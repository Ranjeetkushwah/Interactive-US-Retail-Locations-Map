export interface Bounds {
  ne: {
    lat: number;
    lng: number;
  };
  sw: {
    lat: number;
    lng: number;
  };
}

export interface Filters {
  state: string[];
  brand: string[];
  status: string[];
}

export interface StoreData {
  type: 'state' | 'cluster' | 'marker';
  id?: number;
  state?: string;
  count?: number;
  displayCount: string;
  latitude: number;
  longitude: number;
  brand_initial?: string;
  city?: string;
  zipcode?: string;
  status?: string;
  storeType?: string;
  channel?: string;
}

export interface ApiResponse {
  tier: 'country' | 'regional' | 'street';
  zoom: number;
  bounds: Bounds;
  filters: Filters;
  data: StoreData[];
  count: number;
}

export interface FilterOptions {
  states: string[];
  brands: string[];
  statuses: string[];
}
