# New Artillery Format Support

## Overview

The Artillery Report Viewer now supports **multiple Artillery report formats** without breaking existing functionality.

## Supported Formats

### 1. Artillery v1 (Legacy) ✅
- Direct format, no mapping needed
- Fields: `scenariosCreated`, `requestsCompleted`, `latency`, `codes`, `errors`

### 2. Artillery v2 Standard ✅
- Counter prefixes: `core.vusers.*`, `engine.http.*`
- Mapped to v1 format automatically

### 3. Artillery v2 New Format ✅ (NEW!)
- Counter prefixes: `vusers.*`, `http.*` (no engine/core prefix)
- Mapped to v1 format automatically

## Changes Made

### Updated `src/utilities/mapper.ts`

Added fallback logic to support both naming conventions:

```typescript
// Example: Get scenarios created
const scenariosCreated = 
  counters["core.vusers.created.total"] ||  // Standard format
  counters["vusers.created"] ||              // New format
  0;                                         // Default
```

**Mapping Table:**

| Metric | Standard Format | New Format |
|--------|----------------|------------|
| Scenarios Created | `core.vusers.created.total` | `vusers.created` |
| HTTP Responses | `engine.http.responses` | `http.responses` |
| Response Time | `engine.http.response_time` | `http.response_time` |
| HTTP Codes | `engine.http.codes.200` | `http.codes.200` |
| Response Rate | `engine.http.response_rate` | `http.response_rate` |

## Testing

Run the test script:
```bash
node test-mapper.js
```

Expected output:
```
✅ Artillery v1 format: Working
✅ Artillery v2 standard format: Working
✅ Artillery v2 new format: Working
```

## Backward Compatibility

✅ **Guaranteed** - All existing reports continue to work exactly as before.

## Technical Details

- **Approach:** Fallback-based mapping (no data transformation)
- **Performance:** No impact (simple OR operators)
- **Maintainability:** Clear, extensible pattern
- **Breaking Changes:** None

## Files Modified

- `src/utilities/mapper.ts` - Added fallback logic for all counter/summary lookups
- `test-mapper.js` - Test script for all formats

## Branch

- **Name:** `feature/support-new-artillery-format`
- **Status:** Ready for testing/merge
