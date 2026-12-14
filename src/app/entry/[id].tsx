import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { EntryForm } from '@/components/EntryForm';
import { PaperBackground } from '@/components/PaperBackground';
import { db } from '@/db';
import { useAppTheme } from '@/theme/ThemeProvider';
import type { FoodEntry } from '@/domain/types';

export default function EditEntryModal() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useAppTheme();
  const numericId = Number(id);
  const validId = Number.isFinite(numericId);
  const [entry, setEntry] = useState<FoodEntry | null>(null);
  const [loading, setLoading] = useState(validId);

  useEffect(() => {
    if (!validId) return;
    let active = true;
    db.getFoodEntryById(numericId)
      .then((res) => {
        if (active) setEntry(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [numericId, validId]);

  if (loading) {
    return (
      <PaperBackground variant="grid">
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.accentStrong} />
        </View>
      </PaperBackground>
    );
  }

  return <EntryForm existingEntry={entry} />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
