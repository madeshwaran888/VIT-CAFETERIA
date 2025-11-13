import { NextRequest, NextResponse } from 'next/server';

// VIT Campus bounds
const VIT_CAMPUS_BOUNDS = {
  north: 12.9800,
  south: 12.9650,
  east: 79.1650,
  west: 79.1520
};

// Validate if coordinates are within VIT campus
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { lat, lng, strict = true } = body;

    if (typeof lat !== 'number' || typeof lng !== 'number') {
      return NextResponse.json(
        { error: 'Latitude and longitude must be numbers' },
        { status: 400 }
      );
    }

    // Validate coordinate ranges
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json(
        { error: 'Coordinates out of valid range' },
        { status: 400 }
      );
    }

    const isWithinCampus = isWithinVITCampus(lat, lng);
    
    // Calculate distance to campus center
    const campusCenter = { lat: 12.9716, lng: 79.1588 };
    const distanceToCenter = calculateDistance({ lat, lng }, campusCenter);
    
    // Calculate distance to nearest campus boundary
    const distanceToBoundary = calculateDistanceToBoundary(lat, lng);

    const result = {
      valid: isWithinCampus,
      coordinates: { lat, lng },
      campus_bounds: VIT_CAMPUS_BOUNDS,
      distance_to_center: distanceToCenter * 1000, // meters
      distance_to_boundary: distanceToBoundary * 1000, // meters
      is_within_campus: isWithinCampus,
      validation_type: strict ? 'strict' : 'lenient'
    };

    // If not strict mode, allow locations within 100m of campus boundary
    if (!strict && !isWithinCampus && distanceToBoundary <= 0.1) {
      result.valid = true;
      result.validation_type = 'lenient_boundary';
    }

    return NextResponse.json({
      success: true,
      result
    });

  } catch (error) {
    console.error('Location validation error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to validate location',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// GET method for simple validation
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    const strict = searchParams.get('strict') !== 'false';

    if (!lat || !lng) {
      return NextResponse.json(
        { error: 'Latitude and longitude parameters are required' },
        { status: 400 }
      );
    }

    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);

    if (isNaN(latitude) || isNaN(longitude)) {
      return NextResponse.json(
        { error: 'Invalid latitude or longitude values' },
        { status: 400 }
      );
    }

    // Use the POST logic
    const body = { lat: latitude, lng: longitude, strict };
    const postRequest = new NextRequest(request.url, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json' }
    });

    return POST(postRequest);

  } catch (error) {
    console.error('Location validation error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to validate location',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Helper functions
function isWithinVITCampus(lat: number, lng: number): boolean {
  return (
    lat >= VIT_CAMPUS_BOUNDS.south &&
    lat <= VIT_CAMPUS_BOUNDS.north &&
    lng >= VIT_CAMPUS_BOUNDS.west &&
    lng <= VIT_CAMPUS_BOUNDS.east
  );
}

function calculateDistance(
  point1: { lat: number; lng: number },
  point2: { lat: number; lng: number }
): number {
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

function calculateDistanceToBoundary(lat: number, lng: number): number {
  // Calculate distance to the nearest boundary edge
  const distances = [
    Math.abs(lat - VIT_CAMPUS_BOUNDS.north), // distance to north boundary
    Math.abs(lat - VIT_CAMPUS_BOUNDS.south), // distance to south boundary
    Math.abs(lng - VIT_CAMPUS_BOUNDS.east),  // distance to east boundary
    Math.abs(lng - VIT_CAMPUS_BOUNDS.west)   // distance to west boundary
  ];
  
  const minDistance = Math.min(...distances);
  
  // Convert degrees to approximate kilometers (rough approximation)
  return minDistance * 111; // roughly 111 km per degree
}