/**
 * System data views of Marketing Cloud Engagement.
 *
 * Single source of truth, made for:
 *   - mcp-server-sfmc (look up views, fields and joins)
 *
 * The catalog is split across small files under `src/`:
 *   - `views/<domain>.js` — the views with their fields, grouped by domain
 *   - `views/index.js`    — puts DATA_VIEWS together
 *   - `connections.js`    — how the views connect
 *   - `constants.js`      — meaning of number codes
 *   - `derived.js`        — lookups and joins made from the data
 *   - `index.d.ts`        — types of everything exported here
 *
 * This file is a thin re-export barrel. Do not add logic here.
 */

// The catalog, put together from the files per domain.
export { DATA_VIEWS, DOMAINS } from './views/index.js';

// How the views connect.
export { CONNECTIONS, SHARED_KEYS } from './connections.js';

// Lookups and joins.
export {
    dataViewLookup,
    dataViewNames,
    getDataView,
    isDataView,
    getField,
    getJoins,
    getConnections,
    buildOnClause,
} from './derived.js';

// Meaning of number codes.
export {
    OPT_IN_STATUS,
    OPT_OUT_STATUS,
    OPT_IN_METHOD,
    OPT_OUT_METHOD,
    SUBSCRIPTION_SOURCE,
    DISPOSITION,
    DISPOSITION_CHANNEL,
    ACTIVITY_TYPE,
} from './constants.js';
