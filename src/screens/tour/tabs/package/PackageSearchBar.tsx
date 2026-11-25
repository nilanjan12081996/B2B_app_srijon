import React, { memo, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import {
  InputField,
  PickerField,
  PrimaryButton,
  Suggestions,
} from '../../components/FieldComponents';
import { fmtDate, plural } from '../../components/helpers';
import { C, shadow } from '../../components/theme';
import { Form, StepperKey } from '../../components/types';

interface PackageSearchBarProps {
  form: Form;
  cityList: string[];
  loading: boolean;
  onChange: (patch: Partial<Form>) => void;
  onSearch: () => void;
  onOpenCalendar: () => void;
  onOpenStepper: (k: StepperKey) => void;
}

export const PackageSearchBar = memo(function PackageSearchBar({
  form,
  cityList,
  loading,
  onChange,
  onSearch,
  onOpenCalendar,
  onOpenStepper,
}: PackageSearchBarProps) {
  const [focused, setFocused] = useState<string | null>(null);

  const focus = (k: string) => setFocused(k);
  const blur = (k: string) =>
    setTimeout(() => setFocused(f => (f === k ? null : f)), 250);

  return (
    <View style={styles.searchCard}>
      <InputField
        icon="search-outline"
        label="Destination or City Name"
        placeholder="Where would you like to go?"
        value={form.destination}
        onChangeText={t => onChange({ destination: t })}
        onFocus={() => focus('destination')}
        onBlur={() => blur('destination')}
      />

      {focused === 'destination' && (
        <Suggestions
          query={form.destination}
          suggestions={cityList}
          onPick={p => {
            onChange({ destination: p });
            setFocused(null);
            Keyboard.dismiss();
          }}
        />
      )}

      <View style={styles.row}>
        <PickerField
          style={{ flex: 1 }}
          icon="calendar-outline"
          label="Check in"
          value={fmtDate(form.checkIn)}
          onPress={onOpenCalendar}
        />
        <PickerField
          style={{ flex: 1 }}
          icon="calendar-outline"
          label="Check out"
          value={fmtDate(form.checkOut)}
          onPress={onOpenCalendar}
        />
      </View>

      <View style={styles.row}>
        <PickerField
          style={{ flex: 1 }}
          icon="people-outline"
          label="Guests"
          value={plural(form.guests, 'guest', 'guests')}
          onPress={() => onOpenStepper('guests')}
        />
        <PickerField
          style={{ flex: 1 }}
          icon="bed-outline"
          label="Rooms"
          value={plural(form.rooms, 'room', 'rooms')}
          onPress={() => onOpenStepper('rooms')}
        />
      </View>

      <PrimaryButton
        label="Search package tours"
        onPress={onSearch}
        loading={loading}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  searchCard: {
    backgroundColor: '#fff',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 12,
    ...shadow,
  },
  row: { flexDirection: 'row', gap: 12 },
});

