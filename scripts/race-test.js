const baseUrl = process.env.BASE_URL || 'http://localhost:3000';

async function runRaceTest() {
  const loginRes = await fetch(`${baseUrl}/api/auth/switch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'passenger' })
  });
  const cookie = loginRes.headers.get('set-cookie') || '';

  const flightsRes = await fetch(`${baseUrl}/api/flights`);
  const flightsData = await flightsRes.json();
  const flight = (flightsData.flights || [])[0];
  if (!flight) {
    console.log('No seeded flights found yet. Run prisma db seed first.');
    return;
  }

  const payload = JSON.stringify({
    flightId: flight.id,
    seats: ['14A'],
    cabin: 'Economy',
    pax: 1
  });

  const [r1, r2] = await Promise.all([
    fetch(`${baseUrl}/api/holds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: payload
    }),
    fetch(`${baseUrl}/api/holds`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: payload
    })
  ]);

  console.log('Hold 1 status:', r1.status, await r1.json());
  console.log('Hold 2 status:', r2.status, await r2.json());
}

runRaceTest().catch((err) => {
  console.error('Race test error:', err);
  process.exit(1);
});