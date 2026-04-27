const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');
const db = require('../database/connection');

// Create sample data if CSV doesn't exist
function createSampleCSV() {
  const sampleData = `id,brand_name,latitude,longitude,status,state,city
1,Target,40.7128,-74.0060,Active,New York,New York
2,Walmart,34.0522,-118.2437,Active,California,Los Angeles
3,Home Depot,41.8781,-87.6298,Closed,Illinois,Chicago
4,Costco,42.3601,-71.0589,Active,Massachusetts,Boston
5,Lowe's,29.7604,-95.3698,Active,Texas,Houston
6,Best Buy,33.4484,-112.0740,Planned,Arizona,Phoenix
7,Sephora,39.7392,-104.9903,Active,Colorado,Denver
8,Starbucks,47.6062,-122.3321,Active,Washington,Seattle
9,Nike,36.1699,-115.1398,Active,Nevada,Las Vegas
10,Apple,32.7157,-117.1611,Closed,California,San Diego`;

  fs.writeFileSync(path.join(__dirname, '../../data/my_pois.csv'), sampleData);
  console.log('Sample CSV created');
}

// Initialize database tables
function initTables() {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Create stores table
      db.run(`
        CREATE TABLE IF NOT EXISTS stores (
          id INTEGER PRIMARY KEY,
          brand_initial TEXT,
          latitude REAL,
          longitude REAL,
          state TEXT,
          city TEXT,
          zipcode TEXT,
          status TEXT,
          type TEXT,
          channel TEXT
        )
      `);

      // Create spatial index using R-tree (via triggers on lat/lng ranges)
      db.run(`
        CREATE TABLE IF NOT EXISTS stores_spatial (
          id INTEGER PRIMARY KEY,
          minLat REAL,
          maxLat REAL,
          minLng REAL,
          maxLng REAL,
          FOREIGN KEY (id) REFERENCES stores(id)
        )
      `);

      // Create triggers for spatial index
      db.run(`
        CREATE TRIGGER IF NOT EXISTS update_spatial AFTER INSERT ON stores
        BEGIN
          INSERT OR REPLACE INTO stores_spatial (id, minLat, maxLat, minLng, maxLng)
          VALUES (NEW.id, NEW.latitude - 0.001, NEW.latitude + 0.001, NEW.longitude - 0.001, NEW.longitude + 0.001);
        END
      `);

      db.run(`
        CREATE TRIGGER IF NOT EXISTS delete_spatial AFTER DELETE ON stores
        BEGIN
          DELETE FROM stores_spatial WHERE id = OLD.id;
        END
      `);

      // Create indexes for performance
      db.run('CREATE INDEX IF NOT EXISTS idx_stores_state ON stores(state)');
      db.run('CREATE INDEX IF NOT EXISTS idx_stores_brand ON stores(brand_initial)');
      db.run('CREATE INDEX IF NOT EXISTS idx_stores_status ON stores(status)');
      db.run('CREATE INDEX IF NOT EXISTS idx_stores_lat_lng ON stores(latitude, longitude)');
      db.run('CREATE INDEX IF NOT EXISTS idx_spatial_lat ON stores_spatial(minLat, maxLat)');
      db.run('CREATE INDEX IF NOT EXISTS idx_spatial_lng ON stores_spatial(minLng, maxLng)');

      resolve();
    });
  });
}

// Import CSV data
function importCSV() {
  return new Promise((resolve, reject) => {
    // const csvPath = path.join(__dirname, '../../data/retail_locations.csv');
    const csvPath = path.join(__dirname, '../../data/my_pois.csv');
    
    if (!fs.existsSync(csvPath)) {
      createSampleCSV();
    }

    const stores = [];
    
    fs.createReadStream(csvPath)
      .pipe(csv())
      .on('data', (row) => {
        stores.push(row);
      })
      .on('end', () => {
        // Clear existing data
        db.run('DELETE FROM stores', (err) => {
          if (err) {
            reject(err);
            return;
          }

          // Insert new data using transactions for better performance
          const stmt = db.prepare('INSERT INTO stores (id, brand_initial, latitude, longitude, state, city, zipcode, status, type, channel) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
          
          db.serialize(() => {
            db.run('BEGIN TRANSACTION');
            
            let inserted = 0;
            stores.forEach((store, index) => {
              stmt.run([
                index + 1, // Use sequential integer ID instead of parsing the string ID
                store.brand_name ? store.brand_name.substring(0, 1).toUpperCase() : 'U', // Use first letter of brand_name as brand_initial
                parseFloat(store.latitude),
                parseFloat(store.longitude),
                store.state,
                store.city,
                '', // Empty zipcode since not in CSV
                store.status,
                'Store', // Default type
                'Retail' // Default channel
              ], (err) => {
                if (err) {
                  console.error('Error inserting store:', err);
                } else {
                  inserted++;
                }
              });
            });
            
            stmt.finalize((err) => {
              if (err) {
                db.run('ROLLBACK');
                reject(err);
              } else {
                db.run('COMMIT', (commitErr) => {
                  if (commitErr) {
                    reject(commitErr);
                  } else {
                    console.log(`Imported ${inserted} stores`);
                    resolve();
                  }
                });
              }
            });
          });
        });
      })
      .on('error', reject);
  });
}

// Main initialization
async function init() {
  try {
    console.log('Initializing database...');
    await initTables();
    await importCSV();
    console.log('Database initialization complete');
    process.exit(0);
  } catch (error) {
    console.error('Database initialization failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  init();
}

module.exports = { initTables, importCSV };
