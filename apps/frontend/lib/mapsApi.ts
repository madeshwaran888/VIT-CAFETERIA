// OpenStreetMap API client utilities
export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Address {
  house_number?: string;
  road?: string;
  suburb?: string;
  city?: string;
  state?: string;
  postcode?: string;
  country?: string;
}

export interface GeocodeResult {
  place_id: string;
  display_name: string;
  lat: number;
  lng: number;
  type: string;
  importance: number;
  address: Address;
  boundingbox?: number[];
}

export interface DirectionsResult {
  distance: number; // meters
  duration: number; // seconds
  straight_line_distance: number; // meters
  geometry: {
    type: string;
    coordinates: number[][];
  };
  steps: Array<{
    instruction: string;
    distance: number;
    duration: number;
    geometry?: any;
  }>;
  start_point: Coordinates;
  end_point: Coordinates;
  profile: string;
  fallback?: boolean;
}

export interface PlaceResult {
  place_id: string;
  name: string;
  display_name: string;
  lat: number;
  lng: number;
  type: string;
  category: string;
  importance: number;
  address: Address;
  tags: Record<string, string>;
  boundingbox?: number[];
  distance?: number; // meters (if center coordinates provided)
}

export interface LocationValidationResult {
  valid: boolean;
  coordinates: Coordinates;
  campus_bounds: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
  distance_to_center: number; // meters
  distance_to_boundary: number; // meters
  is_within_campus: boolean;
  validation_type: string;
}

class MapsApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = '/api/maps') {
    this.baseUrl = baseUrl;
  }

  /**
   * Forward geocoding: Convert address to coordinates
   */
  async geocode(
    address: string,
    options: {
      limit?: number;
      countrycodes?: string;
    } = {}
  ): Promise<GeocodeResult[]> {
    const params = new URLSearchParams({
      address,
      limit: (options.limit || 5).toString(),
      countrycodes: options.countrycodes || 'in'
    });

    const response = await fetch(`${this.baseUrl}/geocode?${params}`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Geocoding failed');
    }

    const data = await response.json();
    return data.results;
  }

  /**
   * Reverse geocoding: Convert coordinates to address
   */
  async reverseGeocode(
    coordinates: Coordinates,
    options: {
      zoom?: number;
    } = {}
  ): Promise<GeocodeResult> {
    const params = new URLSearchParams({
      lat: coordinates.lat.toString(),
      lng: coordinates.lng.toString(),
      zoom: (options.zoom || 18).toString()
    });

    const response = await fetch(`${this.baseUrl}/reverse-geocode?${params}`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Reverse geocoding failed');
    }

    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'No address found');
    }

    return data.result;
  }

  /**
   * Get directions between two points
   */
  async getDirections(
    start: Coordinates,
    end: Coordinates,
    options: {
      profile?: 'foot' | 'driving' | 'cycling';
    } = {}
  ): Promise<DirectionsResult> {
    const params = new URLSearchParams({
      start_lat: start.lat.toString(),
      start_lng: start.lng.toString(),
      end_lat: end.lat.toString(),
      end_lng: end.lng.toString(),
      profile: options.profile || 'foot'
    });

    const response = await fetch(`${this.baseUrl}/directions?${params}`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get directions');
    }

    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error || 'No route found');
    }

    return data.result;
  }

  /**
   * Search for places
   */
  async searchPlaces(
    query: string,
    options: {
      center?: Coordinates;
      radius?: number; // meters
      limit?: number;
      category?: string;
    } = {}
  ): Promise<PlaceResult[]> {
    const params = new URLSearchParams({
      q: query,
      limit: (options.limit || 10).toString()
    });

    if (options.center) {
      params.set('lat', options.center.lat.toString());
      params.set('lng', options.center.lng.toString());
    }

    if (options.radius) {
      params.set('radius', options.radius.toString());
    }

    if (options.category) {
      params.set('category', options.category);
    }

    const response = await fetch(`${this.baseUrl}/places?${params}`);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Places search failed');
    }

    const data = await response.json();
    return data.results;
  }

  /**
   * Validate if coordinates are within VIT campus
   */
  async validateLocation(
    coordinates: Coordinates,
    options: {
      strict?: boolean;
    } = {}
  ): Promise<LocationValidationResult> {
    const response = await fetch(`${this.baseUrl}/validate-location`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        lat: coordinates.lat,
        lng: coordinates.lng,
        strict: options.strict !== false
      })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Location validation failed');
    }

    const data = await response.json();
    return data.result;
  }

  /**
   * Get current user location using browser geolocation
   */
  async getCurrentLocation(
    options: {
      enableHighAccuracy?: boolean;
      timeout?: number;
      maximumAge?: number;
    } = {}
  ): Promise<Coordinates> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (error) => {
          let message = 'Failed to get current location';
          switch (error.code) {
            case error.PERMISSION_DENIED:
              message = 'Location access denied by user';
              break;
            case error.POSITION_UNAVAILABLE:
              message = 'Location information unavailable';
              break;
            case error.TIMEOUT:
              message = 'Location request timed out';
              break;
          }
          reject(new Error(message));
        },
        {
          enableHighAccuracy: options.enableHighAccuracy !== false,
          timeout: options.timeout || 10000,
          maximumAge: options.maximumAge || 300000 // 5 minutes
        }
      );
    });
  }

  /**
   * Calculate straight-line distance between two points
   */
  calculateDistance(point1: Coordinates, point2: Coordinates): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (point2.lat - point1.lat) * Math.PI / 180;
    const dLng = (point2.lng - point1.lng) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distance in kilometers
  }

  /**
   * Format distance for display
   */
  formatDistance(distanceKm: number): string {
    if (distanceKm < 1) {
      return `${Math.round(distanceKm * 1000)}m`;
    }
    return `${distanceKm.toFixed(1)}km`;
  }

  /**
   * Format duration for display
   */
  formatDuration(durationSeconds: number): string {
    const minutes = Math.round(durationSeconds / 60);
    if (minutes < 60) {
      return `${minutes} min`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  }
}

// Create and export a singleton instance
export const mapsApi = new MapsApiClient();

// Export utility functions for direct use
export {
  MapsApiClient
};

// Export types for convenience
export type {
  Coordinates as MapsCoordinates,
  Address as MapsAddress,
  GeocodeResult as MapsGeocodeResult,
  DirectionsResult as MapsDirectionsResult,
  PlaceResult as MapsPlaceResult,
  LocationValidationResult as MapsLocationValidationResult
};