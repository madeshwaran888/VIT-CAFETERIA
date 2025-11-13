import { NextRequest, NextResponse } from 'next/server';

// Forward geocoding: Convert address to coordinates
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const address = searchParams.get('address');
    const limit = searchParams.get('limit') || '5';
    const countrycodes = searchParams.get('countrycodes') || 'in'; // Default to India

    if (!address) {
      return NextResponse.json(
        { error: 'Address parameter is required' },
        { status: 400 }
      );
    }

    // Use Nominatim API for geocoding
    const nominatimUrl = new URL('https://nominatim.openstreetmap.org/search');
    nominatimUrl.searchParams.set('format', 'json');
    nominatimUrl.searchParams.set('q', address);
    nominatimUrl.searchParams.set('limit', limit);
    nominatimUrl.searchParams.set('countrycodes', countrycodes);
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

    // Transform the response to our format
    const results = data.map((item: any) => ({
      place_id: item.place_id,
      display_name: item.display_name,
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      type: item.type,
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
      boundingbox: item.boundingbox?.map((coord: string) => parseFloat(coord))
    }));

    return NextResponse.json({
      success: true,
      results,
      count: results.length
    });

  } catch (error) {
    console.error('Geocoding error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to geocode address',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}