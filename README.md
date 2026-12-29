# sfmc-sql-data

Canonical catalog of the system data views of Salesforce Marketing Cloud Engagement, for Salesforce Marketing Cloud (SFMC) tooling.

Data views are the tables you read with an SQL query activity in Automation Studio, for example `_Sent`, `_Open` or `_Subscribers`.

What is inside:

- **40 data views**: email, subscribers, Social Forward, Journey Builder, Automation Studio, SMS, MobilePush, WhatsApp and LINE.
- **Every field** with type, length, a short description, and whether it can be empty (where that is known).
- **How the views connect**: which columns to put after `JOIN … ON`, whether rows can multiply, and how sure the connection is.
- **Facts per view**: how long rows are kept, the time zone of the dates, how fast new rows show up, and when a child business unit needs the `ENT.` prefix.

How sure it is:

- 39 views were read from a live account. Names, types and lengths of all their fields come from the server.
- `_ReconcilableDispositionView` was not available there. Its fields come from the Salesforce help.
- 16 views have no page in the Salesforce help.
- Attributes that an account adds itself are not listed.

This package is made to be the single source of truth for:

- [mcp-server-sfmc](https://www.npmjs.com/package/mcp-server-sfmc) — look up data views, fields and joins

## Installation

```sh
npm install sfmc-sql-data
```

## Usage

```js
import {
  DATA_VIEWS,
  DOMAINS,
  CONNECTIONS,
  SHARED_KEYS,
  dataViewLookup,
  dataViewNames,
  getDataView,
  isDataView,
  getField,
  getJoins,
  getConnections,
  buildOnClause,
} from 'sfmc-sql-data';
```

Types for TypeScript are included.

### `DATA_VIEWS`

An array of all data views with their fields:

```js
import { DATA_VIEWS } from 'sfmc-sql-data';

for (const view of DATA_VIEWS) {
  console.log(view.name); // e.g. '_Sent'
  console.log(view.domain); // e.g. 'email', see DOMAINS
  console.log(view.description); // human-readable description
  console.log(view.documented); // true when the Salesforce help has a page for it
  console.log(view.docUrl); // URL of that page, or null
  console.log(view.verified); // true when it was read from a live account
  console.log(view.retention); // e.g. { months: 6 }, or null
  console.log(view.timeZone); // 'cst', 'utc' or null when not known
  console.log(view.delay); // how fast new rows show up, or null
  console.log(view.entPrefix); // what `ENT.` does on a child business unit, or null
  console.log(view.customColumns); // which columns an account adds itself, or null
  console.log(view.notes); // array of further hints
  console.log(view.fields); // array of fields, see below
}
```

Every field has:

- `name`, `description`
- `sqlType` and `length`: for example `nvarchar` and `254`
- `nullable`: whether it can be empty, `null` when that is not known
- `documented`: whether the Salesforce help lists it
- `values`: meaning of the codes, for fields that hold numbers such as the opt-in method

### `DOMAINS`

Label of every domain, for example `DOMAINS.sms` is `'SMS'`.

### `dataViewLookup` / `dataViewNames`

Look up a view, or check that it exists, by lowercase name:

```js
import { dataViewLookup, dataViewNames } from 'sfmc-sql-data';

const view = dataViewLookup.get('_sent');
dataViewNames.has('_sent'); // true
```

### `getDataView` / `isDataView` / `getField`

Find a view or field the way it is written in SQL: any casing, with or without brackets and `ENT.`:

```js
import { getDataView, isDataView, getField } from 'sfmc-sql-data';

getDataView('ENT.[_sent]').name; // '_Sent'
isDataView('MyDataExtension'); // false
getField('_Sent', 'jobid').sqlType; // 'bigint'
```

### `getJoins` / `getConnections` / `buildOnClause`

Find out how to join views, best way first, and write the condition after `ON`:

```js
import { getJoins, getConnections, buildOnClause } from 'sfmc-sql-data';

const [join] = getJoins('_Open', '_Job');
buildOnClause(join, 'o', 'j'); // 'o.JobID = j.JobID'
join.cardinality; // 'many-to-one'

getConnections('_Open'); // joins to all other views
```

Every join names its `basis`:

- `live`: matching rows were seen on an account
- `documented`: the Salesforce help describes it
- `attribute-set`: Contact Builder connects the two this way
- `inferred`: same key in both views, but no rows were there to prove it
- `shared-key`: made from `SHARED_KEYS` for two views without an entry of their own

### `CONNECTIONS` / `SHARED_KEYS`

The data behind the joins: connections written by hand, and the keys that several views share.

## Keep it up to date

- `tests/fixtures/live-columns.json` holds the views, fields, types and lengths read from the live account, with the date. The tests compare the package with it and never call Marketing Cloud.
- When Salesforce adds a view or field, add it to that file first. The tests then name what is missing in `src/views/`.
- A new field that looks like a key fails the tests until it has a connection, or a reason why it has none.

## Thanks

- [dataviews.io](https://dataviews.io) by Zuzanna Jarczynska shows the data views and their relations as an interactive map. It was used as a checklist to make sure that no view, field or connection is missing here. No text or data was copied from it.

## License

MIT
