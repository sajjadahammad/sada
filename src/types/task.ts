export interface RequestedWorkItem {
  id?: string;
  title: string;
  at: string;
  hasDue?: boolean;
  due?: string;
  delay?: string;
  completed?: boolean;
}

export interface WaitingTask {
  id?: string;
  title: string;
  source: string;
}
