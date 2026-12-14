import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { EntryForm } from '@/components/EntryForm';

export default function NewEntryModal() {
  const params = useLocalSearchParams<{ date?: string; mode?: string }>();
  const initialMode = params.mode === 'burn' ? 'burn' : 'intake';
  return (
    <EntryForm
      initialDate={typeof params.date === 'string' ? params.date : undefined}
      initialMode={initialMode}
    />
  );
}
