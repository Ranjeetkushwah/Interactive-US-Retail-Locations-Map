const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');

const csvPath = path.join(__dirname, 'data/my_pois.csv');

console.log('Testing CSV file:', csvPath);
console.log('File exists:', fs.existsSync(csvPath));

if (fs.existsSync(csvPath)) {
  const stats = fs.statSync(csvPath);
  console.log('File size:', stats.size, 'bytes');
  
  let count = 0;
  fs.createReadStream(csvPath)
    .pipe(csv())
    .on('data', (row) => {
      count++;
      if (count <= 3) {
        console.log('Row', count, ':', row);
      }
    })
    .on('end', () => {
      console.log('Total rows processed:', count);
    })
    .on('error', (error) => {
      console.error('CSV parsing error:', error);
    });
} else {
  console.log('CSV file not found');
}
