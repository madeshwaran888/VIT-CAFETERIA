// OpenStreetMap with Leaflet configuration and utilities
// Note: Leaflet is imported dynamically to avoid SSR issues

// Default map configuration
export const defaultMapConfig = {
  center: [12.9716, 79.1588] as [number, number], // VIT Vellore coordinates
  zoom: 15,
  minZoom: 10,
  maxZoom: 18,
  zoomControl: true,
  scrollWheelZoom: true,
  doubleClickZoom: true,
  dragging: true
};

// OpenStreetMap tile layer configuration
export const tileLayerConfig = {
  url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: 19
};

// VIT Campus bounds
export const VIT_CAMPUS_BOUNDS = {
  north: 12.9800,
  south: 12.9650,
  east: 79.1650,
  west: 79.1520
};

// Common locations within VIT
export const VIT_LOCATIONS = {
  mainGate: { lat: 12.9716, lng: 79.1588, name: 'VIT Main Gate' },
  library: { lat: 12.9735, lng: 79.1595, name: 'Anna Centenary Library' },
  techTower: { lat: 12.9720, lng: 79.1600, name: 'Technology Tower' },
  silverJubilee: { lat: 12.9710, lng: 79.1580, name: 'Silver Jubilee Block' },
  hostelBlocks: { lat: 12.9680, lng: 79.1620, name: 'Hostel Blocks' },
  foodCourt: { lat: 12.9725, lng: 79.1590, name: 'Food Court' }
};

// Utility functions
export const isWithinVITCampus = (lat: number, lng: number): boolean => {
  return (
    lat >= VIT_CAMPUS_BOUNDS.south &&
    lat <= VIT_CAMPUS_BOUNDS.north &&
    lng >= VIT_CAMPUS_BOUNDS.west &&
    lng <= VIT_CAMPUS_BOUNDS.east
  );
};

export const calculateDistance = (
  point1: { lat: number; lng: number },
  point2: { lat: number; lng: number }
): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (point2.lat - point1.lat) * Math.PI / 180;
  const dLng = (point2.lng - point1.lng) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) * 
    Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in kilometers
};

export const formatDistance = (distance: number): string => {
  if (distance < 1) {
    return `${Math.round(distance * 1000)}m`;
  }
  return `${distance.toFixed(1)}km`;
};

// Custom marker icons - lazy loaded to avoid SSR issues
export const createCustomIcon = async (color: string, emoji: string, size: number = 32) => {
  // Dynamic import to avoid SSR issues
  const L = (await import('leaflet')).default;
  
  return L.divIcon({
    html: `
      <div style="
        width: ${size}px;
        height: ${size}px;
        background: ${color};
        border: 3px solid white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: ${size * 0.5}px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
      ">
        ${emoji}
      </div>
    `,
    className: 'custom-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2]
  });
};

// Predefined marker icons - lazy loaded function
export const getMarkerIcons = async () => {
  return {
    restaurant: await createCustomIcon('#2563eb', '🏪'),
    selectedRestaurant: await createCustomIcon('#10b981', '🍽️'),
    userLocation: await createCustomIcon('#ef4444', '📍', 20),
    landmark: await createCustomIcon('#6b7280', '🏛️', 24),
    newRestaurant: await createCustomIcon('#f59e0b', '📌', 40)
  };
};

// Geocoding using our API endpoints (recommended)
export const reverseGeocode = async (lat: number, lng: number): Promise<string> => {
  try {
    const response = await fetch(`/api/maps/reverse-geocode?lat=${lat}&lng=${lng}`);
    const data = await response.json();
    
    if (data.success && data.result) {
      return data.result.display_name;
    }
    
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  } catch (error) {
    console.error('Geocoding error:', error);
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  }
};

// Forward geocoding (address to coordinates) using our API
export const geocodeAddress = async (address: string): Promise<{ lat: number; lng: number } | null> => {
  try {
    const response = await fetch(`/api/maps/geocode?address=${encodeURIComponent(address)}&limit=1`);
    const data = await response.json();
    
    if (data.success && data.results && data.results.length > 0) {
      return {
        lat: data.results[0].lat,
        lng: data.results[0].lng
      };
    }
    
    return null;
  } catch (error) {
    console.error('Forward geocoding error:', error);
    return null;
  }
};

// Direct Nominatim geocoding (fallback)
export const reverseGeocodeNominatim = async (lat: number, lng: number): Promise<string> => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'VIT-Cafeteria-App/1.0'
        }
      }
    );
    const data = await response.json();
    
    if (data && data.display_name) {
      return data.display_name;
    }
    
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  } catch (error) {
    console.error('Nominatim geocoding error:', error);
    return `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
  }
};

// Direct Nominatim forward geocoding (fallback)
export const geocodeAddressNominatim = async (address: string): Promise<{ lat: number; lng: number } | null> => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`,
      {
        headers: {
          'User-Agent': 'VIT-Cafeteria-App/1.0'
        }
      }
    );
    const data = await response.json();
    
    if (data && data.length > 0) {
      return {
        lat: parseFloat(data[0].lat),
        lng: parseFloat(data[0].lon)
      };
    }
    
    return null;
  } catch (error) {
    console.error('Nominatim forward geocoding error:', error);
    return null;
  }
};

// Get user's current location
export const getCurrentLocation = (): Promise<{ lat: number; lng: number }> => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported'));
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
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000 // 5 minutes
      }
    );
  });
};

// Validate location using our API
export const validateLocationAPI = async (lat: number, lng: number, strict: boolean = true): Promise<boolean> => {
  try {
    const response = await fetch('/api/maps/validate-location', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ lat, lng, strict })
    });
    
    const data = await response.json();
    return data.success && data.result.valid;
  } catch (error) {
    console.error('Location validation error:', error);
    // Fallback to local validation
    return isWithinVITCampus(lat, lng);
  }
};