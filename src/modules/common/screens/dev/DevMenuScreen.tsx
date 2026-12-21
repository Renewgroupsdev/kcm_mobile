import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { AppText, Button, Spacer, Switch } from '@/components/atoms';
import { Card, KeyValueRow } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { useDevFlags } from '@/core/api';
import { useSessionStore } from '@/core/session/sessionStore';
import { switchUser } from '@/core/session/authService';
import { saveTextFile } from '@/core/services/files';
import { shareFile } from '@/core/services/share';
import { toast } from '@/core/ui/toastStore';
import { mockDb } from '@/data/mock/db';
import { resetClock, setSimTime, simSettings } from '@/data/mock/telemetry';
import { at } from '@/data/mock/seed/helpers';
import { getSimulator } from '@/modules/tracking/services/liveTelemetry';
import { seedDatabase } from '@/data/mock/seed';

const rowStyle = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' } });
const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <View style={rowStyle.row}>
    <AppText>{label}</AppText>
    {children}
  </View>
);

/** Developer tools (mock data only). Only reachable when APP_ENV !== 'production'. */
export function DevMenuScreen({ onBack, onOpenGallery }: { onBack: () => void; onOpenGallery: () => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const userId = useSessionStore(s => s.userId);
  const flags = useDevFlags();
  const [, bump] = useState(0);
  const users = mockDb.collection('users').all();
  const me = users.find(u => u.id === userId);

  const switchTo = async (id: string) => {
    await switchUser(id);
    bump(n => n + 1);
  };
  const reset = async () => {
    await mockDb.resetDatabase();
    await mockDb.init(seedDatabase);
    qc.clear();
    toast.success(t('dev.resetDone'));
    bump(n => n + 1);
  };
  const exportDb = async () => {
    const path = await saveTextFile(mockDb.exportDatabase(), 'kcm-mock-db.json');
    await shareFile(path, 'application/json', 'KCM mock DB');
  };

  return (
    <ScreenContainer title={t('dev.title')} onBack={onBack}>
      <Card>
        <KeyValueRow label={t('dev.user')} value={me ? `${me.name} (${me.roles.join(', ')})` : '-'} />
      </Card>
      <Spacer />
      <AppText variant="h3">{t('dev.switchUser')}</AppText>
      {users.map(u => (
        <Button key={u.id} title={`${u.name} · ${u.roles.join(', ')}`} variant={u.id === userId ? 'primary' : 'secondary'} fullWidth onPress={() => switchTo(u.id)} />
      ))}
      <Spacer />
      <Row label={t('dev.errors')}>
        <Switch accessibilityLabel={t('dev.errors')} value={flags.mockErrorRate > 0} onValueChange={v => flags.setErrorRate(v ? 0.2 : 0)} />
      </Row>
      <Row label={t('dev.offline')}>
        <Switch accessibilityLabel={t('dev.offline')} value={flags.offline} onValueChange={flags.setOffline} />
      </Row>
      <Spacer />
      <AppText variant="h3">{t('dev.tele.title')}</AppText>
      <Row label={t('dev.tele.fast')}>
        <Switch accessibilityLabel={t('dev.tele.fast')} value={simSettings.speed > 1} onValueChange={v => { simSettings.speed = v ? 10 : 1; bump(n => n + 1); }} />
      </Row>
      <Row label={t('dev.tele.pause')}>
        <Switch accessibilityLabel={t('dev.tele.pause')} value={simSettings.paused} onValueChange={v => { simSettings.paused = v; bump(n => n + 1); }} />
      </Row>
      <Button title={t('dev.tele.tick')} variant="secondary" fullWidth onPress={() => { getSimulator()?.tick(); qc.invalidateQueries(); }} />
      <Button title={t('dev.tele.jump')} variant="secondary" fullWidth onPress={() => { setSimTime(at('19:00')); qc.invalidateQueries(); }} />
      <Button title={t('dev.tele.now')} variant="secondary" fullWidth onPress={() => { resetClock(); qc.invalidateQueries(); }} />
      <Spacer />
      <Button title={t('dev.reset')} variant="secondary" fullWidth onPress={reset} />
      <Button title={t('dev.export')} variant="secondary" fullWidth onPress={exportDb} />
      <Button title={t('dev.gallery')} leftIcon="palette" variant="secondary" fullWidth onPress={onOpenGallery} />
    </ScreenContainer>
  );
}
