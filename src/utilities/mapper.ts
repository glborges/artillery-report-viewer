/* public */

const mapToLegacyObject = (src) => {
  return {
    aggregate: _mapToLegacyBaseLevelObject(src.aggregate),
    intermediate: _mapToLegacyIntermediate(src)
  };
};

/* Private */

const _mapToLegacyBaseLevelObject = (src) => {
  // Support both standard (engine.*, core.*) and new format (http.*, vusers.*)
  const getCounter = (standardKey, fallbackKey) => {
    return src.counters[standardKey] || src.counters[fallbackKey] || 0;
  };

  const getRate = (standardKey, fallbackKey) => {
    if (!src.rates) return 0;
    return src.rates[standardKey] || src.rates[fallbackKey] || 0;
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
    phases: _mapToLegacyPhases(src)
  };
};

const _mapToLegacyLatency = (src) => {
  // Try standard format first, then fallback to new format
  var selector = "engine.http.response_time";
  if (!src[selector]) {
    selector = "http.response_time"; // Fallback to new format
  }
  if (!src[selector] && src["engine.http.socketio"]) {
    selector = "engine.http.socketio";
  }
  if (!src[selector] && src["http.socketio"]) {
    selector = "http.socketio"; // Fallback for socketio
  }
  
  // If still no data, return empty latency object
  if (!src[selector]) {
    return {
      min: 0,
      max: 0,
      median: 0,
      p50: 0,
      p95: 0,
      p99: 0
    };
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
  var propNameHttp = "engine.http.codes.";
  var propNameHttpNew = "http.codes."; // New format
  var propNameSocket = "engine.socketio.codes.";
  var propNameSocketNew = "socketio.codes."; // New format
  var dest = {};
  
  for (var prop in src.counters) {
    // Standard format
    if (prop.startsWith(propNameHttp)) {
      dest[prop.replace(propNameHttp, "")] = src.counters[prop];
    }
    // New format
    else if (prop.startsWith(propNameHttpNew)) {
      dest[prop.replace(propNameHttpNew, "")] = src.counters[prop];
    }
    // Standard socketio
    else if (prop.startsWith(propNameSocket)) {
      dest[prop.replace(propNameSocket, "")] = src.counters[prop];
    }
    // New socketio
    else if (prop.startsWith(propNameSocketNew)) {
      dest[prop.replace(propNameSocketNew, "")] = src.counters[prop];
    }
  }
  return dest;
};

const _mapToLegacyErrors = (src) => {
  var propName = "errors.";
  var dest = {};
  for (var prop in src.counters) {
    if (prop.startsWith(propName)) {
      dest[prop.replace(propName, "")] = src.counters[prop];
    }
  }
  return dest;
};

const _mapToLegacyIntermediate = (src) => {
  var dest = [];
  src.intermediate.forEach((inter) => {
    dest.push(_mapToLegacyBaseLevelObject(inter));
  });
  return dest;
};

// @ts-ignore
const _mapToLegacyPhases = (src) => {
  return [];
};

export {
  mapToLegacyObject
};