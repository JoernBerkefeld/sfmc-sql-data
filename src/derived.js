import { DATA_VIEWS } from './views/index.js';
import { CONNECTIONS, SHARED_KEYS } from './connections.js';

/**
View by lowercase name.
 */
export const dataViewLookup = new Map(DATA_VIEWS.map((view) => [view.name.toLowerCase(), view]));

/**
All view names in lowercase, to check whether a name exists.
 */
export const dataViewNames = new Set(dataViewLookup.keys());

/**
 * Finds a view the way SQL names it: any casing, with or without brackets and `ENT.`.
 *
 * @param {string} name - Name of the view, for example `ENT.[_sent]`.
 * @returns {object | null} The view, or null when there is no such view.
 */
export function getDataView(name) {
    const bare = String(name)
        .trim()
        .replace(/^(?:ENT|\[ENT\])\s*\.\s*/i, '')
        .replace(/^\[(.*)\]$/, '$1');
    return dataViewLookup.get(bare.toLowerCase()) ?? null;
}

export const isDataView = (name) => getDataView(name) !== null;

/**
 * Finds a field of a view, in any casing and with or without brackets.
 *
 * @param {string} viewName - Name of the view.
 * @param {string} fieldName - Name of the field.
 * @returns {object | null} The field, or null.
 */
export function getField(viewName, fieldName) {
    const bare = String(fieldName)
        .trim()
        .replace(/^\[(.*)\]$/, '$1')
        .toLowerCase();
    return getDataView(viewName)?.fields.find((field) => field.name.toLowerCase() === bare) ?? null;
}

const flip = (connection) => ({
    ...connection,
    from: connection.to,
    to: connection.from,
    on: connection.on.map(([left, right]) => [right, left]),
    cardinality: connection.cardinality.split('-to-').toReversed().join('-to-'),
});

/**
 * Connections of a pair that has none of its own, made from the columns both views share.
 *
 * @param {string} from - Name of the first view.
 * @param {string} to - Name of the second view.
 * @returns {object[]} One connection per shared key.
 */
function fromSharedKeys(from, to) {
    return SHARED_KEYS.filter(({ columns }) => columns[from] && columns[to]).map(
        ({ columns, uniqueIn, description }) => ({
            from,
            to,
            on: [[columns[from], columns[to]]],
            cardinality: [from, to]
                .map((view) => (uniqueIn.includes(view) ? 'one' : 'many'))
                .join('-to-'),
            basis: 'shared-key',
            note: description,
        }),
    );
}

/**
 * All ways to join one view to another, best one first, seen from the first view.
 *
 * @param {string} from - Name of the first view.
 * @param {string} to - Name of the second view.
 * @returns {object[]} The connections, empty when the two views share nothing.
 */
export function getJoins(from, to) {
    const left = getDataView(from)?.name;
    const right = getDataView(to)?.name;
    if (!left || !right) {
        return [];
    }
    const own = CONNECTIONS.flatMap((connection) => {
        if (connection.from === left && connection.to === right) {
            return [connection];
        }
        return connection.from === right && connection.to === left ? [flip(connection)] : [];
    });
    return left === right || own.length > 0 ? own : fromSharedKeys(left, right);
}

/**
 * All connections of a view to all other views, seen from that view.
 *
 * @param {string} name - Name of the view.
 * @returns {object[]} The connections, best one first per other view.
 */
export const getConnections = (name) => DATA_VIEWS.flatMap((view) => getJoins(name, view.name));

/**
 * Writes the condition after `ON` for a connection. A view joined to itself needs two aliases.
 *
 * @param {object} connection - A connection of getJoins or getConnections.
 * @param {string} [fromAlias] - Alias of the first view in the query.
 * @param {string} [toAlias] - Alias of the second view in the query.
 * @returns {string} For example `o.JobID = s.JobID AND o.SubscriberID = s.SubscriberID`.
 */
export const buildOnClause = (connection, fromAlias = connection.from, toAlias = connection.to) =>
    connection.on
        .map(([left, right]) => `${fromAlias}.${left} = ${toAlias}.${right}`)
        .join(' AND ');
