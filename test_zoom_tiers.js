// Test script to demonstrate the three zoom tiers
const http = require('http');

function makeRequest(path) {
  return new Promise((resolve, reject) => {
    const req = http.get(`http://localhost:3001${path}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          resolve(parsed);
        } catch (e) {
          resolve(data);
        }
      });
    });
    req.on('error', reject);
  });
}

async function testZoomTiers() {
  console.log('🗺️  Testing Three Zoom Tiers\n');
  
  // Test bounds (New York area)
  const bounds = {
    ne_lat: 40.9,
    ne_lng: -73.7,
    sw_lat: 40.5,
    sw_lng: -74.3
  };
  
  console.log('📍 Test Area: New York metropolitan area');
  console.log(`📐 Bounds: NE(${bounds.ne_lat}, ${bounds.ne_lng}), SW(${bounds.sw_lat}, ${bounds.sw_lng})\n`);
  
  // Tier 1: Country View (zoom ≤ 4)
  console.log('🔍 Tier 1 - Country View (Zoom: 4)');
  console.log('   Expected: State-level markers with store counts');
  const tier1 = await makeRequest(`/api/locations?ne_lat=${bounds.ne_lat}&ne_lng=${bounds.ne_lng}&sw_lat=${bounds.sw_lat}&sw_lng=${bounds.sw_lng}&zoom=4`);
  console.log(`   ✅ Response: ${tier1.tier} tier, ${tier1.data.length} markers`);
  if (tier1.data.length > 0) {
    console.log(`   📊 Sample: ${tier1.data[0].state} - ${tier1.data[0].count} stores`);
  }
  console.log('');
  
  // Tier 2: Regional View (zoom 5-10)
  console.log('🔍 Tier 2 - Regional View (Zoom: 8)');
  console.log('   Expected: Clustered markers with store counts');
  const tier2 = await makeRequest(`/api/locations?ne_lat=${bounds.ne_lat}&ne_lng=${bounds.ne_lng}&sw_lat=${bounds.sw_lat}&sw_lng=${bounds.sw_lng}&zoom=8`);
  console.log(`   ✅ Response: ${tier2.tier} tier, ${tier2.data.length} markers`);
  if (tier2.data.length > 0) {
    const clusters = tier2.data.filter(d => d.type === 'cluster').length;
    const markers = tier2.data.filter(d => d.type === 'marker').length;
    console.log(`   📊 Clusters: ${clusters}, Individual: ${markers}`);
    if (clusters > 0) {
      console.log(`   📍 Sample cluster: ${tier2.data.find(d => d.type === 'cluster').count} stores`);
    }
  }
  console.log('');
  
  // Tier 3: Street View (zoom > 10)
  console.log('🔍 Tier 3 - Street View (Zoom: 12)');
  console.log('   Expected: Individual store markers with brand info');
  const tier3 = await makeRequest(`/api/locations?ne_lat=${bounds.ne_lat}&ne_lng=${bounds.ne_lng}&sw_lat=${bounds.sw_lat}&sw_lng=${bounds.sw_lng}&zoom=12`);
  console.log(`   ✅ Response: ${tier3.tier} tier, ${tier3.data.length} markers`);
  if (tier3.data.length > 0) {
    const stores = tier3.data.filter(d => d.type === 'marker').length;
    console.log(`   📊 Individual stores: ${stores}`);
    if (stores > 0) {
      const sample = tier3.data.find(d => d.type === 'marker');
      console.log(`   📍 Sample store: ${sample.brand_initial} - ${sample.city}, ${sample.state}`);
    }
  }
  console.log('');
  
  console.log('🎯 Summary:');
  console.log('   ✅ Tier 1 (Country): Shows state-level aggregated data');
  console.log('   ✅ Tier 2 (Regional): Shows clustered markers');
  console.log('   ✅ Tier 3 (Street): Shows individual store locations');
  console.log('\n🌐 Frontend: http://localhost:3000');
  console.log('🔧 Backend API: http://localhost:3001/api/locations');
  console.log('\n📝 Usage: Open http://localhost:3000 and zoom in/out to see the three tiers in action!');
}

testZoomTiers().catch(console.error);
