const express = require('express');
const router = express.Router();
const db = require('../database/connection');
const Supercluster = require('supercluster');

// State centroids for Tier 1 visualization
const STATE_CENTROIDS = {
  'Alabama': { lat: 32.806671, lng: -86.791130 },
  'Alaska': { lat: 61.370716, lng: -152.404419 },
  'Arizona': { lat: 33.729759, lng: -111.431221 },
  'Arkansas': { lat: 34.969704, lng: -92.373123 },
  'California': { lat: 36.116203, lng: -119.681564 },
  'Colorado': { lat: 39.059811, lng: -105.311104 },
  'Connecticut': { lat: 41.597782, lng: -72.755371 },
  'Delaware': { lat: 39.318523, lng: -75.507141 },
  'Florida': { lat: 27.664827, lng: -81.515754 },
  'Georgia': { lat: 32.165622, lng: -82.900075 },
  'Hawaii': { lat: 21.587218, lng: -157.823844 },
  'Idaho': { lat: 44.240459, lng: -114.612835 },
  'Illinois': { lat: 40.349749, lng: -88.492167 },
  'Indiana': { lat: 39.849426, lng: -86.258279 },
  'Iowa': { lat: 41.878003, lng: -93.097702 },
  'Kansas': { lat: 38.526600, lng: -96.726486 },
  'Kentucky': { lat: 37.539567, lng: -84.562919 },
  'Louisiana': { lat: 31.244823, lng: -92.145024 },
  'Maine': { lat: 44.693947, lng: -69.381927 },
  'Maryland': { lat: 39.063946, lng: -76.802101 },
  'Massachusetts': { lat: 42.230171, lng: -71.530106 },
  'Michigan': { lat: 43.326618, lng: -84.536095 },
  'Minnesota': { lat: 45.694454, lng: -93.900192 },
  'Mississippi': { lat: 32.741646, lng: -89.678696 },
  'Missouri': { lat: 38.456104, lng: -92.288368 },
  'Montana': { lat: 46.879682, lng: -110.362606 },
  'Nebraska': { lat: 41.492537, lng: -99.901813 },
  'Nevada': { lat: 38.313519, lng: -117.055374 },
  'New Hampshire': { lat: 43.452492, lng: -71.703041 },
  'New Jersey': { lat: 40.058331, lng: -74.405661 },
  'New Mexico': { lat: 34.840515, lng: -106.248482 },
  'New York': { lat: 43.299428, lng: -74.217933 },
  'North Carolina': { lat: 35.630066, lng: -79.806419 },
  'North Dakota': { lat: 47.528912, lng: -99.784012 },
  'Ohio': { lat: 40.417287, lng: -82.907123 },
  'Oklahoma': { lat: 35.565342, lng: -96.928917 },
  'Oregon': { lat: 44.000000, lng: -120.500000 },
  'Pennsylvania': { lat: 40.590849, lng: -77.209755 },
  'Rhode Island': { lat: 41.580095, lng: -71.477429 },
  'South Carolina': { lat: 33.836082, lng: -81.163724 },
  'South Dakota': { lat: 43.969515, lng: -99.901813 },
  'Tennessee': { lat: 35.747845, lng: -86.692345 },
  'Texas': { lat: 31.054483, lng: -97.563461 },
  'Utah': { lat: 40.150032, lng: -111.862434 },
  'Vermont': { lat: 44.558819, lng: -72.577841 },
  'Virginia': { lat: 37.769337, lng: -78.169968 },
  'Washington': { lat: 47.400902, lng: -121.490494 },
  'West Virginia': { lat: 38.491231, lng: -80.954453 },
  'Wisconsin': { lat: 44.268543, lng: -89.616508 },
  'Wyoming': { lat: 42.755966, lng: -107.302490 }
};

// Determine zoom tier based on zoom level
function getZoomTier(zoom) {
  if (zoom <= 4) return 'country'; // Tier 1
  if (zoom <= 10) return 'regional'; // Tier 2
  return 'street'; // Tier 3
}

// Format count for display
function formatCount(count) {
  if (count >= 1000) {
    return (count / 1000).toFixed(1) + 'k';
  }
  return count.toString();
}

// Tier 1: Country view - state counts
async function getStateCounts(bounds, filters = {}) {
  return new Promise((resolve, reject) => {
    let query = `
      SELECT state, COUNT(*) as count
      FROM stores
      WHERE latitude BETWEEN ? AND ? 
      AND longitude BETWEEN ? AND ?
    `;
    let params = [bounds.sw.lat, bounds.ne.lat, bounds.sw.lng, bounds.ne.lng];

    // Apply filters
    if (filters.state && filters.state.length > 0) {
      query += ` AND state IN (${filters.state.map(() => '?').join(',')})`;
      params.push(...filters.state);
    }
    if (filters.brand && filters.brand.length > 0) {
      query += ` AND brand_initial IN (${filters.brand.map(() => '?').join(',')})`;
      params.push(...filters.brand);
    }
    if (filters.status && filters.status.length > 0) {
      query += ` AND status IN (${filters.status.map(() => '?').join(',')})`;
      params.push(...filters.status);
    }

    query += ' GROUP BY state';

    db.all(query, params, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }

      const stateData = rows.map(row => {
        const centroid = STATE_CENTROIDS[row.state];
        return {
          type: 'state',
          state: row.state,
          count: row.count,
          displayCount: formatCount(row.count),
          latitude: centroid ? centroid.lat : 0,
          longitude: centroid ? centroid.lng : 0
        };
      });

      resolve(stateData);
    });
  });
}

// Tier 2: Regional view - clustered markers
async function getClusteredMarkers(bounds, zoom, filters = {}) {
  return new Promise((resolve, reject) => {
    let query = `
      SELECT id, brand_initial, latitude, longitude, state, city, status, type, channel
      FROM stores
      WHERE latitude BETWEEN ? AND ? 
      AND longitude BETWEEN ? AND ?
    `;
    let params = [bounds.sw.lat, bounds.ne.lat, bounds.sw.lng, bounds.ne.lng];

    // Apply filters
    if (filters.state && filters.state.length > 0) {
      query += ` AND state IN (${filters.state.map(() => '?').join(',')})`;
      params.push(...filters.state);
    }
    if (filters.brand && filters.brand.length > 0) {
      query += ` AND brand_initial IN (${filters.brand.map(() => '?').join(',')})`;
      params.push(...filters.brand);
    }
    if (filters.status && filters.status.length > 0) {
      query += ` AND status IN (${filters.status.map(() => '?').join(',')})`;
      params.push(...filters.status);
    }

    db.all(query, params, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }

      // Convert to GeoJSON format for Supercluster
      const points = rows.map(row => ({
        type: 'Feature',
        properties: {
          id: row.id,
          brand_initial: row.brand_initial,
          state: row.state,
          city: row.city,
          status: row.status,
          type: row.type,
          channel: row.channel
        },
        geometry: {
          type: 'Point',
          coordinates: [row.longitude, row.latitude]
        }
      }));

      // Create clusters
      const index = new Supercluster({
        radius: Math.max(30, 150 - zoom * 5),
        minZoom: 4,
        maxZoom: 10
      });

      index.load(points);

      const clusters = index.getClusters([
        bounds.sw.lng,
        bounds.sw.lat,
        bounds.ne.lng,
        bounds.ne.lat
      ], Math.floor(zoom));

      const clusterData = clusters.map(cluster => {
        if (cluster.properties.cluster) {
          return {
            type: 'cluster',
            id: cluster.properties.cluster_id,
            count: cluster.properties.point_count,
            displayCount: formatCount(cluster.properties.point_count),
            latitude: cluster.geometry.coordinates[1],
            longitude: cluster.geometry.coordinates[0]
          };
        } else {
          return {
            type: 'marker',
            id: cluster.properties.id,
            brand_initial: cluster.properties.brand_initial,
            latitude: cluster.geometry.coordinates[1],
            longitude: cluster.geometry.coordinates[0],
            state: cluster.properties.state,
            city: cluster.properties.city,
            status: cluster.properties.status,
            storeType: cluster.properties.type,
            channel: cluster.properties.channel
          };
        }
      });

      resolve(clusterData);
    });
  });
}

// Tier 3: Street view - individual markers
async function getIndividualMarkers(bounds, filters = {}) {
  return new Promise((resolve, reject) => {
    let query = `
      SELECT id, brand_initial, latitude, longitude, state, city, zipcode, status, type, channel
      FROM stores
      WHERE latitude BETWEEN ? AND ? 
      AND longitude BETWEEN ? AND ?
    `;
    let params = [bounds.sw.lat, bounds.ne.lat, bounds.sw.lng, bounds.ne.lng];

    // Apply filters
    if (filters.state && filters.state.length > 0) {
      query += ` AND state IN (${filters.state.map(() => '?').join(',')})`;
      params.push(...filters.state);
    }
    if (filters.brand && filters.brand.length > 0) {
      query += ` AND brand_initial IN (${filters.brand.map(() => '?').join(',')})`;
      params.push(...filters.brand);
    }
    if (filters.status && filters.status.length > 0) {
      query += ` AND status IN (${filters.status.map(() => '?').join(',')})`;
      params.push(...filters.status);
    }

    query += ' LIMIT 1000'; // Limit to prevent performance issues

    db.all(query, params, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }

      const markers = rows.map(row => ({
        type: 'marker',
        id: row.id,
        brand_initial: row.brand_initial,
        latitude: row.latitude,
        longitude: row.longitude,
        state: row.state,
        city: row.city,
        zipcode: row.zipcode,
        status: row.status,
        storeType: row.type,
        channel: row.channel
      }));

      resolve(markers);
    });
  });
}

// Main endpoint
router.get('/', async (req, res) => {
  try {
    const { 
      ne_lat, ne_lng, sw_lat, sw_lng, 
      zoom, 
      state, brand, status 
    } = req.query;

    if (!ne_lat || !ne_lng || !sw_lat || !sw_lng || !zoom) {
      return res.status(400).json({ 
        error: 'Missing required parameters: ne_lat, ne_lng, sw_lat, sw_lng, zoom' 
      });
    }

    const bounds = {
      ne: { lat: parseFloat(ne_lat), lng: parseFloat(ne_lng) },
      sw: { lat: parseFloat(sw_lat), lng: parseFloat(sw_lng) }
    };

    const zoomLevel = parseFloat(zoom);
    const tier = getZoomTier(zoomLevel);

    // Parse filters
    const filters = {
      state: state ? (Array.isArray(state) ? state : [state]) : [],
      brand: brand ? (Array.isArray(brand) ? brand : [brand]) : [],
      status: status ? (Array.isArray(status) ? status : [status]) : []
    };

    let data;
    switch (tier) {
      case 'country':
        data = await getStateCounts(bounds, filters);
        break;
      case 'regional':
        data = await getClusteredMarkers(bounds, zoomLevel, filters);
        break;
      case 'street':
        data = await getIndividualMarkers(bounds, filters);
        break;
      default:
        data = [];
    }

    res.json({
      tier,
      zoom: zoomLevel,
      bounds,
      filters,
      data,
      count: data.length
    });

  } catch (error) {
    console.error('Error in locations endpoint:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get available filter options
router.get('/filters', async (req, res) => {
  try {
    const [states, brands, statuses] = await Promise.all([
      new Promise((resolve, reject) => {
        db.all('SELECT DISTINCT state FROM stores ORDER BY state', (err, rows) => {
          if (err) reject(err);
          else resolve(rows.map(row => row.state));
        });
      }),
      new Promise((resolve, reject) => {
        db.all('SELECT DISTINCT brand_initial FROM stores ORDER BY brand_initial', (err, rows) => {
          if (err) reject(err);
          else resolve(rows.map(row => row.brand_initial));
        });
      }),
      new Promise((resolve, reject) => {
        db.all('SELECT DISTINCT status FROM stores ORDER BY status', (err, rows) => {
          if (err) reject(err);
          else resolve(rows.map(row => row.status));
        });
      })
    ]);

    res.json({ states, brands, statuses });
  } catch (error) {
    console.error('Error getting filters:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
