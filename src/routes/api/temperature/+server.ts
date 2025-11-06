import type { RequestHandler } from '@sveltejs/kit';

type GeoResult = {
  results?: Array<{
    name: string;
    country?: string;
    latitude: number;
    longitude: number;
  }>;
};

type WeatherResult = {
  current_weather?: {
    temperature: number;
  };
};

export const GET: RequestHandler = async ({ url, fetch }) => {
  const city = url.searchParams.get('city')?.trim() || 'New York';

  // Geocode city → lat/lon
  const geoRes = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
  );
  if (!geoRes.ok) {
    return new Response(JSON.stringify({ error: 'Failed to geocode city' }), { status: 502 });
  }
  const geo: GeoResult = await geoRes.json();
  const first = geo.results?.[0];
  if (!first) {
    return new Response(JSON.stringify({ error: 'City not found' }), { status: 404 });
  }

  const { latitude, longitude, name, country } = first;

  // Fetch current temperature
  const weatherRes = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`
  );
  if (!weatherRes.ok) {
    return new Response(JSON.stringify({ error: 'Failed to fetch weather' }), { status: 502 });
  }
  const weather: WeatherResult = await weatherRes.json();
  const temperature = weather.current_weather?.temperature;

  if (typeof temperature !== 'number') {
    return new Response(JSON.stringify({ error: 'Temperature unavailable' }), { status: 500 });
  }

  return new Response(
    JSON.stringify({
      city: name,
      country: country ?? null,
      latitude,
      longitude,
      temperature,
      unit: '°C'
    }),
    { headers: { 'content-type': 'application/json' } }
  );
};

