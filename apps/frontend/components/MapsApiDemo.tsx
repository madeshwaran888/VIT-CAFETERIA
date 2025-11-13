"use client";
import { useState } from 'react';
import { useMaps, useLocationAware } from '../hooks/useMapsApi';
import { Coordinates } from '../lib/mapsApi';

export default function MapsApiDemo() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCoordinates, setSelectedCoordinates] = useState<Coordinates | null>(null);
  
  const maps = useMaps();
  const locationAware = useLocationAware();

  const handleGeocode = async () => {
    if (!searchQuery.trim()) return;
    
    try {
      const results = await maps.geocode.geocode(searchQuery, { limit: 5 });
      console.log('Geocode results:', results);
    } catch (error) {
      console.error('Geocoding failed:', error);
    }
  };

  const handleReverseGeocode = async () => {
    if (!selectedCoordinates) return;
    
    try {
      const result = await maps.reverseGeocode.reverseGeocode(selectedCoordinates);
      console.log('Reverse geocode result:', result);
    } catch (error) {
      console.error('Reverse geocoding failed:', error);
    }
  };

  const handlePlacesSearch = async () => {
    if (!searchQuery.trim()) return;
    
    try {
      const results = await maps.placesSearch.searchPlaces(searchQuery, {
        center: locationAware.userLocation || undefined,
        radius: 1000,
        limit: 10
      });
      console.log('Places search results:', results);
    } catch (error) {
      console.error('Places search failed:', error);
    }
  };

  const handleGetDirections = async () => {
    if (!locationAware.userLocation || !selectedCoordinates) return;
    
    try {
      const directions = await locationAware.getDirectionsTo(selectedCoordinates, 'foot');
      console.log('Directions:', directions);
    } catch (error) {
      console.error('Failed to get directions:', error);
    }
  };

  const handleValidateLocation = async () => {
    if (!selectedCoordinates) return;
    
    try {
      const validation = await maps.locationValidation.validateLocation(selectedCoordinates);
      console.log('Location validation:', validation);
    } catch (error) {
      console.error('Location validation failed:', error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">OpenStreetMap API Demo</h1>
        
        {/* Current Location Section */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Current Location</h2>
          <div className="bg-gray-50 rounded-lg p-4">
            {locationAware.isGettingLocation && (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                <span className="text-sm text-gray-600">Getting your location...</span>
              </div>
            )}
            
            {locationAware.locationError && (
              <div className="text-red-600 text-sm mb-2">
                Error: {locationAware.locationError}
              </div>
            )}
            
            {locationAware.userLocation && (
              <div className="text-sm text-gray-700">
                <p><strong>Latitude:</strong> {locationAware.userLocation.lat.toFixed(6)}</p>
                <p><strong>Longitude:</strong> {locationAware.userLocation.lng.toFixed(6)}</p>
              </div>
            )}
            
            <button
              onClick={locationAware.getCurrentLocation}
              disabled={locationAware.isGettingLocation}
              className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {locationAware.isGettingLocation ? 'Getting Location...' : 'Get Current Location'}
            </button>
          </div>
        </div>

        {/* Search Section */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Search & Geocoding</h2>
          <div className="flex space-x-2 mb-4">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter address or place name..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div className="flex flex-wrap gap-2">
            <button
              onClick={handleGeocode}
              disabled={maps.geocode.loading || !searchQuery.trim()}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {maps.geocode.loading ? 'Geocoding...' : 'Geocode Address'}
            </button>
            
            <button
              onClick={handlePlacesSearch}
              disabled={maps.placesSearch.loading || !searchQuery.trim()}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
            >
              {maps.placesSearch.loading ? 'Searching...' : 'Search Places'}
            </button>
          </div>

          {/* Geocode Results */}
          {maps.geocode.data && (
            <div className="mt-4 bg-green-50 rounded-lg p-4">
              <h3 className="font-medium text-green-800 mb-2">Geocode Results:</h3>
              <div className="space-y-2">
                {maps.geocode.data.map((result, index) => (
                  <div key={index} className="text-sm">
                    <button
                      onClick={() => setSelectedCoordinates({ lat: result.lat, lng: result.lng })}
                      className="text-left w-full p-2 bg-white rounded border hover:bg-gray-50"
                    >
                      <div className="font-medium">{result.display_name}</div>
                      <div className="text-gray-600">
                        {result.lat.toFixed(6)}, {result.lng.toFixed(6)}
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Places Search Results */}
          {maps.placesSearch.data && (
            <div className="mt-4 bg-purple-50 rounded-lg p-4">
              <h3 className="font-medium text-purple-800 mb-2">Places Search Results:</h3>
              <div className="space-y-2">
                {maps.placesSearch.data.map((result, index) => (
                  <div key={index} className="text-sm">
                    <button
                      onClick={() => setSelectedCoordinates({ lat: result.lat, lng: result.lng })}
                      className="text-left w-full p-2 bg-white rounded border hover:bg-gray-50"
                    >
                      <div className="font-medium">{result.name}</div>
                      <div className="text-gray-600">{result.display_name}</div>
                      <div className="text-gray-500">
                        {result.lat.toFixed(6)}, {result.lng.toFixed(6)}
                        {result.distance && (
                          <span className="ml-2">
                            ({maps.utils.formatDistance(result.distance / 1000)} away)
                          </span>
                        )}
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Selected Coordinates Section */}
        {selectedCoordinates && (
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Selected Location</h2>
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-sm text-blue-800 mb-4">
                <strong>Coordinates:</strong> {selectedCoordinates.lat.toFixed(6)}, {selectedCoordinates.lng.toFixed(6)}
              </p>
              
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleReverseGeocode}
                  disabled={maps.reverseGeocode.loading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {maps.reverseGeocode.loading ? 'Getting Address...' : 'Get Address'}
                </button>
                
                <button
                  onClick={handleValidateLocation}
                  disabled={maps.locationValidation.loading}
                  className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50"
                >
                  {maps.locationValidation.loading ? 'Validating...' : 'Validate Location'}
                </button>
                
                {locationAware.userLocation && (
                  <button
                    onClick={handleGetDirections}
                    disabled={maps.directions.loading}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                  >
                    {maps.directions.loading ? 'Getting Directions...' : 'Get Directions'}
                  </button>
                )}
              </div>

              {/* Distance to selected location */}
              {locationAware.userLocation && (
                <div className="mt-2 text-sm text-blue-700">
                  Distance: {maps.utils.formatDistance(
                    locationAware.getDistanceTo(selectedCoordinates) || 0
                  )}
                </div>
              )}
            </div>

            {/* Reverse Geocode Result */}
            {maps.reverseGeocode.data && (
              <div className="mt-4 bg-blue-50 rounded-lg p-4">
                <h3 className="font-medium text-blue-800 mb-2">Address:</h3>
                <p className="text-sm text-blue-700">{maps.reverseGeocode.data.display_name}</p>
              </div>
            )}

            {/* Location Validation Result */}
            {maps.locationValidation.data && (
              <div className={`mt-4 rounded-lg p-4 ${
                maps.locationValidation.data.valid ? 'bg-green-50' : 'bg-red-50'
              }`}>
                <h3 className={`font-medium mb-2 ${
                  maps.locationValidation.data.valid ? 'text-green-800' : 'text-red-800'
                }`}>
                  Location Validation:
                </h3>
                <div className={`text-sm ${
                  maps.locationValidation.data.valid ? 'text-green-700' : 'text-red-700'
                }`}>
                  <p><strong>Valid:</strong> {maps.locationValidation.data.valid ? 'Yes' : 'No'}</p>
                  <p><strong>Within Campus:</strong> {maps.locationValidation.data.is_within_campus ? 'Yes' : 'No'}</p>
                  <p><strong>Distance to Center:</strong> {Math.round(maps.locationValidation.data.distance_to_center)}m</p>
                  <p><strong>Distance to Boundary:</strong> {Math.round(maps.locationValidation.data.distance_to_boundary)}m</p>
                </div>
              </div>
            )}

            {/* Directions Result */}
            {maps.directions.data && (
              <div className="mt-4 bg-red-50 rounded-lg p-4">
                <h3 className="font-medium text-red-800 mb-2">Directions:</h3>
                <div className="text-sm text-red-700">
                  <p><strong>Distance:</strong> {maps.utils.formatDistance(maps.directions.data.distance / 1000)}</p>
                  <p><strong>Duration:</strong> {maps.utils.formatDuration(maps.directions.data.duration)}</p>
                  <p><strong>Profile:</strong> {maps.directions.data.profile}</p>
                  {maps.directions.data.fallback && (
                    <p className="text-orange-600"><strong>Note:</strong> Using straight-line distance (routing service unavailable)</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Error Display */}
        {(maps.geocode.error || maps.reverseGeocode.error || maps.placesSearch.error || 
          maps.locationValidation.error || maps.directions.error) && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <h3 className="font-medium text-red-800 mb-2">Errors:</h3>
            <div className="text-sm text-red-700 space-y-1">
              {maps.geocode.error && <p>Geocode: {maps.geocode.error}</p>}
              {maps.reverseGeocode.error && <p>Reverse Geocode: {maps.reverseGeocode.error}</p>}
              {maps.placesSearch.error && <p>Places Search: {maps.placesSearch.error}</p>}
              {maps.locationValidation.error && <p>Location Validation: {maps.locationValidation.error}</p>}
              {maps.directions.error && <p>Directions: {maps.directions.error}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}