import { NextRequest, NextResponse } from 'next/server';

// Get directions between two points using OSRM (Open Source Routing Machine)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startLat = searchParams.get('start_lat');
    const startLng = searchParams.get('start_lng');
    const endLat = searchParams.get('end_lat');
    const endLng = searchParams.get('end_lng');
    const profile = searchParams.get('profile') || 'foot'; // foot, driving, cycling

    if (!startLat || !startLng || !endLat || !endLng) {
      return NextResponse.json(
        { error: 'Start and end coordinates are required' },
        { status: 400 }
      );
    }

    const start = {
      lat: parseFloat(startLat),
      lng: parseFloat(startLng)
    };

    const end = {
      lat: parseFloat(endLat),
      lng: parseFloat(endLng)
    };

    // Validate coordinates
    if (isNaN(start.lat) || isNaN(start.lng) || isNaN(end.lat) || isNaN(end.lng)) {
      return NextResponse.json(
        { error: 'Invalid coordinate values' },
        { status: 400 }
      );
    }

    // Use OSRM demo server for routing
    const osrmUrl = `https://router.project-osrm.org/route/v1/${profile}/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson&steps=true`;

    const response = await fetch(osrmUrl, {
      headers: {
        'User-Agent': 'VIT-Cafeteria-App/1.0'
      }
    });

    if (!response.ok) {
      throw new Error(`OSRM API error: ${response.status}`);
    }

    const data = await response.json();

    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'No route found between the specified points'
      });
    }

    const route = data.routes[0];
    
    // Calculate simple straight-line distance as fallback
    const straightLineDistance = calculateDistance(start, end);

    const result = {
      distance: route.distance, // in meters
      duration: route.duration, // in seconds
      straight_line_distance: straightLineDistance * 1000, // convert km to meters
      geometry: route.geometry,
      steps: route.legs[0]?.steps?.map((step: any) => ({
        instruction: step.maneuver?.instruction || 'Continue',
        distance: step.distance,
        duration: step.duration,
        geometry: step.geometry
      })) || [],
      start_point: start,
      end_point: end,
      profile: profile
    };

    return NextResponse.json({
      success: true,
      result
    });

  } catch (error) {
    console.error('Directions error:', error);
    
    // Fallback to straight-line distance calculation
    try {
      const start = {
        lat: parseFloat(request.nextUrl.searchParams.get('start_lat') || '0'),
        lng: parseFloat(request.nextUrl.searchParams.get('start_lng') || '0')
      };
      const end = {
        lat: parseFloat(request.nextUrl.searchParams.get('end_lat') || '0'),
        lng: parseFloat(request.nextUrl.searchParams.get('end_lng') || '0')
      };
      
      const distance = calculateDistance(start, end);
      
      return NextResponse.json({
        success: true,
        result: {
          distance: distance * 1000, // convert km to meters
          duration: (distance * 1000) / 1.4, // assume 1.4 m/s walking speed
          straight_line_distance: distance * 1000,
          geometry: {
            type: 'LineString',
            coordinates: [[start.lng, start.lat], [end.lng, end.lat]]
          },
          steps: [],
          start_point: start,
          end_point: end,
          profile: 'straight-line',
          fallback: true
        }
      });
    } catch (fallbackError) {
      return NextResponse.json(
        { 
          error: 'Failed to get directions',
          details: error instanceof Error ? error.message : 'Unknown error'
        },
        { status: 500 }
      );
    }
  }
}

// Helper function to calculate straight-line distance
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