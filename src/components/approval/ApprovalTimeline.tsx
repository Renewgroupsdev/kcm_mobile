import React from 'react';
import { Timeline, TimelineEntry } from '../molecules/Timeline';

export interface ApprovalTimelineStep {
  /** Already translated stage name. */
  title: string;
  /** Who decided / who is expected. */
  who?: string;
  /** Formatted time of the decision. */
  at?: string;
  remark?: string;
  state: 'approved' | 'current' | 'pending' | 'rejected';
}

/** Approval history with remarks. */
export function ApprovalTimeline({ steps }: { steps: ApprovalTimelineStep[] }) {
  const entries: TimelineEntry[] = steps.map(s => ({
    title: s.title,
    subtitle: [s.who, s.remark ? `“${s.remark}”` : undefined].filter(Boolean).join(' · ') || undefined,
    time: s.at,
    state: s.state === 'approved' ? 'done' : s.state,
  }));
  return <Timeline entries={entries} />;
}
