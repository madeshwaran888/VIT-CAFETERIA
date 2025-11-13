import { NextRequest, NextResponse } from 'next/server';

// Search for places using Nominatim
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    const radius = searchParams.get('radius') || '1000'; // meters
    const limit = searchParams.get('limit') || '10';
    const category = searchParams.get('category'); // amenity, shop, etc.

    if (!query) {
      return NextResponse.json(
        { error: 'Query parameter is required' },
        { status: 400 }
      );
    }

    // Build Nominatim search URL
    const nominatimUrl = new URL('https://nominatim.openstreetmap.org/search');
    nominatimUrl.searchParams.set('format', 'json');
    nominatimUrl.searchParams.set('q', query);
    nominatimUrl.searchParams.set('limit', limit);
    nominatimUrl.searchParams.set('addressdetails', '1');
    nominatimUrl.searchParams.set('extratags', '1');
    nominatimUrl.searchParams.set('countrycodes', 'in');

    // Add bounding box if coordinates provided
    if (lat && lng) {
      const centerLat = parseFloat(lat);
      const centerLng = parseFloat(lng);
      const radiusKm = parseFloat(radius) / 1000;
      
      // Approximate bounding box (not precise but good enough for search)
      const latDelta = radiusKm / 111; // roughly 111 km per degree latitude
      const lngDelta = radiusKm / (111 * Math.cos(centerLat * Math.PI / 180));
      
      const bbox = [
        centerLng - lngDelta, // left
        centerLat - latDelta, // bottom
        centerLng + lngDelta, // right
        centerLat + latDelta  // top
      ].join(',');
      
      nominatimUrl.searchParams.set('bounded', '1');
      nominatimUrl.searchParams.set('viewbox', bbox);
    }

    const response = await fetch(nominatimUrl.toString(), {
      headers: {
        'User-Agent': 'VIT-Cafeteria-App/1.0'
      }
    });

    if (!response.ok) {
      throw new Error(`Nominatim API error: ${response.status}`);
    }

    const data = await response.json();

    // Transform and filter results
    let results = data.map((item: any) => {
      const result: any = {
        place_id: item.place_id,
        name: item.name || item.display_name.split(',')[0],
        display_name: item.display_name,
        lat: parseFloat(item.lat),
        lng: parseFloat(item.lon),
        type: item.type,
        category: item.class,
        importance: item.importance,
        address: {
          house_number: item.address?.house_number,
          road: item.address?.road,
          suburb: item.address?.suburb,
          city: item.address?.city || item.address?.town || item.address?.village,
          state: item.address?.state,
          postcode: item.address?.postcode,
          country: item.address?.country
        },
        tags: item.extratags || {},
        boundingbox: item.boundingbox?.map((coord: string) => parseFloat(coord))
      };

      // Calculate distance if center coordinates provided
      if (lat && lng) {
        const centerLat = parseFloat(lat);
        const centerLng = parseFloat(lng);
        result.distance = calculateDistance(
          { lat: centerLat, lng: centerLng },
          { lat: result.lat, lng: result.lng }
        ) * 1000; // convert to meters
      }

      return result;
    });

    // Filter by category if specified
    if (category) {
      results = results.filter((result: any) => 
        result.category === category || result.type === category
      );
    }

    // Sort by distance if coordinates provided
    if (lat && lng) {
      results.sort((a: any, b: any) => (a.distance || 0) - (b.distance || 0));
    }

    return NextResponse.json({
      success: true,
      results,
      count: results.length,
      query,
      center: lat && lng ? { lat: parseFloat(lat), lng: parseFloat(lng) } : null
    });

  } catch (error) {
    console.error('Places search error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to search places',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Helper function to calculate distance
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