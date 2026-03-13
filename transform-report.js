#!/usr/bin/env node

/**
 * Transform Artillery report to match expected format
 * Usage: node transform-report.js <input-file> [output-file]
 */

const fs = require('fs');
const path = require('path');

const inputFile = process.argv[2] || 'kiro-tmp/report.json';
const outputFile = process.argv[3] || inputFile.replace('.json', '-fixed.json');

if (!fs.existsSync(inputFile)) {
  console.error(`❌ File not found: ${inputFile}`);
  process.exit(1);
}

console.log(`\n🔧 Transforming: ${inputFile}\n`);

try {
  const report = JSON.parse(fs.readFileSync(inputFile, 'utf8'));
  
  // Transform counter names
  function transformCounters(counters) {
    if (!counters) return {};
    
    const transformed = {};
    for (const [key, value] of Object.entries(counters)) {
      let newKey = key;
      
      // Add prefixes if missing
      if (key.startsWith('vusers.') && !key.startsWith('core.vusers.')) {
        newKey = 'core.' + key;
        console.log(`  ✓ Renamed: ${key} → ${newKey}`);
      } else if (key.startsWith('http.') && !key.startsWith('engine.http.')) {
        newKey = 'engine.' + key;
        console.log(`  ✓ Renamed: ${key} → ${newKey}`);
      }
      
      transformed[newKey] = value;
    }
    return transformed;
  }
  
  // Transform summaries keys
  function transformSummaries(summaries) {
    if (!summaries) return {};
    
    const transformed = {};
    for (const [key, value] of Object.entries(summaries)) {
      let newKey = key;
      
      if (key === 'http.response_time') {
        newKey = 'engine.http.response_time';
        console.log(`  ✓ Renamed summary: ${key} → ${newKey}`);
      } else if (key === 'vusers.session_length') {
        newKey = 'core.vusers.session_length';
        console.log(`  ✓ Renamed summary: ${key} → ${newKey}`);
      } else if (key.startsWith('http.') && !key.startsWith('engine.http.')) {
        newKey = 'engine.' + key;
        console.log(`  ✓ Renamed summary: ${key} → ${newKey}`);
      } else if (key.startsWith('vusers.') && !key.startsWith('core.vusers.')) {
        newKey = 'core.' + key;
        console.log(`  ✓ Renamed summary: ${key} → ${newKey}`);
      }
      
      transformed[newKey] = value;
    }
    return transformed;
  }
  
  console.log('📊 Transforming aggregate...');
  
  // Transform aggregate
  if (report.aggregate) {
    report.aggregate.counters = transformCounters(report.aggregate.counters);
    report.aggregate.summaries = transformSummaries(report.aggregate.summaries);
    
    // Fix period type if it's a string
    if (typeof report.aggregate.period === 'string') {
      report.aggregate.period = parseInt(report.aggregate.period);
      console.log('  ✓ Converted period from string to number');
    }
  } else {
    console.error('❌ Missing aggregate object');
    process.exit(1);
  }
  
  console.log('\n📈 Transforming intermediate array...');
  
  // Transform intermediate
  if (Array.isArray(report.intermediate)) {
    console.log(`  Processing ${report.intermediate.length} entries...`);
    
    report.intermediate = report.intermediate.map((item, index) => {
      const transformed = {
        ...item,
        counters: transformCounters(item.counters),
        summaries: transformSummaries(item.summaries)
      };
      
      // Fix period type if it's a string
      if (typeof transformed.period === 'string') {
        transformed.period = parseInt(transformed.period);
      }
      
      // Remove duplicate http.request_rate if it exists (it's already in rates)
      if (transformed['http.request_rate'] !== undefined) {
        delete transformed['http.request_rate'];
      }
      
      return transformed;
    });
    
    console.log(`  ✓ Processed ${report.intermediate.length} entries`);
  } else {
    console.error('❌ Missing or invalid intermediate array');
    process.exit(1);
  }
  
  console.log('\n🔄 Reordering structure (aggregate first)...');
  
  // Reorder: aggregate first, then intermediate
  const fixed = {
    aggregate: report.aggregate,
    intermediate: report.intermediate
  };
  
  // Write output
  fs.writeFileSync(outputFile, JSON.stringify(fixed, null, 2));
  
  console.log(`\n✅ Transformation complete!`);
  console.log(`📁 Output saved to: ${outputFile}`);
  console.log(`\n💡 Now try loading ${outputFile} in the application\n`);
  
} catch (err) {
  console.error(`\n❌ Error: ${err.message}`);
  if (err instanceof SyntaxError) {
    console.error('   The file is not valid JSON');
  }
  process.exit(1);
}
