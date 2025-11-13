"use client";
import { useState, useEffect } from 'react';
import { VIT_LOCATIONS, isWithinVITCampus } from '../lib/maps';

interface LocationPickerProps {
  onLocationSelect: (location: { lat: number; lng: number; address: string }) => void;
  initialLocation?: { lat: number; lng: number };
  className?: string;
}

export default function SimpleLocationPicker({ 
  onLocationSelect, 
  initialLocation,
  className = ''
}: LocationPickerProps) {
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number; address: string } | null>(null);
  const [manualLat, setManualLat] = useState('');
  const [manualLng, setManualLng] = useState('');

  useEffect(() => {
    if (initialLocation) {
      setSelectedLocation({
        lat: initialLocation.lat,
        lng: initialLocation.lng,
        address: `${initialLocation.lat.toFixed(6)}, ${initialLocation.lng.toFixed(6)}`
      });
      setManualLat(initialLocation.lat.toString());
      setManualLng(initialLocation.lng.toString());
    }
  }, [initialLocation]);

  const handlePresetLocation = (location: { lat: number; lng: number; name: string }) => {
    const locationData = {
      lat: location.lat,
      lng: location.lng,
      address: location.name
    };
    setSelectedLocation(locationData);
    setManualLat(location.lat.toString());
    setManualLng(location.lng.toString());
    onLocationSelect(locationData);
  };

  const handleManualCoordinates = () => {
    const lat = parseFloat(manualLat);
    const lng = parseFloat(manualLng);

    if (isNaN(lat) || isNaN(lng)) {
      alert('Please enter valid coordinates');
      return;
    }

    if (!isWithinVITCampus(lat, lng)) {
      alert('Please select a location within VIT campus bounds');
      return;
    }

    const locationData = {
      lat,
      lng,
      address: `${lat.toFixed(6)}, ${lng.toFixed(6)}`
    };
    setSelectedLocation(locationData);
    onLocationSelect(locationData);
  };

  return (
    <div className={className}>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Restaurant Location
        </label>
        <p className="text-sm text-gray-500 mb-3">
          Select your restaurant's location within VIT campus
        </p>
      </div>

      {/* Preset Locations */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Quick Select - Popular Locations:</h4>
        <div className="grid grid-cols-2 gap-3">
          {Object.entries(VIT_LOCATIONS).map(([key, location]) => (
            <button
              key={key}
              onClick={() => handlePresetLocation(location)}
              style={{
                padding: '1rem',
                background: selectedLocation?.lat === location.lat && selectedLocation?.lng === location.lng ? '#eff6ff' : '#f9fafb',
                border: selectedLocation?.lat === location.lat && selectedLocation?.lng === location.lng ? '2px solid #3b82f6' : '2px solid #e5e7eb',
                borderRadius: '8px',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: selectedLocation?.lat === location.lat && selectedLocation?.lng === location.lng ? '0 0 0 3px rgba(59, 130, 246, 0.1)' : 'none'
              }}
              onMouseEnter={(e) => {
                if (!(selectedLocation?.lat === location.lat && selectedLocation?.lng === location.lng)) {
                  e.currentTarget.style.background = '#f3f4f6';
                  e.currentTarget.style.borderColor = '#d1d5db';
                }
              }}
              onMouseLeave={(e) => {
                if (!(selectedLocation?.lat === location.lat && selectedLocation?.lng === location.lng)) {
                  e.currentTarget.style.background = '#f9fafb';
                  e.currentTarget.style.borderColor = '#e5e7eb';
                }
              }}
            >
              <div style={{ 
                fontWeight: '600', 
                color: selectedLocation?.lat === location.lat && selectedLocation?.lng === location.lng ? '#1e40af' : '#111827',
                marginBottom: '0.25rem'
              }}>
                {location.name}
              </div>
              <div style={{ 
                fontSize: '0.75rem', 
                color: selectedLocation?.lat === location.lat && selectedLocation?.lng === location.lng ? '#3b82f6' : '#6b7280'
              }}>
                {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Manual Coordinate Input */}
      <div className="mb-4">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Or Enter Coordinates Manually:</h4>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="block text-xs text-gray-500 mb-1">Latitude</label>
            <input
              type="number"
              step="0.000001"
              placeholder="12.9716"
              value={manualLat}
              onChange={(e) => setManualLat(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs text-gray-500 mb-1">Longitude</label>
            <input
              type="number"
              step="0.000001"
              placeholder="79.1588"
              value={manualLng}
              onChange={(e) => setManualLng(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={handleManualCoordinates}
              className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors"
            >
              Set Location
            </button>
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-1">
          VIT Campus bounds: Lat 12.9650-12.9800, Lng 79.1520-79.1650
        </p>
      </div>

      {/* Selected Location Display */}
      {selectedLocation && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-sm font-medium text-green-900">Selected Location:</p>
              <p className="text-sm text-green-700">{selectedLocation.address}</p>
              <p className="text-xs text-green-600">
                Coordinates: {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
              </p>
            </div>
            <button
              onClick={() => {
                setSelectedLocation(null);
                setManualLat('');
                setManualLng('');
                onLocationSelect({ lat: 0, lng: 0, address: '' });
              }}
              className="text-red-600 hover:text-red-800 text-sm font-medium px-3 py-1 rounded hover:bg-red-50 transition-colors"
              title="Clear location"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Campus Map Reference */}
      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
        <p className="text-xs text-gray-600 mb-2 font-medium">
          VIT Campus Reference Points:
        </p>
        <div className="text-xs text-gray-500 space-y-1">
          <div>• Main Gate: 12.9716, 79.1588</div>
          <div>• Library: 12.9735, 79.1595</div>
          <div>• Tech Tower: 12.9720, 79.1600</div>
          <div>• Food Court: 12.9725, 79.1590</div>
        </div>
      </div>
    </div>
  );
}