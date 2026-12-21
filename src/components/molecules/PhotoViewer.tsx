import React from 'react';
import { Image, Modal, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { IconButton } from '../atoms/IconButton';

export interface PhotoViewerProps { uri?: string; visible: boolean; onClose: () => void }

const useStyles = makeStyles(t => ({
  fill: { flex: 1, backgroundColor: t.colors.black, justifyContent: 'center' },
  img: { width: '100%', height: '80%' },
  close: { position: 'absolute', top: 40, right: 8 },
}));

/** Full-screen photo. */
export function PhotoViewer({ uri, visible, onClose }: PhotoViewerProps) {
  const s = useStyles();
  const { t } = useTranslation();
  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={s.fill}>
        {uri ? <Image source={{ uri }} style={s.img} resizeMode="contain" accessibilityIgnoresInvertColors /> : null}
        <View style={s.close}>
          <IconButton icon="close" color="white" accessibilityLabel={t('action.close')} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}
