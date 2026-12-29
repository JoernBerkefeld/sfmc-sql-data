// Meaning of the number codes some fields hold. Fields point at these lists with `values`.

export const OPT_IN_STATUS = {
    0: 'Not opted in',
    1: 'Opt-in pending',
    2: 'Opted in',
    10: 'Being deleted, was not opted in',
    11: 'Being deleted, opt-in was pending',
    12: 'Being deleted, was opted in',
};

export const OPT_OUT_STATUS = {
    0: 'Not opted out',
    1: 'Opted out',
    10: 'Being deleted, was not opted out',
    11: 'Being deleted, was opted out',
};

const METHODS = {
    0: 'Not specified',
    1: 'Web form',
    2: 'API',
    3: 'Forward to a Friend',
    4: 'Import',
    5: 'Moved or copied',
    6: 'Application',
    7: 'Salesforce',
    8: 'Segmentation',
    9: 'Generic extension',
    10: 'Custom object',
};

export const OPT_IN_METHOD = {
    ...METHODS,
    11: 'Reply Mail Management',
    12: 'Opt-in by text message',
    13: 'Device registration',
};

export const OPT_OUT_METHOD = {
    ...METHODS,
    11: 'Reply Mail Management',
    13: 'Feedback of the service',
    14: 'Text message with your own stop keyword',
    15: 'Contact suppression',
    18: 'Text message with a global stop keyword',
    20: 'Number deactivated by the carrier',
};

export const SUBSCRIPTION_SOURCE = {
    ...METHODS,
    6: 'Manual',
    11: 'Facebook API',
    12: 'Smart Capture',
    13: 'Opt-in by text message',
};

export const DISPOSITION = { 0: 'Queued', 1: 'Sent', 2: 'Not sent' };

export const DISPOSITION_CHANNEL = { 0: 'Email', 1: 'SMS' };

export const ACTIVITY_TYPE = {
    33: 'SMS Activity',
    42: 'Send Email',
    43: 'Data Copy or Import',
    45: 'Refresh Group',
    53: 'File Transfer',
    73: 'Data Extract',
    84: 'Report Definition',
    300: 'SQL Query',
    303: 'Filter',
    423: 'Script',
    425: 'Data Factory Utility',
    426: 'Refresh Segment Template',
    427: 'Publish Audience',
    467: 'Wait',
    615: 'Verify Audience Count',
    724: 'Refresh Mobile Filtered List',
    725: 'Send SMS',
    726: 'Import Mobile Contacts',
    733: 'Journey Builder Event',
    736: 'Send Push',
    749: 'Fire Event',
    771: 'Salesforce Email Send',
    772: 'MobileConnect Send with Salesforce Subscriber Sync',
    783: 'Send GroupConnect',
    952: 'Journey Builder Event',
    1000: 'Verification',
    1010: 'Interaction Studio Data',
    1101: 'Interactions',
    1701: 'Batch Personalization',
    3700: 'Contact to Business Unit Mapping',
};
