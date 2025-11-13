"use client";
import { useState, useEffect } from 'react';
import { VIT_LOCATIONS } from '../lib/maps';

interface LocationPickerProps {
  onLocationSelect: (location: { lat: number; lng: number; address: string }) => void;
  initialLocation?: { lat: number; lng: number };
  className?: string;
}

export default function VisualLocationPicker({ 
  onLocationSelect, 
  initialLocation,
  className = ''
}: LocationPickerProps) {
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);

  useEffect(() => {
    if (initialLocation) {
      const matchingLocation = Object.values(VIT_LOCATIONS).find(
        loc => loc.lat === initialLocation.lat && loc.lng === initialLocation.lng
      );
      if (matchingLocation) {
        setSelectedLocation({
          lat: matchingLocation.lat,
          lng: matchingLocation.lng,
          address: matchingLocation.name
        });
      }
    }
  }, [initialLocation]);

  const handleLocationSelect = (location: { lat: number; lng: number; name: string }) => {
    const locationData = {
      lat: location.lat,
      lng: location.lng,
      address: location.name
    };
    setSelectedLocation(locationData);
    onLocationSelect(locationData);
  };

  const handleClearLocation = () => {
    setSelectedLocation(null);
    onLocationSelect({ lat: 0, lng: 0, address: '' });
  };

  return (
    <div className={className}>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Restaurant Location
        </label>
        <p className="text-sm text-gray-500 mb-3">
          Select your restaurant's location from VIT campus areas
        </p>
        
        {selectedLocation && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-3">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-green-900">Selected Location:</p>
                <p className="text-sm text-green-700">{selectedLocation.address}</p>
                <p className="text-xs text-green-600">
                  Coordinates: {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
                </p>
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

      {/* Visual Map with Location Buttons */}
      <div style={{ 
        position: 'relative',
        width: '100%',
        height: '500px',
        borderRadius: '12px',
        overflow: 'hidden',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        border: '2px solid #e5e7eb'
      }}>
        {/* OpenStreetMap Static Image */}
        <img 
          src="https://staticmap.openstreetmap.de/staticmap.php?center=12.9716,79.1588&zoom=16&size=800x500&maptype=mapnik"
          alt="VIT Campus Map"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover'
          }}
        />

        {/* Semi-transparent overlay for better button visibility */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.1)',
          pointerEvents: 'none'
        }} />

        {/* Location Buttons Positioned on Map */}
        {Object.entries(VIT_LOCATIONS).map(([key, location], index) => {
          const positions = [
            { top: '15%', left: '50%' },  // Main Gate - center top
            { top: '40%', left: '25%' },  // Library - left middle
            { top: '40%', left: '75%' },  // Tech Tower - right middle
            { top: '70%', left: '50%' }   // Food Court - center bottom
          ];
          
          const position = positions[index] || { top: '50%', left: '50%' };
          const isSelected = selectedLocation?.lat === location.lat && selectedLocation?.lng === location.lng;

          return (
            <button
              key={key}
              onClick={() => handleLocationSelect(location)}
              style={{
                position: 'absolute',
                top: position.top,
                left: position.left,
                transform: 'translate(-50%, -50%)',
                padding: '0.75rem 1.25rem',
                background: isSelected ? '#10b981' : 'rgba(255, 255, 255, 0.95)',
                color: isSelected ? 'white' : '#1f2937',
                border: isSelected ? '3px solid #059669' : '2px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '12px',
                cursor: 'pointer',
                fontWeight: '600',
                fontSize: '0.875rem',
                boxShadow: isSelected 
                  ? '0 10px 15px -3px rgba(16, 185, 129, 0.4), 0 4px 6px -2px rgba(16, 185, 129, 0.3)'
                  : '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
                transition: 'all 0.3s ease',
                backdropFilter: 'blur(10px)',
                zIndex: isSelected ? 10 : 5,
                minWidth: '120px',
                textAlign: 'center'
              }}
              onMouseEnter={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.transform = 'translate(-50%, -50%) scale(1.05)';
                  e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.2), 0 4px 6px -2px rgba(0, 0, 0, 0.1)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.transform = 'translate(-50%, -50%) scale(1)';
                  e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)';
                }
              }}
            >
              <div style={{ marginBottom: '0.25rem' }}>{location.name}</div>
              {isSelected && (
                <div style={{ fontSize: '0.65rem', opacity: 0.9 }}>
                  ✓ Selected
                </div>
              )}
            </button>
          );
        })}

        {/* Legend */}
        <div style={{
          position: 'absolute',
          bottom: '1rem',
          left: '1rem',
          background: 'rgba(255, 255, 255, 0.95)',
          padding: '0.75rem',
          borderRadius: '8px',
          fontSize: '0.75rem',
          color: '#6b7280',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)'
        }}>
          <div style={{ fontWeight: '600', marginBottom: '0.25rem', color: '#374151' }}>VIT Campus</div>
          <div>Click a location to select</div>
        </div>
      </div>

      {/* Location Details */}
      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
        <p className="text-xs text-gray-600 mb-2 font-medium">
          Available Locations:
        </p>
        <div className="text-xs text-gray-500 space-y-1">
          {Object.values(VIT_LOCATIONS).map((loc, idx) => (
            <div key={idx}>• {loc.name}: {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}</div>
          ))}
        </div>
      </div>
    </div>
  );
}
