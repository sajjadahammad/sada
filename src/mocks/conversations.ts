import { ConversationItem, AgentStepItem, ProposedTaskItem } from '@/types/chat';

export const mockConversations: ConversationItem[] = [
  {
    id: 'c1',
    title: 'Pending requests this week',
    meta: 'Now',
    active: true,
    live: true,
  },
  {
    id: 'c2',
    title: 'لخّص ملاحظات بيت القهوة',
    meta: 'Today, 09:30',
  },
  {
    id: 'c3',
    title: 'Compare pricing asks across clients',
    meta: 'Yesterday',
  },
  {
    id: 'c4',
    title: 'Podcast intro, key points',
    meta: '15 Oct',
  },
  {
    id: 'c5',
    title: 'Invoice follow-ups',
    meta: '12 Oct',
  },
];

export const mockAgentSteps: AgentStepItem[] = [
  {
    label: 'Searching notes',
    doneLabel: 'Searched notes',
    detail: '2 notes from Al Noor this week',
    at: 1,
  },
  {
    label: 'Checking existing tasks',
    doneLabel: 'Checked existing tasks',
    detail: '2 already exist, skipped',
    at: 2,
  },
  {
    label: 'Preparing tasks',
    doneLabel: 'Prepared tasks',
    detail: '3 new, waiting for you',
    at: 3,
  },
];

export const mockProposedTasks: ProposedTaskItem[] = [
  {
    title: 'Rework the hero section and send the revised version',
    due: '«قبل يوم الخميس» · not confirmed',
    src: 'Landing page 0:41',
    delay: '0.15s',
  },
  {
    title: 'Make the logo clearer on dark backgrounds',
    due: 'Not specified',
    src: 'Landing page 1:12',
    delay: '0.25s',
  },
  {
    title: 'Move pricing to three tiers: Basic, Studio, Agency',
    due: 'Not specified',
    src: 'Landing page 1:48',
    delay: '0.35s',
  },
];
