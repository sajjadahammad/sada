import { RequestedWorkItem, WaitingTask } from '@/types/task';

export const mockWaitingTasks: WaitingTask[] = [
  {
    title: 'Draft three pricing tiers for the landing page',
    source: 'Landing page redesign · 1:48'
  },
  {
    title: 'جعل الشعار أوضح على الخلفية الداكنة',
    source: 'مراجعة الهوية البصرية · 2:10'
  },
  {
    title: 'Share revised homepage before “Thursday”',
    source: 'Landing page redesign · 0:41 · date not confirmed'
  }
];

export const mockRequestedWork: RequestedWorkItem[] = [
  {
    title: 'Rework the hero section',
    at: '0:41'
  },
  {
    title: 'Send the revised version',
    at: '0:41',
    hasDue: true,
    due: 'قبل يوم الخميس'
  },
  {
    title: 'Make the logo clearer on the dark background',
    at: '1:12'
  },
  {
    title: 'Move pricing to three tiers: Basic, Studio, Agency',
    at: '1:48'
  },
  {
    title: 'Email the invoice once the homepage is done',
    at: '2:30'
  }
];
