import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { EntryForm } from '@/components/EntryForm';

export default function NewEntryModal() {
  const params = useLocalSearchParams<{ date?: string }>();
  return (
    <EntryForm
      initialDate={typeof params.date === 'string' ? params.date : undefined}
    />
  );
}
