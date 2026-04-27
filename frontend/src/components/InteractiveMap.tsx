import React, { useCallback, useRef, useState, useEffect } from 'react';
import { GoogleMap, useJsApiLoader, LoadScript } from '@react-google-maps/api';
import { StoreData, Bounds, Filters } from '../types';
import MapMarkers from './MapMarkers';
import apiService from '../services/api';

interface InteractiveMapProps {
  filters: Filters;
}

const mapContainerStyle = {
  width: '100%',
  height: '100vh',
};

const center = {
  lat: 39.8283, // Center of US
  lng: -98.5795,
};

const InteractiveMap: React.FC<InteractiveMapProps> = ({ filters }) => {
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: process.env.REACT_APP_GOOGLE_MAPS_API_KEY || '',
  });

  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [markers, setMarkers] = useState<StoreData[]>([]);
  const [tier, setTier] = useState<'country' | 'regional' | 'street'>('country');
  const [zoom, setZoom] = useState(4);
  const [loading, setLoading] = useState(false);
  const [selectedMarker, setSelectedMarker] = useState<StoreData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastBoundsRef = useRef<Bounds | null>(null);
  const lastZoomRef = useRef<number>(0);
  const lastFiltersRef = useRef<Filters>({ state: [], brand: [], status: [] });

  const fetchLocations = useCallback(async (bounds: Bounds, zoomLevel: number, currentFilters: Filters) => {
    if (loading) return;

    setLoading(true);
    setError(null);

    try {
      const response = await apiService.getLocations(bounds, zoomLevel, currentFilters);
      setMarkers(response.data);
      setTier(response.tier);
      setZoom(response.zoom);
    } catch (err) {
      console.error('Failed to fetch locations:', err);
      setError('Failed to load location data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [loading]);

  const handleMapBoundsChanged = useCallback(() => {
    if (!map) return;

    const bounds = map.getBounds();
    if (!bounds) return;

    const newBounds: Bounds = {
      ne: {
        lat: bounds.getNorthEast().lat(),
        lng: bounds.getNorthEast().lng(),
      },
      sw: {
        lat: bounds.getSouthWest().lat(),
        lng: bounds.getSouthWest().lng(),
      },
    };

    const currentZoom = map.getZoom() || 4;

    // Clear debounce timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Check if we need to fetch new data
    const boundsChanged = !lastBoundsRef.current || 
      Math.abs(newBounds.ne.lat - lastBoundsRef.current.ne.lat) > 0.01 ||
      Math.abs(newBounds.ne.lng - lastBoundsRef.current.ne.lng) > 0.01 ||
      Math.abs(newBounds.sw.lat - lastBoundsRef.current.sw.lat) > 0.01 ||
      Math.abs(newBounds.sw.lng - lastBoundsRef.current.sw.lng) > 0.01;

    const zoomChanged = Math.abs(currentZoom - lastZoomRef.current) > 0.5;
    const filtersChanged = JSON.stringify(filters) !== JSON.stringify(lastFiltersRef.current);

    if (boundsChanged || zoomChanged || filtersChanged) {
      // Debounce the fetch call
      debounceTimerRef.current = setTimeout(() => {
        fetchLocations(newBounds, currentZoom, filters);
        lastBoundsRef.current = newBounds;
        lastZoomRef.current = currentZoom;
        lastFiltersRef.current = { ...filters };
      }, 300);
    }
  }, [map, fetchLocations, filters]);

  const onLoad = useCallback((mapInstance: google.maps.Map) => {
    setMap(mapInstance);
    
    // Initial fetch
    const bounds = mapInstance.getBounds();
    if (bounds) {
      const initialBounds: Bounds = {
        ne: {
          lat: bounds.getNorthEast().lat(),
          lng: bounds.getNorthEast().lng(),
        },
        sw: {
          lat: bounds.getSouthWest().lat(),
          lng: bounds.getSouthWest().lng(),
        },
      };
      fetchLocations(initialBounds, mapInstance.getZoom() || 4, filters);
      lastBoundsRef.current = initialBounds;
      lastZoomRef.current = mapInstance.getZoom() || 4;
      lastFiltersRef.current = { ...filters };
    }
  }, [fetchLocations, filters]);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  const handleMarkerClick = useCallback((marker: StoreData) => {
    setSelectedMarker(marker);
  }, []);

  const handleInfoWindowClose = useCallback(() => {
    setSelectedMarker(null);
  }, []);

  // Refetch when filters change
  useEffect(() => {
    if (map && lastBoundsRef.current) {
      fetchLocations(lastBoundsRef.current, map.getZoom() || 4, filters);
      lastFiltersRef.current = { ...filters };
    }
  }, [filters, map, fetchLocations]);

  if (!isLoaded) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        fontFamily: 'Arial, sans-serif'
      }}>
        <div>Loading map...</div>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100vh' }}>
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={center}
        zoom={4}
        onLoad={onLoad}
        onUnmount={onUnmount}
        onBoundsChanged={handleMapBoundsChanged}
        onZoomChanged={handleMapBoundsChanged}
        options={{
          restriction: {
            latLngBounds: {
              north: 71.5,
              south: 18.0,
              east: -66.0,
              west: 170.0,
            },
            strictBounds: false,
          },
          styles: [
            {
              featureType: 'administrative',
              elementType: 'geometry',
              stylers: [{ visibility: 'on' }],
            },
            {
              featureType: 'water',
              elementType: 'geometry',
              stylers: [{ color: '#e9e9e9' }, { lightness: 17 }],
            },
          ],
        }}
      />

      <MapMarkers
        data={markers}
        tier={tier}
        onMarkerClick={handleMarkerClick}
        selectedMarker={selectedMarker}
        onInfoWindowClose={handleInfoWindowClose}
      />

      {/* Status overlay */}
      <div style={{
        position: 'absolute',
        top: '10px',
        right: '10px',
        background: 'white',
        padding: '10px',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
        fontFamily: 'Arial, sans-serif',
        fontSize: '14px',
        zIndex: 10,
      }}>
        <div><strong>Zoom Level:</strong> {zoom.toFixed(1)}</div>
        <div><strong>View Mode:</strong> {tier.charAt(0).toUpperCase() + tier.slice(1)}</div>
        <div><strong>Markers:</strong> {markers.length}</div>
        {loading && <div style={{ color: '#4285F4', marginTop: '5px' }}>Loading...</div>}
        {error && <div style={{ color: '#EA4335', marginTop: '5px' }}>{error}</div>}
      </div>
    </div>
  );
};

export default InteractiveMap;
