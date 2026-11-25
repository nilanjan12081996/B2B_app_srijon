import React, { memo, useCallback } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { EmptyState } from '../../components/EmptyState';
import { C } from '../../components/theme';
import { Form, StepperKey } from '../../components/types';
import { FlightSearchBar } from './FlightSearchBar';

interface FlightTabProps {
  form: Form;
  onUpdateForm: (patch: Partial<Form>) => void;
  onOpenCalendar: () => void;
  onOpenStepper: (k: StepperKey) => void;
  onOpenCabin: () => void;
}

export const FlightTab = memo(function FlightTab({
  form,
  onUpdateForm,
  onOpenCalendar,
  onOpenStepper,
  onOpenCabin,
}: FlightTabProps) {
  const airports = [
    'CCU - Netaji Subhash Chandra Bose Intl, Kolkata',
    'IXB - Bagdogra Airport, Siliguri',
    'DEL - Indira Gandhi Intl, New Delhi',
    'BOM - Chhatrapati Shivaji Maharaj Intl, Mumbai',
    'BLR - Kempegowda Intl, Bengaluru',
    'GAU - Lokpriya Gopinath Bordoloi Intl, Guwahati',
    'PKY - Pakyong Airport, Gangtok',
  ];

  const handleSearch = useCallback(() => {
    Alert.alert(
      'Coming Soon',
      'Flight ticket booking will be available shortly on Srijon B2B.',
      [{ text: 'OK' }]
    );
  }, []);

  return (
    <View style={styles.container}>
      <FlightSearchBar
        form={form}
        airports={airports}
        onChange={onUpdateForm}
        onSearch={handleSearch}
        onOpenCalendar={onOpenCalendar}
        onOpenStepper={onOpenStepper}
        onOpenCabin={onOpenCabin}
      />

      <View style={styles.resultsHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.resultsTitle}>Flight Bookings</Text>
          <Text style={styles.resultsSub}>
            Domestic & International best airfares
          </Text>
        </View>
        <View style={styles.soonBadge}>
          <Text style={styles.soonText}>COMING SOON</Text>
        </View>
      </View>

      <EmptyState
        icon={{ lib: 'ion', name: 'airplane-outline' }}
        badge={{ lib: 'feather', name: 'clock' }}
        title="Flights Coming Soon"
        text="Flight booking integration is under development. Get ready for exclusive B2B airfare deals soon."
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

