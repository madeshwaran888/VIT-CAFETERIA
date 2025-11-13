"use client";
import { useEffect, useState, useCallback } from 'react';
import { defaultMapConfig, isWithinVITCampus } from '../lib/maps';

interface LocationPickerProps {
  onLocationSelect: (location: { lat: number; lng: number; address: string } | null) => void;
  initialLocation?: { lat: number; lng: number };
  className?: string;
}

export default function MapLocationPicker({ 
  onLocationSelect, 
  initialLocation,
  className = ''
}: LocationPickerProps) {
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [isClient, setIsClient] = useState(false);
  const [mapInstance, setMapInstance] = useState<any>(null);
  const [markerInstance, setMarkerInstance] = useState<any>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const initializeMap = useCallback(async () => {
    if (typeof window === 'undefined' || mapInstance) return;

    try {
      // Dynamically import Leaflet
      const L = (await import('leaflet')).default;

      // Fix for default marker icons
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
      });

      // Create map
      const map = L.map('map-container', {
        center: [defaultMapConfig.center[0], defaultMapConfig.center[1]],
        zoom: defaultMapConfig.zoom,
        zoomControl: true,
        scrollWheelZoom: true,
        preferCanvas: false
      });

      // Add tile layer
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19,
        tileSize: 256,
        detectRetina: true
      }).addTo(map);

      // Wait for tiles to load, then invalidate size multiple times
      map.whenReady(() => {
        setTimeout(() => {
          map.invalidateSize();
        }, 100);
        
        setTimeout(() => {
          map.invalidateSize();
        }, 300);
        
        setTimeout(() => {
          map.invalidateSize();
        }, 600);
        
        setTimeout(() => {
          map.invalidateSize();
        }, 1000);
      });

      // Handle map clicks
      map.on('click', (e: any) => {
        const { lat, lng } = e.latlng;
        
        if (!isWithinVITCampus(lat, lng)) {
          alert('Please select a location within VIT campus');
          return;
        }

        handleLocationSelect(lat, lng, L, map);
      });

      setMapInstance(map);

      // Set initial location if provided
      if (initialLocation) {
        handleLocationSelect(initialLocation.lat, initialLocation.lng, L, map);
      }
    } catch (error) {
      console.error('Error initializing map:', error);
    }
  }, [initialLocation]);

  const handleLocationSelect = (lat: number, lng: number, L: any, map: any) => {
    // Remove existing marker
    if (markerInstance) {
      map.removeLayer(markerInstance);
    }

    // Add new marker
    const marker = L.marker([lat, lng]).addTo(map);
    marker.bindPopup('<b>Restaurant Location</b><br>Click elsewhere to change').openPopup();
    setMarkerInstance(marker);

    const location = {
      lat,
      lng,
      address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`
    };
    
    setSelectedLocation(location);
    onLocationSelect(location);
  };

  const handleClearLocation = () => {
    // Remove marker from map
    if (markerInstance && mapInstance) {
      mapInstance.removeLayer(markerInstance);
      setMarkerInstance(null);
    }
    
    // Clear selected location
    setSelectedLocation(null);
    onLocationSelect(null);
  };

  useEffect(() => {
    if (isClient) {
      // Wait longer to ensure container is fully rendered
      const timer = setTimeout(() => {
        const container = document.getElementById('map-container');
        if (container && container.offsetWidth > 0 && container.offsetHeight > 0) {
          initializeMap();
        } else {
          // Retry if container not ready
          setTimeout(() => initializeMap(), 500);
        }
      }, 300);

      return () => {
        clearTimeout(timer);
        // Cleanup map on unmount
        if (mapInstance) {
          mapInstance.remove();
        }
      };
    }
  }, [isClient, initializeMap]);

  // Handle window resize
  useEffect(() => {
    if (!mapInstance) return;

    const handleResize = () => {
      setTimeout(() => {
        mapInstance.invalidateSize();
      }, 100);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [mapInstance]);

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
          Click on the map to select your restaurant's location within VIT campus
        </p>
        
        {selectedLocation && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-3">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-blue-900">Selected Location:</p>
                <p className="text-sm text-blue-700">Coordinates: {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}</p>
              </div>
              <button
                onClick={handleClearLocation}
                className="text-red-600 hover:text-red-800 text-sm font-medium px-3 py-1 rounded hover:bg-red-50 transition-colors"
                title="Clear location"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </div>
      
      <div 
        id="map-container" 
        style={{ 
          height: '400px', 
          width: '100%',
          minHeight: '400px',
          borderRadius: '8px',
          overflow: 'hidden',
          border: '1px solid #d1d5db',
          position: 'relative',
          zIndex: 0,
          display: 'block'
        }}
      />
      
      <div className="mt-2 text-xs text-gray-500">
        Tip: Click anywhere on the map to select your restaurant's location
      </div>
    </div>
  );
}
