import { AUTOMATION_VIEWS } from './automation.js';
import { EMAIL_VIEWS } from './email.js';
import { JOURNEY_VIEWS } from './journey.js';
import { LINE_VIEWS } from './line.js';
import { MESSAGING_VIEWS } from './messaging.js';
import { PUSH_VIEWS } from './push.js';
import { SMS_VIEWS } from './sms.js';
import { SOCIAL_VIEWS } from './social.js';
import { SUBSCRIBERS_VIEWS } from './subscribers.js';

/**
Label of every domain, in the order of DATA_VIEWS.
 */
export const DOMAINS = {
    email: 'Email',
    subscribers: 'Subscribers',
    social: 'Social Forward',
    journey: 'Journey Builder',
    automation: 'Automation Studio',
    sms: 'SMS',
    push: 'MobilePush',
    messaging: 'WhatsApp and chat',
    line: 'LINE',
};

/**
All views, put together from the file of each domain.
 */
export const DATA_VIEWS = [
    ...EMAIL_VIEWS,
    ...SUBSCRIBERS_VIEWS,
    ...SOCIAL_VIEWS,
    ...JOURNEY_VIEWS,
    ...AUTOMATION_VIEWS,
    ...SMS_VIEWS,
    ...PUSH_VIEWS,
    ...MESSAGING_VIEWS,
    ...LINE_VIEWS,
];
