"use client";
import { useState, useCallback, useEffect } from 'react';
import { 
  mapsApi, 
  Coordinates, 
  GeocodeResult, 
  DirectionsResult, 
  PlaceResult, 
  LocationValidationResult 
} from '../lib/mapsApi';

// Generic API state interface
interface ApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

// Hook for geocoding (address to coordinates)
export function useGeocode() {
  const [state, setState] = useState<ApiState<GeocodeResult[]>>({
    data: null,
    loading: false,
    error: null
  });

  const geocode = useCallback(async (
    address: string,
    options?: { limit?: number; countrycodes?: string }
  ) => {
    setState({ data: null, loading: true, error: null });
    
    try {
      const results = await mapsApi.geocode(address, options);
      setState({ data: results, loading: false, error: null });
      return results;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Geocoding failed';
      setState({ data: null, loading: false, error: errorMessage });
      throw error;
    }
  }, []);

  return {
    ...state,
    geocode
  };
}

// Hook for reverse geocoding (coordinates to address)
export function useReverseGeocode() {
  const [state, setState] = useState<ApiState<GeocodeResult>>({
    data: null,
    loading: false,
    error: null
  });

  const reverseGeocode = useCallback(async (
    coordinates: Coordinates,
    options?: { zoom?: number }
  ) => {
    setState({ data: null, loading: true, error: null });
    
    try {
      const result = await mapsApi.reverseGeocode(coordinates, options);
      setState({ data: result, loading: false, error: null });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Reverse geocoding failed';
      setState({ data: null, loading: false, error: errorMessage });
      throw error;
    }
  }, []);

  return {
    ...state,
    reverseGeocode
  };
}

// Hook for getting directions
export function useDirections() {
  const [state, setState] = useState<ApiState<DirectionsResult>>({
    data: null,
    loading: false,
    error: null
  });

  const getDirections = useCallback(async (
    start: Coordinates,
    end: Coordinates,
    options?: { profile?: 'foot' | 'driving' | 'cycling' }
  ) => {
    setState({ data: null, loading: true, error: null });
    
    try {
      const result = await mapsApi.getDirections(start, end, options);
      setState({ data: result, loading: false, error: null });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get directions';
      setState({ data: null, loading: false, error: errorMessage });
      throw error;
    }
  }, []);

  return {
    ...state,
    getDirections
  };
}

// Hook for searching places
export function usePlacesSearch() {
  const [state, setState] = useState<ApiState<PlaceResult[]>>({
    data: null,
    loading: false,
    error: null
  });

  const searchPlaces = useCallback(async (
    query: string,
    options?: {
      center?: Coordinates;
      radius?: number;
      limit?: number;
      category?: string;
    }
  ) => {
    setState({ data: null, loading: true, error: null });
    
    try {
      const results = await mapsApi.searchPlaces(query, options);
      setState({ data: results, loading: false, error: null });
      return results;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Places search failed';
      setState({ data: null, loading: false, error: errorMessage });
      throw error;
    }
  }, []);

  return {
    ...state,
    searchPlaces
  };
}

// Hook for location validation
export function useLocationValidation() {
  const [state, setState] = useState<ApiState<LocationValidationResult>>({
    data: null,
    loading: false,
    error: null
  });

  const validateLocation = useCallback(async (
    coordinates: Coordinates,
    options?: { strict?: boolean }
  ) => {
    setState({ data: null, loading: true, error: null });
    
    try {
      const result = await mapsApi.validateLocation(coordinates, options);
      setState({ data: result, loading: false, error: null });
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Location validation failed';
      setState({ data: null, loading: false, error: errorMessage });
      throw error;
    }
  }, []);

  return {
    ...state,
    validateLocation
  };
}

// Hook for getting current user location
export function useCurrentLocation() {
  const [state, setState] = useState<ApiState<Coordinates>>({
    data: null,
    loading: false,
    error: null
  });

  const getCurrentLocation = useCallback(async (
    options?: {
      enableHighAccuracy?: boolean;
      timeout?: number;
      maximumAge?: number;
    }
  ) => {
    setState({ data: null, loading: true, error: null });
    
    try {
      const coordinates = await mapsApi.getCurrentLocation(options);
      setState({ data: coordinates, loading: false, error: null });
      return coordinates;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get current location';
      setState({ data: null, loading: false, error: errorMessage });
      throw error;
    }
  }, []);

  // Auto-get location on mount if requested
  const autoGetLocation = useCallback((
    options?: {
      enableHighAccuracy?: boolean;
      timeout?: number;
      maximumAge?: number;
    }
  ) => {
    getCurrentLocation(options);
  }, [getCurrentLocation]);

  return {
    ...state,
    getCurrentLocation,
    autoGetLocation
  };
}

// Combined hook for common map operations
export function useMaps() {
  const geocode = useGeocode();
  const reverseGeocode = useReverseGeocode();
  const directions = useDirections();
  const placesSearch = usePlacesSearch();
  const locationValidation = useLocationValidation();
  const currentLocation = useCurrentLocation();

  // Utility functions
  const calculateDistance = useCallback((point1: Coordinates, point2: Coordinates) => {
    return mapsApi.calculateDistance(point1, point2);
  }, []);

  const formatDistance = useCallback((distanceKm: number) => {
    return mapsApi.formatDistance(distanceKm);
  }, []);

  const formatDuration = useCallback((durationSeconds: number) => {
    return mapsApi.formatDuration(durationSeconds);
  }, []);

  return {
    geocode,
    reverseGeocode,
    directions,
    placesSearch,
    locationValidation,
    currentLocation,
    utils: {
      calculateDistance,
      formatDistance,
      formatDuration
    }
  };
}

// Hook for automatic location-based operations
export function useLocationAware() {
  const [userLocation, setUserLocation] = useState<Coordinates | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  const getCurrentLocation = useCallback(async () => {
    setIsGettingLocation(true);
    setLocationError(null);

    try {
      const location = await mapsApi.getCurrentLocation();
      setUserLocation(location);
      return location;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to get location';
      setLocationError(errorMessage);
      throw error;
    } finally {
      setIsGettingLocation(false);
    }
  }, []);

  // Auto-get location on mount
  useEffect(() => {
    getCurrentLocation().catch(() => {
      // Silently handle error - user can manually trigger location request
    });
  }, [getCurrentLocation]);

  // Calculate distance to a point
  const getDistanceTo = useCallback((destination: Coordinates) => {
    if (!userLocation) return null;
    return mapsApi.calculateDistance(userLocation, destination);
  }, [userLocation]);

  // Get directions to a point
  const getDirectionsTo = useCallback(async (
    destination: Coordinates,
    profile: 'foot' | 'driving' | 'cycling' = 'foot'
  ) => {
    if (!userLocation) {
      throw new Error('User location not available');
    }
    return mapsApi.getDirections(userLocation, destination, { profile });
  }, [userLocation]);

  return {
    userLocation,
    locationError,
    isGettingLocation,
    getCurrentLocation,
    getDistanceTo,
    getDirectionsTo,
    hasLocation: !!userLocation
  };
}