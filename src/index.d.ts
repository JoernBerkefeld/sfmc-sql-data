export type Domain =
    | 'email'
    | 'subscribers'
    | 'social'
    | 'journey'
    | 'automation'
    | 'sms'
    | 'push'
    | 'messaging'
    | 'line';

/** Meaning of the number codes of a field. */
export type CodeList = Readonly<Record<number, string>>;

export interface DataViewField {
    name: string;
    /** SQL type as the server reports it, without the length, for example `nvarchar`. */
    sqlType: string;
    /** Characters a text field can hold, `'max'` for no fixed limit, null for other types. */
    length: number | 'max' | null;
    /** Whether the field can be empty. null when neither the help nor the server tells. */
    nullable: boolean | null;
    /** Whether the Salesforce help lists the field. */
    documented: boolean;
    description: string;
    values?: CodeList;
}

export interface DataView {
    name: string;
    domain: Domain;
    description: string;
    /** Whether the Salesforce help has a page for the view. */
    documented: boolean;
    docUrl: string | null;
    /** Whether the view and all its fields were seen on a live account. */
    verified: boolean;
    /** How far back the rows go. null when there is no known limit. */
    retention: { months: number } | { days: number } | null;
    /** `cst`: Central Standard Time (UTC-6) all year, without daylight saving time. null when not known. */
    timeZone: 'cst' | 'utc' | null;
    /** How fast new rows show up. null when not known. */
    delay: string | null;
    /**
     * What `ENT.` in front of the name does in a query on a child business unit.
     * - `required`: the view exists only with `ENT.`
     * - `for-rows`: it exists without `ENT.` as well, but then has no rows
     * - `enterprise`: without it rows of the own business unit, with it rows of the parent and
     *   all its child business units
     * - `parent`: without it rows of the own business unit, with it rows of the parent only
     * - null: both names work, but what `ENT.` changes is not known
     */
    entPrefix: 'required' | 'for-rows' | 'enterprise' | 'parent' | null;
    /** Which columns every account adds on its own. null when the view has none. */
    customColumns: string | null;
    notes: string[];
    fields: DataViewField[];
}

/**
 * Read as "from-to-to". `many` also stands where more than one row cannot be ruled out.
 */
export type Cardinality = 'one-to-one' | 'one-to-many' | 'many-to-one' | 'many-to-many';

/**
 * Why a connection is in the list.
 * - `live`: matching rows were seen on an account
 * - `documented`: the Salesforce help describes it
 * - `attribute-set`: Contact Builder connects the two this way
 * - `inferred`: same key and same type, but no rows to prove it
 * - `shared-key`: made from SHARED_KEYS for a pair without an entry of its own
 */
export type ConnectionBasis = 'live' | 'documented' | 'attribute-set' | 'inferred' | 'shared-key';

export interface Connection {
    from: string;
    to: string;
    /** Pairs of columns: [column of `from`, column of `to`]. All pairs belong together. */
    on: [string, string][];
    cardinality: Cardinality;
    basis: ConnectionBasis;
    note?: string;
}

export interface SharedKey {
    id: string;
    description: string;
    /** Name of the column per view. */
    columns: Record<string, string>;
    /** Views in which every value exists once only. */
    uniqueIn: string[];
}

export const DATA_VIEWS: DataView[];
export const DOMAINS: Readonly<Record<Domain, string>>;
export const CONNECTIONS: Connection[];
export const SHARED_KEYS: SharedKey[];
/** View by lowercase name. */
export const dataViewLookup: Map<string, DataView>;
/** All view names in lowercase. */
export const dataViewNames: Set<string>;

/** Finds a view in any casing, with or without brackets and `ENT.`. */
export function getDataView(name: string): DataView | null;
export function isDataView(name: string): boolean;
export function getField(viewName: string, fieldName: string): DataViewField | null;
/** All ways to join two views, best one first, seen from the first view. */
export function getJoins(from: string, to: string): Connection[];
/** All connections of a view, seen from that view. */
export function getConnections(name: string): Connection[];
/** Writes the condition after `ON`. */
export function buildOnClause(connection: Connection, fromAlias?: string, toAlias?: string): string;

export const OPT_IN_STATUS: CodeList;
export const OPT_OUT_STATUS: CodeList;
export const OPT_IN_METHOD: CodeList;
export const OPT_OUT_METHOD: CodeList;
export const SUBSCRIPTION_SOURCE: CodeList;
export const DISPOSITION: CodeList;
export const DISPOSITION_CHANNEL: CodeList;
export const ACTIVITY_TYPE: CodeList;
