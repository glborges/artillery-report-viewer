#!/usr/bin/env node

/**
 * Artillery Report Validator
 * Usage: node validate-report.js <path-to-report.json>
 */

const fs = require('fs');
const path = require('path');

const reportPath = process.argv[2];

if (!reportPath) {
  console.error('❌ Usage: node validate-report.js <path-to-report.json>');
  process.exit(1);
}

if (!fs.existsSync(reportPath)) {
  console.error(`❌ File not found: ${reportPath}`);
  process.exit(1);
}

console.log(`\n📄 Validating: ${reportPath}\n`);

try {
  const content = fs.readFileSync(reportPath, 'utf8');
  console.log(`✅ File readable (${content.length} bytes)`);
  
  const json = JSON.parse(content);
  console.log('✅ Valid JSON');
  
  // Check required structure
  const checks = [
    { name: 'aggregate', path: 'aggregate', required: true },
    { name: 'aggregate.timestamp', path: 'aggregate.timestamp', required: true },
    { name: 'aggregate.scenariosCreated', path: 'aggregate.scenariosCreated', required: true },
    { name: 'aggregate.scenariosCompleted', path: 'aggregate.scenariosCompleted', required: true },
    { name: 'aggregate.requestsCompleted', path: 'aggregate.requestsCompleted', required: true },
    { name: 'aggregate.latency', path: 'aggregate.latency', required: true },
    { name: 'aggregate.latency.min', path: 'aggregate.latency.min', required: true },
    { name: 'aggregate.latency.max', path: 'aggregate.latency.max', required: true },
    { name: 'aggregate.latency.median', path: 'aggregate.latency.median', required: true },
    { name: 'aggregate.latency.p95', path: 'aggregate.latency.p95', required: true },
    { name: 'aggregate.latency.p99', path: 'aggregate.latency.p99', required: true },
    { name: 'aggregate.rps', path: 'aggregate.rps', required: true },
    { name: 'aggregate.codes', path: 'aggregate.codes', required: true },
    { name: 'aggregate.errors', path: 'aggregate.errors', required: true },
    { name: 'intermediate', path: 'intermediate', required: true },
  ];
  
  let errors = 0;
  let warnings = 0;
  
  checks.forEach(check => {
    const value = check.path.split('.').reduce((obj, key) => obj?.[key], json);
    if (value === undefined || value === null) {
      if (check.required) {
        console.log(`❌ Missing required field: ${check.name}`);
        errors++;
      } else {
        console.log(`⚠️  Missing optional field: ${check.name}`);
        warnings++;
      }
    } else {
      console.log(`✅ ${check.name}: ${typeof value === 'object' ? JSON.stringify(value).substring(0, 50) + '...' : value}`);
    }
  });
  
  // Detect version
  const version = json.aggregate.histograms ? 2 : 1;
  console.log(`\n📊 Detected Artillery version: ${version}`);
  
  if (version === 2) {
    console.log('ℹ️  This is Artillery v2 format - will be converted to v1 format internally');
    
    // Check v2 specific fields
    if (!json.aggregate.counters) {
      console.log('⚠️  Missing aggregate.counters (v2 field)');
      warnings++;
    }
    if (!json.aggregate.summaries) {
      console.log('⚠️  Missing aggregate.summaries (v2 field)');
      warnings++;
    }
  }
  
  // Check intermediate array
  if (Array.isArray(json.intermediate)) {
    console.log(`✅ intermediate is array with ${json.intermediate.length} entries`);
    if (json.intermediate.length === 0) {
      console.log('⚠️  intermediate array is empty - charts may not display');
      warnings++;
    }
  } else {
    console.log('❌ intermediate is not an array');
    errors++;
  }
  
  // Check for custom metrics
  const hasCustomStats = json.aggregate.customStats && Object.keys(json.aggregate.customStats).length > 0;
  const hasCounters = json.aggregate.counters && Object.keys(json.aggregate.counters).length > 0;
  
  if (hasCustomStats && hasCounters) {
    console.log('✅ Has custom metrics (Artillery Pro)');
  } else {
    console.log('ℹ️  No custom metrics detected (standard Artillery)');
  }
  
  console.log(`\n${'='.repeat(50)}`);
  if (errors === 0) {
    console.log('✅ Report is valid and should load successfully!');
    if (warnings > 0) {
      console.log(`⚠️  ${warnings} warning(s) - report may display with limited data`);
    }
    process.exit(0);
  } else {
    console.log(`❌ Report has ${errors} error(s) and may fail to load`);
    console.log('\nExpected format (Artillery v1):');
    console.log(JSON.stringify({
      aggregate: {
        timestamp: "2021-03-11T20:24:35.438Z",
        scenariosCreated: 180,
        scenariosCompleted: 179,
        requestsCompleted: 5194,
        latency: { min: 1.9, max: 107622.6, median: 1454.9, p95: 24193.6, p99: 57940.9 },
        rps: { count: 5195, mean: 22.99 },
        codes: { "200": 4951, "500": 239 },
        errors: { "ESOCKETTIMEDOUT": 1 }
      },
      intermediate: []
    }, null, 2));
    process.exit(1);
  }
  
} catch (err) {
  console.error(`\n❌ Error: ${err.message}`);
  if (err instanceof SyntaxError) {
    console.error('   This is not valid JSON. Check for:');
    console.error('   - Missing commas');
    console.error('   - Trailing commas');
    console.error('   - Unquoted keys');
    console.error('   - Single quotes instead of double quotes');
  }
  process.exit(1);
}
