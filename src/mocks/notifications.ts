import type { Notification } from '@/types';

const at = (hours: number) => new Date(Date.now() - hours * 3600000).toISOString();
export const seedNotifications: Notification[] = [
  {
    id: 'ntf_1',
    ownerId: 'usr_demo',
    title: 'Interview coming up',
    body: 'Google system design round is on your list.',
    link: '/applications/app_1',
    at: at(3),
    read: false,
  },
  {
    id: 'ntf_2',
    ownerId: 'usr_demo',
    title: 'Assessment pending',
    body: 'Figma assessment has not been marked complete.',
    link: '/applications/app_16',
    at: at(22),
    read: false,
  },
  {
    id: 'ntf_3',
    ownerId: 'usr_demo',
    title: 'Offer awaiting reply',
    body: 'Stripe offer needs a response.',
    link: '/applications/app_5',
    at: at(50),
    read: true,
  },
];
