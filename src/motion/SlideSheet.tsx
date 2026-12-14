import React, { useEffect } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { springs, useMotionEnabled } from './springs';
import { useAppTheme } from '@/theme/ThemeProvider';

interface SlideSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export function SlideSheet({ visible, onClose, children }: SlideSheetProps) {
  const { colors } = useAppTheme();
  const { enabled } = useMotionEnabled();

  const translateY = useSharedValue(enabled ? 420 : 0);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(translateY);
    cancelAnimation(backdropOpacity);
    if (visible) {
      if (enabled) {
        translateY.set(420);
        translateY.set(withSpring(0, springs.snappy));
        backdropOpacity.set(withTiming(1, { duration: 180 }));
      } else {
        translateY.set(0);
        backdropOpacity.set(1);
      }
    } else {
      translateY.set(enabled ? 420 : 0);
      backdropOpacity.set(0);
    }
  }, [visible, enabled, translateY, backdropOpacity]);

  const dismiss = () => {
    if (!enabled) {
      onClose();
      return;
    }
    backdropOpacity.set(withTiming(0, { duration: 140 }));
    translateY.set(
      withTiming(420, { duration: 160 }, () => {
        runOnJS(onClose)();
      })
    );
  };

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      if (!enabled) return;
      if (e.translationY > 0) {
        translateY.set(e.translationY);
      } else {
        translateY.set(e.translationY * 0.18);
      }
    })
    .onEnd((e) => {
      if (e.translationY > 90 || e.velocityY > 650) {
        runOnJS(dismiss)();
      } else if (enabled) {
        translateY.set(withSpring(0, springs.bouncy));
      } else {
        translateY.set(0);
      }
    });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const bgStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={dismiss}>
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[styles.backdrop, bgStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} />
        </Animated.View>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.kav}
          pointerEvents="box-none">
          <GestureDetector gesture={pan}>
            <Animated.View
              style={[
                styles.sheet,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
                sheetStyle,
              ]}>
              <View style={[styles.handle, { backgroundColor: colors.divider }]} />
              {children}
            </Animated.View>
          </GestureDetector>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(46, 22, 28, 0.42)',
  },
  kav: {
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 2.2,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 14,
  },
});
