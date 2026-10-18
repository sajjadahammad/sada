import React from 'react';
import { AgentStep, AgentStepProps } from './AgentStep';

export interface AgentStepsProps {
  steps: AgentStepProps[];
  className?: string;
}

export function AgentSteps({ steps, className = '' }: AgentStepsProps) {
  return (
    <div
      className={`flex flex-col gap-2.5 p-3.5 px-4 rounded-2xl border border-dashed border-line animate-fade-up ${className}`}
    >
      {steps.map((st, i) => (
        <AgentStep key={i} {...st} />
      ))}
    </div>
  );
}
