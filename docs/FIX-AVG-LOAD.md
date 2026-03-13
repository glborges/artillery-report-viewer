# Fix: Avg. Load Not Displaying Correctly

## Issue

The "Avg. Load" field in the Summary section was showing `0` or incorrect values for some Artillery reports.

## Root Cause

The mapper was looking for `http.response_rate` in the rates object, but some Artillery reports use `http.request_rate` instead.

**Example from report.json:**
```json
{
  "aggregate": {
    "rates": {
      "http.request_rate": 4  // ← This field exists
      // "http.response_rate" does NOT exist
    }
  }
}
```

**Mapper was looking for:**
```typescript
rps: {
  mean: 
    getRate("engine.http.response_rate", "http.response_rate") ||  // Not found!
    getRate("engine.socketio.emit_rate", "socketio.emit_rate")
}
```

## Solution

Added `http.request_rate` as an additional fallback:

```typescript
rps: {
  mean: 
    getRate("engine.http.response_rate", "http.response_rate") ||
    getRate("engine.http.request_rate", "http.request_rate") ||  // ← NEW
    getRate("engine.socketio.emit_rate", "socketio.emit_rate")
}
```

## Files Changed

- `src/utilities/mapper.ts` - Added fallback for `http.request_rate`
- `test-mapper.js` - Updated to show RPS values in test output

## Test Results

```
Test 1: Standard Artillery v2 format (engine.*, core.*)
  ✅ rps.mean: 20

Test 2: New Artillery format (http.*, vusers.*)
  ✅ rps.mean: 4  (was 0 before fix)

Test 3: Artillery v1 format (legacy)
  ✅ rps.mean: 22.99
```

## Verification

1. **Before fix**: Avg. Load showed `0` or `NaN`
2. **After fix**: Avg. Load shows `4` (requests per second)

## Why Both request_rate and response_rate?

Different Artillery versions and configurations may report either:
- `http.response_rate` - Rate of responses received
- `http.request_rate` - Rate of requests sent

Both are valid metrics for "Avg. Load" (requests per second).

## Impact

- ✅ Fixes display issue for reports with `http.request_rate`
- ✅ Maintains backward compatibility with `http.response_rate`
- ✅ No breaking changes
- ✅ All existing reports continue to work

## Related

This fix is part of the broader effort to support multiple Artillery report formats without breaking existing functionality.
