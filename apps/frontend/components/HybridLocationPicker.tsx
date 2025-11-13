"use client";
import { useEffect, useState, useCallback } from 'react';
import { defaultMapConfig, VIT_LOCATIONS } from '../lib/maps';

interface LocationPickerProps {
  onLocationSelect: (location: { lat: number; lng: number; address: string }) => void;
  initialLocation?: { lat: number; lng: number };
  className?: string;
}

export default function HybridLocationPicker({ 
  onLocationSelect, 
  initialLocation,
  className = ''
}: LocationPickerProps) {
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [isClient, setIsClient] = useState(false);
  const [mapInstance, setMapInstance] = useState<any>(null);
  const [markerInstance, setMarkerInstance] = useState<any>(null);
  const [leafletLib, setLeafletLib] = useState<any>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const initializeMap = useCallback(async () => {
    if (typeof window === 'undefined' || mapInstance) return;

    const container = document.getElementById('hybrid-map-container');
    if (!container) return;

    // Check if container already has a map
    if ('_leaflet_id' in container) {
      console.log('Map already initialized, skipping');
      return;
    }

    try {
      const L = (await import('leaflet')).default;
      setLeafletLib(L);

      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      });

      const map = L.map('hybrid-map-container', {
        center: [defaultMapConfig.center[0], defaultMapConfig.center[1]],
        zoom: defaultMapConfig.zoom,
        zoomControl: true,
        scrollWheelZoom: true,
        preferCanvas: false
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
        tileSize: 256
      }).addTo(map);

      map.whenReady(() => {
        setTimeout(() => map.invalidateSize(), 100);
        setTimeout(() => map.invalidateSize(), 300);
        setTimeout(() => map.invalidateSize(), 600);
      });

      setMapInstance(map);

      if (initialLocation) {
        placeMarker(initialLocation.lat, initialLocation.lng, L, map);
      }
    } catch (error) {
      console.error('Error initializing map:', error);
    }
  }, [initialLocation, mapInstance]);

  const placeMarker = (lat: number, lng: number, L: any, map: any) => {
    if (markerInstance) {
      map.removeLayer(markerInstance);
    }

    // Create a custom red icon for better visibility
    const customIcon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    });

    const marker = L.marker([lat, lng], { icon: customIcon }).addTo(map);
    marker.bindPopup('<div style="text-align: center; padding: 5px;"><b style="color: #dc2626; font-size: 14px;">🍽️ Restaurant Location</b><br/><span style="font-size: 12px; color: #6b7280;">Selected</span></div>').openPopup();
    setMarkerInstance(marker);
    
    // Animate to the location with a smooth pan
    map.flyTo([lat, lng], 16, {
      duration: 1.5,
      easeLinearity: 0.25
    });
  };

  const handleLocationButtonClick = (location: { lat: number; lng: number; name: string }) => {
    const locationData = {
      lat: location.lat,
      lng: location.lng,
      address: location.name
    };
    
    setSelectedLocation(locationData);
    onLocationSelect(locationData);

    if (leafletLib && mapInstance) {
      placeMarker(location.lat, location.lng, leafletLib, mapInstance);
    }
  };

  const handleClearLocation = () => {
    setSelectedLocation(null);
    onLocationSelect({ lat: 0, lng: 0, address: '' });
    
    if (markerInstance && mapInstance) {
      mapInstance.removeLayer(markerInstance);
      setMarkerInstance(null);
    }
  };

  useEffect(() => {
    if (isClient && !mapInstance) {
      const timer = setTimeout(() => {
        const container = document.getElementById('hybrid-map-container');
        if (container && container.offsetWidth > 0 && !('_leaflet_id' in container)) {
          initializeMap();
        }
      }, 300);

      return () => {
        clearTimeout(timer);
      };
    }

    return () => {
      if (mapInstance) {
        try {
          mapInstance.remove();
          setMapInstance(null);
        } catch (e) {
          console.log('Map cleanup:', e);
        }
      }
    };
  }, [isClient, initializeMap, mapInstance]);

  if (!isClient) {
    return (
      <div className={`h-64 flex items-center justify-center bg-gray-100 rounded-lg ${className}`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-gray-600">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Restaurant Location
        </label>
        <p className="text-sm text-gray-500 mb-3">
          Click a location button below to place a marker on the map
        </p>
      </div>

      {/* Location Selection Buttons */}
      <div className="mb-4">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Select Location:</h4>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(VIT_LOCATIONS).map(([key, location]) => {
            const isSelected = selectedLocation?.lat === location.lat && selectedLocation?.lng === location.lng;
            
            return (
              <button
                key={key}
                onClick={() => handleLocationButtonClick(location)}
                style={{
                  padding: '1rem',
                  background: isSelected ? '#eff6ff' : '#ffffff',
                  border: isSelected ? '2px solid #3b82f6' : '2px solid #e5e7eb',
                  borderRadius: '8px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  boxShadow: isSelected ? '0 0 0 3px rgba(59, 130, 246, 0.1)' : 'none'
                }}
                onMouseEnter={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.background = '#f9fafb';
                    e.currentTarget.style.borderColor = '#d1d5db';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isSelected) {
                    e.currentTarget.style.background = '#ffffff';
                    e.currentTarget.style.borderColor = '#e5e7eb';
                  }
                }}
              >
                <div style={{ 
                  fontWeight: '600', 
                  color: isSelected ? '#1e40af' : '#111827',
                  marginBottom: '0.25rem'
                }}>
                  {location.name}
                </div>
                <div style={{ 
                  fontSize: '0.75rem', 
                  color: isSelected ? '#3b82f6' : '#6b7280'
                }}>
                  {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Location Display */}
      {selectedLocation && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-blue-900">Selected Location:</p>
              <p className="text-sm text-blue-700">{selectedLocation.address}</p>
              <p className="text-xs text-blue-600">
                {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
              </p>
            </div>
            <button
              onClick={handleClearLocation}
              className="text-red-600 hover:text-red-800 text-sm font-medium px-3 py-1 rounded hover:bg-red-50 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* OpenStreetMap Display */}
      <div style={{ position: 'relative' }}>
        <div 
          id="hybrid-map-container" 
          style={{ 
            height: '400px', 
            width: '100%',
            minHeight: '400px',
            borderRadius: '8px',
            overflow: 'hidden',
            border: '2px solid #e5e7eb',
            position: 'relative',
            zIndex: 0,
            display: 'block'
          }}
        />
        
        {/* Marker indicator overlay */}
        {selectedLocation && (
          <div 
            className="marker-placed-badge"
            style={{
              position: 'absolute',
              top: '10px',
              right: '10px',
              background: 'rgba(220, 38, 38, 0.95)',
              color: 'white',
              padding: '0.5rem 1rem',
              borderRadius: '6px',
              fontSize: '0.875rem',
              fontWeight: '600',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              zIndex: 1000,
              backdropFilter: 'blur(10px)'
            }}
          >
            📍 Marker Placed
          </div>
        )}
      </div>
      
      <div className="mt-2 text-xs text-gray-500">
        The marker shows your selected location on the map
      </div>
    </div>
  );
}
