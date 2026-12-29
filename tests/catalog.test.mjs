import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as api from '../src/index.js';

const {
    DATA_VIEWS,
    DOMAINS,
    CONNECTIONS,
    SHARED_KEYS,
    buildOnClause,
    getConnections,
    getDataView,
    getField,
    getJoins,
    isDataView,
} = api;

const live = JSON.parse(
    readFileSync(new URL('fixtures/live-columns.json', import.meta.url), 'utf8'),
);

/**
 * Type of a field the way the recorded columns write it, for example `nvarchar(254)`.
 *
 * @param {object} field - The field.
 * @returns {string} Type with length.
 */
const liveType = (field) =>
    field.length === null || (field.length === 'max' && field.sqlType === 'ntext')
        ? field.sqlType
        : `${field.sqlType}(${field.length})`;

describe('views seen on a live account', () => {
    for (const [name, columns] of Object.entries(live.views)) {
        it(`${name} has every column with its type and length`, () => {
            const view = getDataView(name);
            assert.ok(view, `${name} is missing`);
            assert.equal(view.name, name);
            assert.equal(view.verified, true);
            assert.deepEqual(
                Object.fromEntries(view.fields.map((field) => [field.name, liveType(field)])),
                columns,
            );
        });
    }

    it('only views that were not seen are marked as not verified', () => {
        assert.deepEqual(
            DATA_VIEWS.filter((view) => !Object.hasOwn(live.views, view.name)).map((view) => [
                view.name,
                view.verified,
            ]),
            [['_ReconcilableDispositionView', false]],
        );
    });
});

describe('shape', () => {
    it('views are complete and unique', () => {
        const names = new Set();
        for (const view of DATA_VIEWS) {
            const where = view.name;
            assert.match(view.name, /^_[A-Za-z]+$/);
            assert.ok(!names.has(view.name.toLowerCase()), `${where} twice`);
            names.add(view.name.toLowerCase());
            assert.ok(Object.hasOwn(DOMAINS, view.domain), where);
            assert.ok(view.description.endsWith('.'), where);
            assert.equal(view.docUrl !== null, view.documented, where);
            assert.ok([null, 'cst', 'utc'].includes(view.timeZone), where);
            assert.ok(
                [null, 'required', 'for-rows', 'enterprise', 'parent'].includes(view.entPrefix),
                where,
            );
            assert.ok(Array.isArray(view.notes), where);
            assert.ok(view.fields.length > 0, where);
        }
    });

    it('fields are complete and unique per view', () => {
        for (const view of DATA_VIEWS) {
            const names = new Set();
            for (const field of view.fields) {
                const where = `${view.name}.${field.name}`;
                assert.match(field.name, /^\w+$/);
                assert.ok(!names.has(field.name.toLowerCase()), `${where} twice`);
                names.add(field.name.toLowerCase());
                assert.ok(field.description.endsWith('.'), where);
                assert.ok([true, false, null].includes(field.nullable), where);
                assert.ok(view.documented || !field.documented, where);
                assert.equal(field.length !== null, /char|ntext/.test(field.sqlType), where);
                if (field.values) {
                    assert.ok(Object.keys(field.values).length > 1, where);
                    assert.match(field.sqlType, /int$/, where);
                }
            }
        }
    });

    it('every export is typed', () => {
        const types = readFileSync(new URL('../src/index.d.ts', import.meta.url), 'utf8');
        for (const name of Object.keys(api)) {
            assert.match(types, new RegExp(String.raw`export (?:const|function) ${name}\b`));
        }
    });
});

/**
 * Groups of types that SQL Server compares with each other without a conversion error.
 *
 * @param {string} sqlType - SQL type without length.
 * @returns {string} Name of the group.
 */
const comparable = (sqlType) => {
    if (/char/.test(sqlType)) {
        return 'text';
    }
    return sqlType.endsWith('int') ? 'number' : sqlType;
};

describe('connections', () => {
    it('point at existing views and columns of comparable types', () => {
        for (const { from, to, on } of CONNECTIONS) {
            assert.ok(on.length > 0);
            for (const [left, right] of on) {
                const a = getField(from, left);
                const b = getField(to, right);
                assert.equal(a?.name, left, `${from}.${left}`);
                assert.equal(b?.name, right, `${to}.${right}`);
                assert.equal(
                    comparable(a.sqlType),
                    comparable(b.sqlType),
                    `${from}.${left} = ${to}.${right}`,
                );
            }
        }
    });

    it('are written once', () => {
        const seen = new Set();
        for (const { from, to, on } of CONNECTIONS) {
            const key = [
                `${from}:${on.map((pair) => pair[0])}`,
                `${to}:${on.map((pair) => pair[1])}`,
            ]
                .toSorted((a, b) => a.localeCompare(b))
                .join(' = ');
            assert.ok(!seen.has(key), key);
            seen.add(key);
        }
    });

    it('shared keys point at existing columns of one type group', () => {
        for (const { id, columns, uniqueIn } of SHARED_KEYS) {
            const types = new Set();
            for (const [view, column] of Object.entries(columns)) {
                const field = getField(view, column);
                assert.equal(field?.name, column, `${id}: ${view}.${column}`);
                types.add(comparable(field.sqlType));
            }
            assert.equal(types.size, 1, id);
            assert.ok(uniqueIn.every((view) => Object.hasOwn(columns, view)));
        }
    });

    // Columns that look like a key and connect to no other view, with the reason.
    // A new key column fails the next test until it gets a connection or a line here.
    const NOT_A_CONNECTION = [
        [/^(AccountID|OYBAccountID|OYBMemberID|MemberID|MID|EID|BusinessUnitID)$/, 'business unit'],
        [/^(AccountUserID|ModifiedBy|AddedBy)$/, 'user, in no data view'],
        [/^(ListID|BatchID)$/, 'only together with other columns'],
        [/^(Bounce\w*ID|SocialSharingSiteID|PublishedSocialContentStatusID)$/, 'code'],
        [/^_?(Opt(In|Out)(Status|Method)ID)$/, 'code'],
        [/^(Survey|Question|Answer)ID$/, 'survey, in no other data view'],
        [/^(EmailID|EventID|EmailSendDefinition)$/, 'in no other data view'],
        [/^TriggeredSendCustomerKey$/, 'second name of TriggererSendDefinitionObjectID'],
        [/^(ActivityCustomerKey|ActivityInstanceID|ActivityExternalKey)$/, 'in no other view'],
        [/^JourneyID$/, 'only in _Journey'],
        [/^ContentRegionID$/, 'the region, not the shared content'],
        [/^(MessageID|CodeID|ConversationID|ConversationStateID|CampaignID)$/, 'only in SMS'],
        [/^(Send\w*ID|SMSBatchID|MobileMessageRecurrenceID|MessageTypeID)$/, 'only in SMS'],
        [/^SMSStandardStatusCodeId$/, 'code'],
        [/^_(SourceObjectId|CarrierID|MobileApplicationID|CustomObjectKey)$/, 'in no other view'],
        [/^_(MobileId|HardwareId)$/, 'in no other view'],
        [/^_ChannelId$/, 'channels have no view, contacts are not joined by channel'],
        [/^(ExternalKey|LiveContentInstanceID)$/, 'coupons connect to nothing'],
        [/^(JobId|MessageKey|ErrorCodeId)$/, '_ReconcilableDispositionView holds them as text'],
    ];

    it('no key column is forgotten', () => {
        const used = new Set([
            ...CONNECTIONS.flatMap(({ from, to, on }) =>
                on.flatMap(([left, right]) => [`${from}.${left}`, `${to}.${right}`]),
            ),
            ...SHARED_KEYS.flatMap(({ columns }) =>
                Object.entries(columns).map(([view, column]) => `${view}.${column}`),
            ),
        ]);
        const forgotten = DATA_VIEWS.flatMap((view) =>
            view.fields
                .filter(({ name }) => /(ID|Id|Key|Mobile|MobileNumber)$/.test(name))
                .filter(({ name }) => !used.has(`${view.name}.${name}`))
                .filter(({ name }) => NOT_A_CONNECTION.every(([pattern]) => !pattern.test(name)))
                .map(({ name }) => `${view.name}.${name}`),
        );
        assert.deepEqual(forgotten, []);
    });

    it('every view but _Coupon connects to another view', () => {
        const alone = DATA_VIEWS.filter((view) => getConnections(view.name).length === 0);
        assert.deepEqual(
            alone.map((view) => view.name),
            ['_Coupon'],
        );
    });
});

describe('lookups', () => {
    it('finds a view however SQL writes it', () => {
        for (const name of ['_Sent', '_sent', '[_Sent]', 'ENT._Sent', 'ent.[_SENT]', ' _Sent ']) {
            assert.equal(getDataView(name)?.name, '_Sent', name);
        }
        assert.equal(isDataView('Sent'), false);
        assert.equal(isDataView('_Nothing'), false);
        assert.equal(getField('_Sent', '[jobid]').name, 'JobID');
        assert.equal(getField('_Sent', 'nothing'), null);
        assert.equal(getField('_Nothing', 'JobID'), null);
    });

    it('turns a connection around for the other view', () => {
        const [forth] = getJoins('_SMSMessageTracking', '_Journey');
        const [back] = getJoins('_Journey', '_SMSMessageTracking');
        assert.deepEqual(forth.on, [['JBDefinitionID', 'VersionID']]);
        assert.equal(forth.cardinality, 'many-to-one');
        assert.deepEqual(back.on, [['VersionID', 'JBDefinitionID']]);
        assert.equal(back.cardinality, 'one-to-many');
        assert.equal(back.from, '_Journey');
    });

    it('joins email events on all four key columns', () => {
        const [join] = getJoins('_Open', '_Sent');
        assert.equal(
            buildOnClause(join, 'o', 's'),
            'o.JobID = s.JobID AND o.ListID = s.ListID AND o.BatchID = s.BatchID AND o.SubscriberID = s.SubscriberID',
        );
    });

    it('uses shared keys only for pairs without a connection of their own', () => {
        const shared = getJoins('_PushAddress', '_Open');
        assert.deepEqual(
            shared.map((join) => [join.basis, buildOnClause(join, 'p', 'o'), join.cardinality]),
            [['shared-key', 'p._ContactID = o.SubscriberID', 'many-to-many']],
        );
        assert.ok(getJoins('_Open', '_Sent').every((join) => join.basis !== 'shared-key'));
        assert.equal(getJoins('_EnterpriseAttribute', '_Sent')[0].cardinality, 'one-to-many');
    });

    it('joins a view with itself only where one row points at another', () => {
        assert.equal(getJoins('_SMSMessageTracking', '_SMSMessageTracking').length, 1);
        assert.equal(getJoins('_Sent', '_Sent').length, 0);
    });

    it('returns nothing for unknown or unrelated views', () => {
        assert.deepEqual(getJoins('_Nothing', '_Sent'), []);
        assert.deepEqual(getJoins('_AutomationInstance', '_Sent'), []);
        assert.deepEqual(getConnections('_Nothing'), []);
    });
});

describe('exports', () => {
    it('dataViewNames holds every view in lowercase', () => {
        assert.deepEqual(
            [...api.dataViewNames],
            DATA_VIEWS.map((view) => view.name.toLowerCase()),
        );
    });

    it('index.d.ts declares exactly what the package exports', () => {
        const types = readFileSync(new URL('../src/index.d.ts', import.meta.url), 'utf8');
        const declared = types
            .matchAll(/^export (?:const|function) (\w+)/gm)
            .map((match) => match[1])
            .toArray();
        assert.deepEqual(new Set(declared), new Set(Object.keys(api)));
    });
});
