"use client";
import { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import { defaultMapConfig, isWithinVITCampus, reverseGeocode, getMarkerIcons } from '../lib/maps';

// Dynamically import Leaflet components to avoid SSR issues
const MapContainer = dynamic(() => import('react-leaflet').then(mod => mod.MapContainer), { ssr: false });
const TileLayer = dynamic(() => import('react-leaflet').then(mod => mod.TileLayer), { ssr: false });
const Marker = dynamic(() => import('react-leaflet').then(mod => mod.Marker), { ssr: false });
const Popup = dynamic(() => import('react-leaflet').then(mod => mod.Popup), { ssr: false });

interface LocationPickerProps {
  onLocationSelect: (location: { lat: number; lng: number; address: string }) => void;
  initialLocation?: { lat: number; lng: number };
  className?: string;
}

// Map click handler component that uses useMapEvents
const MapClickHandler = dynamic(() => 
  import('react-leaflet').then(mod => {
    const { useMapEvents } = mod;
    return {
      default: function MapClickHandlerComponent({ onLocationSelect }: { onLocationSelect: (lat: number, lng: number) => void }) {
        useMapEvents({
          click: (e: any) => {
            const { lat, lng } = e.latlng;
            
            // Check if location is within VIT campus
            if (!isWithinVITCampus(lat, lng)) {
              alert('Please select a location within VIT campus');
              return;
            }
            
            onLocationSelect(lat, lng);
          }
        });
        
        return null;
      }
    };
  }), 
  { ssr: false }
);

export default function OpenStreetMapPicker({ 
  onLocationSelect, 
  initialLocation,
  className = ''
}: LocationPickerProps) {
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [isClient, setIsClient] = useState(false);
  const [markerIcons, setMarkerIcons] = useState<any>(null);
  const mapInitialized = useRef(false);

  useEffect(() => {
    setIsClient(true);
    
    // Load marker icons asynchronously
    getMarkerIcons().then(icons => {
      setMarkerIcons(icons);
    }).catch(error => {
      console.error('Error loading marker icons:', error);
    });
  }, []);

  useEffect(() => {
    // Set initial location only once
    if (initialLocation && !mapInitialized.current) {
      handleLocationSelect(initialLocation.lat, initialLocation.lng);
      mapInitialized.current = true;
    }
  }, [initialLocation]);

  const handleLocationSelect = async (lat: number, lng: number) => {
    try {
      const address = await reverseGeocode(lat, lng);
      const location = { lat, lng, address };
      setSelectedLocation(location);
      onLocationSelect(location);
    } catch (error) {
      console.error('Error getting address:', error);
      const location = { lat, lng, address: `${lat.toFixed(6)}, ${lng.toFixed(6)}` };
      setSelectedLocation(location);
      onLocationSelect(location);
    }
  };

  if (!isClient) {
    return (
      <div className={`h-64 flex items-center justify-center bg-gray-100 rounded-lg ${className}`}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-gray-600">Loading location picker...</p>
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
            <div>
              <p className="text-sm font-medium text-blue-900">Selected Location:</p>
              <p className="text-sm text-blue-700">{selectedLocation.address}</p>
              <p className="text-xs text-blue-600">
                {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
              </p>
            </div>
          </div>
        )}
      </div>
      
      <div className="h-64 rounded-lg overflow-hidden border">
        <MapContainer
          center={defaultMapConfig.center}
          zoom={defaultMapConfig.zoom}
          style={{ height: '100%', width: '100%' }}
          zoomControl={true}
          scrollWheelZoom={true}
          whenReady={() => {
            console.log('Map is ready');
          }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />
          
          <MapClickHandler onLocationSelect={handleLocationSelect} />
          
          {selectedLocation && markerIcons && (
            <Marker
              position={[selectedLocation.lat, selectedLocation.lng]}
              icon={markerIcons.newRestaurant}
            >
              <Popup>
                <div style={{ textAlign: 'center', minWidth: '150px' }}>
                  <h4 style={{ margin: '0 0 8px 0', color: '#1f2937', fontWeight: '600' }}>
                    Restaurant Location
                  </h4>
                  <p style={{ margin: 0, fontSize: '12px', color: '#6b7280' }}>
                    Click elsewhere to change location
                  </p>
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>
      </div>
      
      <div className="mt-2 text-xs text-gray-500">
        Tip: Click anywhere on the map to select your restaurant's location
      </div>
    </div>
  );
}
