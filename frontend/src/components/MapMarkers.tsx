import React from 'react';
import { Marker, InfoWindow } from '@react-google-maps/api';
import { StoreData } from '../types';

interface MapMarkersProps {
  data: StoreData[];
  tier: 'country' | 'regional' | 'street';
  onMarkerClick?: (marker: StoreData) => void;
  selectedMarker?: StoreData | null;
  onInfoWindowClose?: () => void;
}

const MapMarkers: React.FC<MapMarkersProps> = ({
  data,
  tier,
  onMarkerClick,
  selectedMarker,
  onInfoWindowClose,
}) => {
  const getMarkerIcon = (item: StoreData) => {
    switch (item.type) {
      case 'state':
        return {
          path: 'M 0,0 m -75,0 a 75,75 0 1,0 150,0 a 75,75 0 1,0 -150,0',
          fillColor: '#4285F4',
          fillOpacity: 0.6,
          strokeColor: '#ffffff',
          strokeWeight: 2,
          scale: 0.3,
        };
      case 'cluster':
        return {
          path: 'M 0,0 m -50,0 a 50,50 0 1,0 100,0 a 50,50 0 1,0 -100,0',
          fillColor: '#EA4335',
          fillOpacity: 0.7,
          strokeColor: '#ffffff',
          strokeWeight: 2,
          scale: 0.4,
        };
      case 'marker':
        return {
          path: 'M 0,0 m -20,0 a 20,20 0 1,0 40,0 a 20,20 0 1,0 -40,0',
          fillColor: '#34A853',
          fillOpacity: 0.8,
          strokeColor: '#ffffff',
          strokeWeight: 2,
          scale: 0.5,
        };
      default:
        return {
          path: 'M 0,0 m -15,0 a 15,15 0 1,0 30,0 a 15,15 0 1,0 -30,0',
          fillColor: '#FBBC04',
          fillOpacity: 0.8,
          strokeColor: '#ffffff',
          strokeWeight: 2,
          scale: 0.5,
        };
    }
  };

  const getMarkerLabel = (item: StoreData) => {
    if (item.type === 'state' && item.state) {
      return {
        text: `${item.state.substring(0, 2).toUpperCase()}\n${item.displayCount}`,
        color: '#ffffff',
        fontSize: '12px',
        fontWeight: 'bold',
      };
    }
    
    if (item.type === 'cluster') {
      return {
        text: item.displayCount,
        color: '#ffffff',
        fontSize: '14px',
        fontWeight: 'bold',
      };
    }
    
    if (item.type === 'marker' && item.brand_initial) {
      return {
        text: item.brand_initial,
        color: '#ffffff',
        fontSize: '12px',
        fontWeight: 'bold',
      };
    }
    
    return undefined;
  };

  const getInfoWindowContent = (item: StoreData) => {
    switch (item.type) {
      case 'state':
        return (
          <div style={{ padding: '8px', fontFamily: 'Arial, sans-serif' }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 'bold' }}>
              {item.state}
            </h3>
            <p style={{ margin: '0', fontSize: '14px' }}>
              Total Stores: <strong>{item.count?.toLocaleString()}</strong>
            </p>
          </div>
        );
      case 'cluster':
        return (
          <div style={{ padding: '8px', fontFamily: 'Arial, sans-serif' }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 'bold' }}>
              Store Cluster
            </h3>
            <p style={{ margin: '0', fontSize: '14px' }}>
              Stores in this area: <strong>{item.count?.toLocaleString()}</strong>
            </p>
            <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#666' }}>
              Zoom in to see individual stores
            </p>
          </div>
        );
      case 'marker':
        return (
          <div style={{ padding: '8px', fontFamily: 'Arial, sans-serif' }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 'bold' }}>
              {item.brand_initial} - {item.city}
            </h3>
            <p style={{ margin: '4px 0', fontSize: '14px' }}>
              <strong>Address:</strong> {item.city}, {item.state} {item.zipcode}
            </p>
            <p style={{ margin: '4px 0', fontSize: '14px' }}>
              <strong>Status:</strong> {item.status}
            </p>
            <p style={{ margin: '4px 0', fontSize: '14px' }}>
              <strong>Type:</strong> {item.storeType}
            </p>
            <p style={{ margin: '4px 0', fontSize: '14px' }}>
              <strong>Channel:</strong> {item.channel}
            </p>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
      {data.map((item) => (
        <Marker
          key={item.id || `${item.type}-${item.latitude}-${item.longitude}`}
          position={{ lat: item.latitude, lng: item.longitude }}
          icon={getMarkerIcon(item)}
          label={getMarkerLabel(item)}
          onClick={() => onMarkerClick?.(item)}
        />
      ))}

      {selectedMarker && (
        <InfoWindow
          position={{ lat: selectedMarker.latitude, lng: selectedMarker.longitude }}
          onCloseClick={onInfoWindowClose}
        >
          {getInfoWindowContent(selectedMarker)}
        </InfoWindow>
      )}
    </>
  );
};

export default MapMarkers;
