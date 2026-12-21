import React, { ReactNode, useState } from 'react';
import { View } from 'react-native';
import { makeStyles } from '@/core/theme';
import { Button } from '../atoms/Button';
import { TextField } from '../inputs/TextField';
import { BottomSheet } from '../molecules/BottomSheet';
import { ConfirmDialog } from '../molecules/ConfirmDialog';

export type DecisionAction = 'APPROVE' | 'REJECT';

export interface DecisionSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Shown above the remark (e.g. the amount being approved). */
  summary?: ReactNode;
  /** Actions that need a remark (workflow `remarkRequiredOn`). */
  remarkRequiredOn: DecisionAction[];
  onSubmit: (action: DecisionAction, remark: string) => void | Promise<void>;
  submitting?: boolean;
  labels: { approve: string; reject: string; remark: string; remarkRequired: string; confirmTitle: string; confirmMessage?: string; confirm: string; cancel: string };
}

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', gap: t.spacing.md, marginTop: t.spacing.lg },
  half: { flex: 1 },
  gap: { height: t.spacing.md },
}));

/** Approve / Reject sheet with remark. Approve asks for confirmation (shows the summary). */
export function DecisionSheet({ visible, onClose, title, summary, remarkRequiredOn, onSubmit, submitting, labels }: DecisionSheetProps) {
  const s = useStyles();
  const [remark, setRemark] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [confirming, setConfirming] = useState(false);

  const needs = (a: DecisionAction) => remarkRequiredOn.includes(a);
  const submit = (a: DecisionAction) => {
    if (needs(a) && !remark.trim()) {
      setError(labels.remarkRequired);
      return;
    }
    setError(undefined);
    setConfirming(false);
    Promise.resolve(onSubmit(a, remark.trim())).then(() => setRemark('')).catch(() => undefined);
  };
  const tryApprove = () => (needs('APPROVE') && !remark.trim() ? setError(labels.remarkRequired) : setConfirming(true));

  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      {summary}
      <View style={s.gap} />
      <TextField label={labels.remark} value={remark} onChangeText={t => { setRemark(t); setError(undefined); }} error={error} multiline maxLength={300} />
      <View style={s.row}>
        <View style={s.half}><Button title={labels.reject} variant="danger" leftIcon="close" onPress={() => submit('REJECT')} disabled={submitting} fullWidth /></View>
        <View style={s.half}><Button title={labels.approve} leftIcon="check" onPress={tryApprove} loading={submitting} fullWidth /></View>
      </View>
      <ConfirmDialog visible={confirming} title={labels.confirmTitle} message={labels.confirmMessage} confirmLabel={labels.confirm} cancelLabel={labels.cancel}
        onConfirm={() => submit('APPROVE')} onCancel={() => setConfirming(false)} loading={submitting} />
    </BottomSheet>
  );
}
