import React, { memo, useCallback } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { EmptyState } from '../../components/EmptyState';
import { C } from '../../components/theme';
import { Form } from '../../components/types';
import { TrainsSearchBar } from './TrainsSearchBar';

interface TrainsTabProps {
  form: Form;
  onUpdateForm: (patch: Partial<Form>) => void;
  onOpenCalendar: () => void;
}

export const TrainsTab = memo(function TrainsTab({
  form,
  onUpdateForm,
  onOpenCalendar,
}: TrainsTabProps) {
  const stations = [
    'Howrah (HWH)',
    'Sealdah (SDAH)',
    'New Jalpaiguri (NJP)',
    'Siliguri Junction (SGUJ)',
    'Guwahati (GHY)',
    'New Delhi (NDLS)',
  ];

  const handleSearch = useCallback(() => {
    Alert.alert(
      'Coming Soon',
      'Train ticket booking will be available shortly on Srijon B2B.',
      [{ text: 'OK' }]
    );
  }, []);

  return (
    <View style={styles.container}>
      <TrainsSearchBar
        form={form}
        stations={stations}
        onChange={onUpdateForm}
        onSearch={handleSearch}
        onOpenCalendar={onOpenCalendar}
      />

      <View style={styles.resultsHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.resultsTitle}>Train Bookings</Text>
          <Text style={styles.resultsSub}>
            IRCTC confirmed train tickets across India
          </Text>
        </View>
        <View style={styles.soonBadge}>
          <Text style={styles.soonText}>COMING SOON</Text>
        </View>
      </View>

      <EmptyState
        icon={{ lib: 'ion', name: 'train-outline' }}
        badge={{ lib: 'feather', name: 'clock' }}
        title="Trains Coming Soon"
        text="We are currently integrating IRCTC train ticketing services. This feature will be live in an upcoming update."
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: { marginTop: 4 },
  resultsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 24,
    marginBottom: 14,
  },
  resultsTitle: { fontSize: 24, color: C.text, fontWeight: '700' },
  resultsSub: { fontSize: 13, color: C.muted, marginTop: 4 },
  soonBadge: {
    backgroundColor: C.primaryTint,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  soonText: {
    fontSize: 11,
    fontWeight: '700',
    color: C.primary,
  },
});

