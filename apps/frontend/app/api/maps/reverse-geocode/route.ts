import { NextRequest, NextResponse } from 'next/server';

// Reverse geocoding: Convert coordinates to address
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');
    const zoom = searchParams.get('zoom') || '18';

    if (!lat || !lng) {
      return NextResponse.json(
        { error: 'Latitude and longitude parameters are required' },
        { status: 400 }
      );
    }

    // Validate coordinates
    const latitude = parseFloat(lat);
    const longitude = parseFloat(lng);
    
    if (isNaN(latitude) || isNaN(longitude)) {
      return NextResponse.json(
        { error: 'Invalid latitude or longitude values' },
        { status: 400 }
      );
    }

    if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
      return NextResponse.json(
        { error: 'Latitude must be between -90 and 90, longitude between -180 and 180' },
        { status: 400 }
      );
    }

    // Use Nominatim API for reverse geocoding
    const nominatimUrl = new URL('https://nominatim.openstreetmap.org/reverse');
    nominatimUrl.searchParams.set('format', 'json');
    nominatimUrl.searchParams.set('lat', lat);
    nominatimUrl.searchParams.set('lon', lng);
    nominatimUrl.searchParams.set('zoom', zoom);
    nominatimUrl.searchParams.set('addressdetails', '1');
    nominatimUrl.searchParams.set('extratags', '1');

    const response = await fetch(nominatimUrl.toString(), {
      headers: {
        'User-Agent': 'VIT-Cafeteria-App/1.0'
      }
    });

    if (!response.ok) {
      throw new Error(`Nominatim API error: ${response.status}`);
    }

    const data = await response.json();

    if (!data || data.error) {
      return NextResponse.json({
        success: false,
        error: 'No address found for the given coordinates'
      });
    }

    // Transform the response to our format
    const result = {
      place_id: data.place_id,
      display_name: data.display_name,
      lat: parseFloat(data.lat),
      lng: parseFloat(data.lon),
      type: data.type,
      importance: data.importance,
      address: {
        house_number: data.address?.house_number,
        road: data.address?.road,
        suburb: data.address?.suburb,
        city: data.address?.city || data.address?.town || data.address?.village,
        state: data.address?.state,
        postcode: data.address?.postcode,
        country: data.address?.country
      },
      boundingbox: data.boundingbox?.map((coord: string) => parseFloat(coord))
    };

    return NextResponse.json({
      success: true,
      result
    });

  } catch (error) {
    console.error('Reverse geocoding error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to reverse geocode coordinates',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}