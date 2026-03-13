# Artillery 2.x Report Structure - Phases and Metrics

## Summary

Based on Artillery 2.x documentation, **Artillery does NOT provide per-phase breakdowns in the JSON report**. The report structure includes:

1. **Intermediate reports** - Aggregated every 10 seconds (time-based, not phase-based)
2. **Aggregate report** - Summary of the entire test run

## Report Structure

### JSON Report Format

```json
{
  "aggregate": {
    "counters": { ... },      // Total counters for entire test
    "summaries": { ... },     // Total summaries for entire test
    "histograms": { ... },    // Total histograms for entire test
    "rates": { ... },         // Total rates for entire test
    "period": 1234567890000   // Timestamp
  },
  "intermediate": [           // Array of 10-second snapshots
    {
      "counters": { ... },    // Counters for this 10-second period
      "summaries": { ... },   // Summaries for this 10-second period
      "period": 1234567890000 // Timestamp of this snapshot
    },
    // ... more 10-second snapshots
  ]
}
```

### Key Points

1. **Intermediate reports are time-based (every 10 seconds)**, not phase-based
2. **No built-in phase separation** in the JSON report
3. **Aggregate report** combines all phases into a single summary

## Metrics Reported

### Default Metrics (All Phases Combined)

| Metric | Type | Description |
|--------|------|-------------|
| `vusers.created` | Counter | Total VUs created |
| `vusers.completed` | Counter | Total VUs completed |
| `vusers.failed` | Counter | Total VUs failed |
| `vusers.skipped` | Counter | Total VUs skipped (maxVusers) |
| `http.requests` | Counter | Total HTTP requests |
| `http.responses` | Counter | Total HTTP responses |
| `http.codes.XXX` | Counter | HTTP status codes |
| `http.response_time` | Histogram | Response time distribution |
| `vusers.session_length` | Histogram | Session duration |
| `errors.<error_name>` | Counter | Errors by type |

## How to Get Per-Phase Metrics

### Option 1: Calculate from Intermediate Reports (Recommended)

Since intermediate reports are timestamped every 10 seconds, you can:

1. **Know your phase timings** from your test script:
   ```yaml
   phases:
     - duration: 30      # Phase 1: 0-30 seconds
       arrivalRate: 1
       name: "Warm up"
     - duration: 30      # Phase 2: 30-60 seconds
       arrivalRate: 10
       name: "Ramp up"
     - duration: 300     # Phase 3: 60-360 seconds
       arrivalRate: 20
       name: "Sustain"
   ```

2. **Map intermediate reports to phases** by timestamp:
   ```javascript
   // Example: Group intermediate reports by phase
   const phaseRanges = [
     { name: "Warm up", start: 0, end: 30 },
     { name: "Ramp up", start: 30, end: 60 },
     { name: "Sustain", start: 60, end: 360 }
   ];
   
   // Calculate which phase each intermediate report belongs to
   const testStartTime = report.intermediate[0].period;
   
   report.intermediate.forEach(snapshot => {
     const elapsedSeconds = (snapshot.period - testStartTime) / 1000;
     const phase = phaseRanges.find(p => 
       elapsedSeconds >= p.start && elapsedSeconds < p.end
     );
     // Aggregate metrics for this phase
   });
   ```

3. **Aggregate metrics per phase** from the grouped intermediate reports

### Option 2: Run Separate Tests Per Phase

Run each phase as a separate test:

```bash
# Phase 1: Warm up
artillery run --config phase1-config.yml test.yml -o warmup-report.json

# Phase 2: Ramp up
artillery run --config phase2-config.yml test.yml -o rampup-report.json

# Phase 3: Sustain
artillery run --config phase3-config.yml test.yml -o sustain-report.json
```

**Pros**: Clear separation per phase
**Cons**: Not a realistic continuous load test

### Option 3: Use Custom Metrics with Phase Names

Add custom metrics in your scenarios that include phase information:

```yaml
scenarios:
  - name: "Test Scenario"
    flow:
      - function: "setPhaseMetric"  # Custom function
      - get:
          url: "/api/endpoint"
```

```javascript
// Custom function to track phase
function setPhaseMetric(context, events, done) {
  const elapsed = Date.now() - context.vars.$testStart;
  let phase = "unknown";
  
  if (elapsed < 30000) phase = "warmup";
  else if (elapsed < 60000) phase = "rampup";
  else phase = "sustain";
  
  context.vars.$phase = phase;
  return done();
}
```

**Limitation**: Still requires post-processing to aggregate by phase

### Option 4: Use Artillery Pro (Commercial)

Artillery Pro may have enhanced reporting features, but this is not documented in the open-source version.

## Current Viewer Limitation

The Artillery Report Viewer currently:
- ✅ Displays aggregate metrics (all phases combined)
- ✅ Shows intermediate reports (10-second snapshots)
- ✅ Renders time-series charts
- ❌ Does NOT separate metrics by phase
- ❌ Does NOT extract phase information from the report

## Why No Per-Phase Metrics?

From the Artillery documentation and GitHub discussions:

1. **Artillery doesn't wait for phases to complete** - It starts the next phase immediately, so VUs from different phases overlap
2. **Intermediate reports are time-based** - Every 10 seconds, not phase-based
3. **No phase metadata in reports** - The JSON report doesn't include phase boundaries or names
4. **Design decision** - Artillery focuses on continuous load testing, not discrete phase testing

## Recommendation for Your Use Case

If you need per-phase metrics in the Artillery Report Viewer:

### Short-term Solution
Document that the viewer shows:
- **Aggregate metrics** = All phases combined
- **Time-series charts** = Can visually identify phase transitions by load changes

### Long-term Enhancement
Add a feature to the viewer:
1. Allow users to input phase definitions (start time, duration, name)
2. Calculate which intermediate reports belong to each phase
3. Display separate metric cards per phase
4. Add phase markers to charts

**Implementation complexity**: Medium
**Value**: High for users with multi-phase tests

## Example: Manual Phase Calculation

```javascript
// Given your test configuration
const phases = [
  { name: "Warm up", duration: 30, arrivalRate: 1 },
  { name: "Ramp up", duration: 30, arrivalRate: 10 },
  { name: "Sustain", duration: 300, arrivalRate: 20 }
];

// Calculate phase boundaries
let currentTime = 0;
const phaseBoundaries = phases.map(phase => {
  const start = currentTime;
  const end = currentTime + phase.duration;
  currentTime = end;
  return { ...phase, start, end };
});

// Group intermediate reports by phase
const phaseMetrics = {};
const testStart = report.intermediate[0].period;

report.intermediate.forEach(snapshot => {
  const elapsed = (snapshot.period - testStart) / 1000;
  const phase = phaseBoundaries.find(p => 
    elapsed >= p.start && elapsed < p.end
  );
  
  if (phase) {
    if (!phaseMetrics[phase.name]) {
      phaseMetrics[phase.name] = {
        requests: 0,
        responses: 0,
        codes: {},
        errors: {}
      };
    }
    
    // Aggregate metrics
    phaseMetrics[phase.name].requests += 
      snapshot.counters['http.requests'] || 0;
    phaseMetrics[phase.name].responses += 
      snapshot.counters['http.responses'] || 0;
    
    // Aggregate codes
    Object.keys(snapshot.counters).forEach(key => {
      if (key.startsWith('http.codes.')) {
        const code = key.replace('http.codes.', '');
        phaseMetrics[phase.name].codes[code] = 
          (phaseMetrics[phase.name].codes[code] || 0) + 
          snapshot.counters[key];
      }
    });
  }
});

console.log(phaseMetrics);
// Output:
// {
//   "Warm up": { requests: 30, responses: 30, codes: { "200": 30 } },
//   "Ramp up": { requests: 150, responses: 150, codes: { "200": 145, "500": 5 } },
//   "Sustain": { requests: 6000, responses: 6000, codes: { "200": 5950, "500": 50 } }
// }
```

## Conclusion

**Artillery 2.x does NOT provide per-phase metrics out of the box.** 

To get per-phase breakdowns, you must:
1. Calculate phase boundaries from your test configuration
2. Map intermediate reports to phases by timestamp
3. Aggregate metrics manually per phase

This would be a valuable enhancement to add to the Artillery Report Viewer.

## References

- [Artillery Metrics Documentation](https://www.artillery.io/docs/reference/reported-metrics)
- [GitHub Discussion #1590](https://github.com/artilleryio/artillery/discussions/1590) - User asking about per-phase metrics
- Artillery Core Concepts - Phases documentation

---

**Note**: This limitation is by design in Artillery. The tool is optimized for continuous load testing where phases overlap, not for discrete phase-by-phase analysis.
