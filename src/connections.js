// How the data views connect.
//
// CONNECTIONS   pairs of views with the columns to join them on. The first entry
//               of a pair is the one to use, later ones are alternatives.
// SHARED_KEYS   columns with the same meaning in several views. Any two of those
//               views can be joined on them. derived.js uses them for pairs that
//               have no entry in CONNECTIONS.

/**
Views with one row per email event, all with the same four key columns.
 */
const EMAIL_EVENTS = [
    '_Sent',
    '_Open',
    '_Click',
    '_Bounce',
    '_Unsubscribe',
    '_Complaint',
    '_FTAF',
    '_SurveyResponse',
    '_SocialNetworkTracking',
];

/**
Email events that name the triggered send behind the email.
 */
const EVENTS_WITH_TRIGGERED_SEND = ['_Sent', '_Open', '_Click', '_Bounce', '_FTAF'];

/**
Views that name a subscriber or contact by number.
 */
const SUBSCRIBER_ID = {
    ...Object.fromEntries(EMAIL_EVENTS.map((view) => [view, 'SubscriberID'])),
    _ListSubscribers: 'SubscriberID',
    _BusinessUnitUnsubscribes: 'SubscriberID',
    _EnterpriseAttribute: '_SubscriberID',
    _SMSMessageTracking: 'SubscriberID',
    _ReconcilableDispositionView: 'SubscriberId',
    _MobileAddress: '_ContactID',
    _MobileAddressApplication: '_ContactID',
    _PushAddress: '_ContactID',
    _WhatsAppAddress: '_ContactID',
    _MobileLineAddressContact: 'ContactID',
    _MobileLineAddressContactSubscriptionView: 'ContactID',
    _MobileLineOrphanContactView: 'ContactID',
};

/**
Views that name a subscriber or contact by key.
 */
const SUBSCRIBER_KEY = {
    ...Object.fromEntries(EMAIL_EVENTS.map((view) => [view, 'SubscriberKey'])),
    _ListSubscribers: 'SubscriberKey',
    _BusinessUnitUnsubscribes: 'SubscriberKey',
    _SMSMessageTracking: 'SubscriberKey',
    _SMSSubscriptionLog: 'SubscriberKey',
    _ReconcilableDispositionView: 'SubscriberKey',
    _MobileLineAddressContact: 'ContactKey',
    _MobileLineAddressContactSubscriptionView: 'ContactKey',
    _MobileLineOrphanContactView: 'ContactKey',
};

/**
Subscriber joins that were seen to match rows.
 */
const SUBSCRIBER_LIVE = new Set([
    '_Sent',
    '_Bounce',
    '_ListSubscribers',
    '_BusinessUnitUnsubscribes',
    '_EnterpriseAttribute',
    '_PushAddress',
]);

const same = (...columns) => columns.map((column) => [column, column]);

/**
@type {import('./index.js').Connection[]}
 */
export const CONNECTIONS = [
    // ── Email events with each other ─────────────────────────────────────────
    ...EMAIL_EVENTS.slice(1).map((from) => ({
        from,
        to: '_Sent',
        on: same('JobID', 'ListID', 'BatchID', 'SubscriberID'),
        cardinality: 'many-to-one',
        basis: from === '_Bounce' ? 'live' : 'inferred',
        note: 'All four columns together name one email to one subscriber. With fewer columns, rows of other sends match too.',
    })),
    ...EMAIL_EVENTS.slice(1).flatMap((from, index) =>
        EMAIL_EVENTS.slice(index + 2).map((to) => ({
            from,
            to,
            on: same('JobID', 'ListID', 'BatchID', 'SubscriberID'),
            cardinality: 'many-to-many',
            basis: 'inferred',
            note: 'Both views can hold several rows per email and subscriber. Filter on IsUnique = 1 or group first, otherwise rows multiply.',
        })),
    ),

    // ── Send jobs ────────────────────────────────────────────────────────────
    ...EMAIL_EVENTS.map((from) => ({
        from,
        to: '_Job',
        on: same('JobID'),
        cardinality: 'many-to-one',
        basis: ['_Sent', '_Bounce'].includes(from) ? 'live' : 'inferred',
    })),
    {
        from: '_SocialNetworkImpressions',
        to: '_Job',
        on: same('JobID'),
        cardinality: 'many-to-one',
        basis: 'inferred',
    },
    {
        from: '_AutomationActivityInstance',
        to: '_Job',
        on: same('JobID'),
        cardinality: 'many-to-one',
        basis: 'documented',
        note: 'JobID is filled for email sends only.',
    },

    // ── Subscribers and lists ────────────────────────────────────────────────
    ...Object.entries(SUBSCRIBER_ID).map(([from, column]) => ({
        from,
        to: '_Subscribers',
        on: [[column, 'SubscriberID']],
        cardinality: from === '_EnterpriseAttribute' ? 'one-to-one' : 'many-to-one',
        basis: SUBSCRIBER_LIVE.has(from) ? 'live' : 'inferred',
        note: 'On a child business unit write ENT._Subscribers, otherwise nothing matches.',
    })),
    ...Object.entries(SUBSCRIBER_KEY).map(([from, column]) => ({
        from,
        to: '_Subscribers',
        on: [[column, 'SubscriberKey']],
        cardinality: 'many-to-many',
        basis: ['_Sent', '_Bounce', '_ListSubscribers'].includes(from) ? 'live' : 'inferred',
        note: 'The same key can exist twice in _Subscribers. On a child business unit write ENT._Subscribers.',
    })),
    ...EMAIL_EVENTS.map((from) => ({
        from,
        to: '_ListSubscribers',
        on: same('ListID', 'SubscriberID'),
        cardinality: 'many-to-one',
        basis: ['_Sent', '_Bounce'].includes(from) ? 'live' : 'inferred',
        note: 'Emails to a data extension belong to the All Subscribers list of the parent. On a child business unit write ENT._ListSubscribers to find them.',
    })),
    ...EMAIL_EVENTS.map((from) => ({
        from,
        to: '_BusinessUnitUnsubscribes',
        on: [
            ['SubscriberID', 'SubscriberID'],
            [from === '_SocialNetworkTracking' ? 'OYBMemberID' : 'OYBAccountID', 'BusinessUnitID'],
        ],
        cardinality: 'many-to-one',
        basis: 'inferred',
        note: 'On a child business unit write ENT._BusinessUnitUnsubscribes. Emails the parent sent have no business unit to match.',
    })),

    // ── Journeys ─────────────────────────────────────────────────────────────
    ...EVENTS_WITH_TRIGGERED_SEND.map((from) => ({
        from,
        to: '_JourneyActivity',
        on: [['TriggererSendDefinitionObjectID', 'JourneyActivityObjectID']],
        cardinality: 'many-to-many',
        basis: from === '_Sent' ? 'live' : 'documented',
        note: 'Finds the journey email behind an event. One triggered send can belong to an activity in several journey versions.',
    })),
    {
        from: '_Job',
        to: '_JourneyActivity',
        on: [['TriggererSendDefinitionObjectID', 'JourneyActivityObjectID']],
        cardinality: 'many-to-many',
        basis: 'live',
        note: 'Finds the journey email behind a job. One triggered send has many jobs and can belong to an activity in several journey versions.',
    },
    {
        from: '_JourneyActivity',
        to: '_Journey',
        on: same('VersionID'),
        cardinality: 'many-to-one',
        basis: 'live',
    },
    {
        from: '_SMSMessageTracking',
        to: '_JourneyActivity',
        on: [['JBActivityID', 'ActivityID']],
        cardinality: 'many-to-one',
        basis: 'live',
    },
    {
        from: '_SMSMessageTracking',
        to: '_Journey',
        on: [['JBDefinitionID', 'VersionID']],
        cardinality: 'many-to-one',
        basis: 'live',
        note: 'JBDefinitionID holds the ID of the journey version, not the ID of the journey.',
    },

    // ── Automations ──────────────────────────────────────────────────────────
    {
        from: '_AutomationActivityInstance',
        to: '_AutomationInstance',
        on: same('AutomationInstanceID'),
        cardinality: 'many-to-many',
        basis: 'live',
        note: '_AutomationInstance has one row per notification address, so a run can match several times.',
    },
    {
        from: '_AutomationActivityInstance',
        to: '_AutomationInstance',
        on: same('AutomationCustomerKey'),
        cardinality: 'many-to-many',
        basis: 'live',
        note: 'Combines every run of the automation with every other run. Use it for questions about the automation, not about a single run.',
    },

    // ── Social Forward ───────────────────────────────────────────────────────
    {
        from: '_SocialNetworkImpressions',
        to: '_SocialNetworkTracking',
        on: same('JobID', 'PublishedSocialContentID'),
        cardinality: 'many-to-many',
        basis: 'inferred',
    },

    // ── SMS ──────────────────────────────────────────────────────────────────
    {
        from: '_SMSMessageTracking',
        to: '_SMSMessageTracking',
        on: [['ResponseToMobileMessageTrackingID', 'MobileMessageTrackingID']],
        cardinality: 'many-to-one',
        basis: 'inferred',
        note: 'Leads from an answer to the message it answers, going by the column name. The Salesforce help words it the other way round.',
    },
    {
        from: '_SMSMessageTracking',
        to: '_MobileAddress',
        on: [
            ['SubscriberID', '_ContactID'],
            ['Mobile', '_MobileNumber'],
        ],
        cardinality: 'many-to-one',
        basis: 'inferred',
    },
    {
        from: '_SMSMessageTracking',
        to: '_MobileAddress',
        on: [['Mobile', '_MobileNumber']],
        cardinality: 'many-to-many',
        basis: 'inferred',
        note: 'Several contacts can share a mobile number.',
    },
    {
        from: '_SMSMessageTracking',
        to: '_MobileSubscription',
        on: [
            ['Mobile', '_MobileNumber'],
            ['KeywordID', '_SubscriptionDefinitionID'],
        ],
        cardinality: 'many-to-many',
        basis: 'inferred',
        note: 'Both columns are described as the ID of the keyword, but no matching rows were seen yet.',
    },
    {
        from: '_SMSMessageTracking',
        to: '_SMSSubscriptionLog',
        on: [
            ['Mobile', 'MobileNumber'],
            ['KeywordID', 'SubscriptionDefinitionID'],
        ],
        cardinality: 'many-to-many',
        basis: 'inferred',
        note: 'Both columns are described as the ID of the keyword, but no matching rows were seen yet. The log has one row per change.',
    },
    {
        from: '_SMSLog',
        to: '_SMSMessageTracking',
        on: [
            ['SMSJobID', 'SMSJobID'],
            ['MobileNumber', 'Mobile'],
        ],
        cardinality: 'many-to-many',
        basis: 'inferred',
    },
    {
        from: '_SMSSubscriptionLog',
        to: '_MobileSubscription',
        on: [['MobileSubscriptionID', '_MobileSubscriptionID']],
        cardinality: 'many-to-one',
        basis: 'inferred',
        note: 'Leads from every past change to the current state of the subscription.',
    },
    {
        from: '_SMSSubscriptionLog',
        to: '_MobileSubscription',
        on: [
            ['MobileNumber', '_MobileNumber'],
            ['SubscriptionDefinitionID', '_SubscriptionDefinitionID'],
        ],
        cardinality: 'many-to-many',
        basis: 'inferred',
    },
    {
        from: '_MobileAddressApplication',
        to: '_MobileAddress',
        on: same('_ContactID', '_MobileNumber'),
        cardinality: 'many-to-one',
        basis: 'inferred',
    },

    // ── MobilePush ───────────────────────────────────────────────────────────
    {
        from: '_PushTag',
        to: '_PushAddress',
        on: same('_DeviceID', '_APID'),
        cardinality: 'many-to-one',
        basis: 'live',
    },

    // ── WhatsApp ─────────────────────────────────────────────────────────────
    {
        from: '_WhatsAppSubscription',
        to: '_WhatsAppAddress',
        on: same('_BSUID', '_BusinessManagerID'),
        cardinality: 'many-to-many',
        basis: 'attribute-set',
        note: 'Several contacts can share a WhatsApp user.',
    },

    // ── LINE ─────────────────────────────────────────────────────────────────
    {
        from: '_MobileLineSubscription',
        to: '_MobileLineAddressContactSubscriptionView',
        on: same('AddressID', 'ChannelID'),
        cardinality: 'many-to-many',
        basis: 'inferred',
    },
    {
        from: '_MobileLineAddressContactSubscriptionView',
        to: '_MobileLineAddressContact',
        on: same('AddressID', 'ContactID'),
        cardinality: 'many-to-many',
        basis: 'inferred',
    },
];

/**
@type {import('./index.js').SharedKey[]}
 */
export const SHARED_KEYS = [
    {
        id: 'subscriberId',
        description: 'Number of the subscriber or contact. Both are the same number.',
        columns: { _Subscribers: 'SubscriberID', ...SUBSCRIBER_ID },
        uniqueIn: ['_Subscribers', '_EnterpriseAttribute'],
    },
    {
        id: 'subscriberKey',
        description: 'Your own key of the subscriber or contact.',
        columns: { _Subscribers: 'SubscriberKey', ...SUBSCRIBER_KEY },
        uniqueIn: [],
    },
    {
        id: 'jobId',
        description: 'Number of the email send job.',
        columns: {
            _Job: 'JobID',
            ...Object.fromEntries(EMAIL_EVENTS.map((view) => [view, 'JobID'])),
            _SocialNetworkImpressions: 'JobID',
            _AutomationActivityInstance: 'JobID',
        },
        uniqueIn: ['_Job'],
    },
    {
        id: 'mobileNumber',
        description: 'Mobile number with country code.',
        columns: {
            _SMSMessageTracking: 'Mobile',
            _SMSSubscriptionLog: 'MobileNumber',
            _UndeliverableSms: 'MobileNumber',
            _SMSLog: 'MobileNumber',
            _MobileAddress: '_MobileNumber',
            _MobileSubscription: '_MobileNumber',
            _MobileAddressApplication: '_MobileNumber',
            _ChatMessagingSubscription: '_MobileNumber',
        },
        uniqueIn: [],
    },
    {
        id: 'lineAddress',
        description: 'ID LINE gives the user.',
        columns: {
            _MobileLineAddress: 'AddressID',
            _MobileLineAddressContact: 'AddressID',
            _MobileLineSubscription: 'AddressID',
            _MobileLineProfile: 'AddressID',
            _MobileLineProfileAttribute: 'AddressID',
            _MobileLineAddressContactSubscriptionView: 'AddressID',
            _MobileLineOrphanContactView: 'AddressID',
        },
        uniqueIn: [],
    },
];
