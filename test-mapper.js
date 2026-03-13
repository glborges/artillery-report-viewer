#!/usr/bin/env node

/**
 * Test mapper with both old and new formats
 */

const fs = require('fs');

// Inline the mapper logic for testing
const mapToLegacyObject = (src) => {
  const _mapToLegacyBaseLevelObject = (src) => {
    const getCounter = (standardKey, fallbackKey) => {
      return src.counters[standardKey] || src.counters[fallbackKey] || 0;
    };

    const getRate = (standardKey, fallbackKey) => {
      if (!src.rates) return 0;
      return src.rates[standardKey] || src.rates[fallbackKey] || 0;
    };

    const _mapToLegacyLatency = (src) => {
      var selector = "engine.http.response_time";
      if (!src[selector]) {
        selector = "http.response_time";
      }
      if (!src[selector] && src["engine.http.socketio"]) {
        selector = "engine.http.socketio";
      }
      if (!src[selector] && src["http.socketio"]) {
        selector = "http.socketio";
      }
      
      if (!src[selector]) {
        return { min: 0, max: 0, median: 0, p50: 0, p95: 0, p99: 0 };
      }
      
      return {
        min: src[selector].min,
        max: src[selector].max,
        median: src[selector].median,
        p50: src[selector].median,
        p95: src[selector].p95,
        p99: src[selector].p99
      };
    };

    const _mapToLegacyCodes = (src) => {
      var dest = {};
      for (var prop in src.counters) {
        if (prop.startsWith("engine.http.codes.")) {
          dest[prop.replace("engine.http.codes.", "")] = src.counters[prop];
        } else if (prop.startsWith("http.codes.")) {
          dest[prop.replace("http.codes.", "")] = src.counters[prop];
        } else if (prop.startsWith("engine.socketio.codes.")) {
          dest[prop.replace("engine.socketio.codes.", "")] = src.counters[prop];
        } else if (prop.startsWith("socketio.codes.")) {
          dest[prop.replace("socketio.codes.", "")] = src.counters[prop];
        }
      }
      return dest;
    };

    const _mapToLegacyErrors = (src) => {
      var dest = {};
      for (var prop in src.counters) {
        if (prop.startsWith("errors.")) {
          dest[prop.replace("errors.", "")] = src.counters[prop];
        }
      }
      return dest;
    };

    return {
      timestamp: new Date(typeof src.period === 'string' ? parseInt(src.period) : src.period),
      scenariosCreated: getCounter("core.vusers.created.total", "vusers.created"),
      scenariosCompleted: getCounter("core.vusers.completed", "vusers.completed"),
      scenariosAvoided: getCounter("core.vusers.skipped", "vusers.skipped"),
      requestsCompleted:
        getCounter("engine.http.responses", "http.responses") ||
        getCounter("engine.socketio.emit", "socketio.emit") ||
        getCounter("engine.websocket.messages_sent", "websocket.messages_sent"),
      latency: _mapToLegacyLatency(src.summaries),
      rps: {
        mean: 
          getRate("engine.http.response_rate", "http.response_rate") ||
          getRate("engine.http.request_rate", "http.request_rate") ||
          getRate("engine.socketio.emit_rate", "socketio.emit_rate"),
        count:
          getCounter("engine.http.responses", "http.responses") ||
          getCounter("engine.socketio.emit", "socketio.emit")
      },
      codes: _mapToLegacyCodes(src),
      errors: _mapToLegacyErrors(src),
      phases: []
    };
  };

  return {
    aggregate: _mapToLegacyBaseLevelObject(src.aggregate),
    intermediate: src.intermediate.map(inter => _mapToLegacyBaseLevelObject(inter))
  };
};

console.log('\n🧪 Testing Mapper with Multiple Formats\n');

// Test 1: Existing format (test_report_v2.json)
console.log('Test 1: Standard Artillery v2 format (engine.*, core.*)');
try {
  const sample = JSON.parse(fs.readFileSync('samples/test_report_v2.json', 'utf8'));
  const result = mapToLegacyObject(sample);
  console.log('  ✅ Mapping successful');
  console.log('  - scenariosCreated:', result.aggregate.scenariosCreated);
  console.log('  - requestsCompleted:', result.aggregate.requestsCompleted);
  console.log('  - latency.median:', result.aggregate.latency.median);
  console.log('  - rps.mean:', result.aggregate.rps.mean);
  console.log('  - HTTP codes:', Object.keys(result.aggregate.codes).join(', '));
  console.log('  - intermediate entries:', result.intermediate.length);
} catch (err) {
  console.error('  ❌ Error:', err.message);
}

// Test 2: New format (report.json)
console.log('\nTest 2: New Artillery format (http.*, vusers.*)');
try {
  const newReport = JSON.parse(fs.readFileSync('kiro-tmp/report.json', 'utf8'));
  const result = mapToLegacyObject(newReport);
  console.log('  ✅ Mapping successful');
  console.log('  - scenariosCreated:', result.aggregate.scenariosCreated);
  console.log('  - requestsCompleted:', result.aggregate.requestsCompleted);
  console.log('  - latency.median:', result.aggregate.latency.median);
  console.log('  - rps.mean:', result.aggregate.rps.mean);
  console.log('  - HTTP codes:', Object.keys(result.aggregate.codes).join(', '));
  console.log('  - intermediate entries:', result.intermediate.length);
} catch (err) {
  console.error('  ❌ Error:', err.message);
}

// Test 3: V1 format (test_report.json)
console.log('\nTest 3: Artillery v1 format (legacy)');
try {
  const v1Report = JSON.parse(fs.readFileSync('samples/test_report.json', 'utf8'));
  console.log('  ℹ️  V1 format - no mapping needed');
  console.log('  - scenariosCreated:', v1Report.aggregate.scenariosCreated);
  console.log('  - requestsCompleted:', v1Report.aggregate.requestsCompleted);
  console.log('  - latency.median:', v1Report.aggregate.latency.median);
  console.log('  - HTTP codes:', Object.keys(v1Report.aggregate.codes).join(', '));
} catch (err) {
  console.error('  ❌ Error:', err.message);
}

console.log('\n✅ All tests completed!\n');
