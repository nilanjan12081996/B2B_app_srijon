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

interface ActivitySearchBarProps {
  form: Form;
  suggestions: string[];
  loading: boolean;
  onChange: (patch: Partial<Form>) => void;
  onSearch: () => void;
  onOpenCalendar: () => void;
  onOpenStepper: (k: StepperKey) => void;
}

export const ActivitySearchBar = memo(function ActivitySearchBar({
  form,
  suggestions,
  loading,
  onChange,
  onSearch,
  onOpenCalendar,
  onOpenStepper,
}: ActivitySearchBarProps) {
  const [focused, setFocused] = useState<string | null>(null);

  const focus = (k: string) => setFocused(k);
  const blur = (k: string) =>
    setTimeout(() => setFocused(f => (f === k ? null : f)), 150);

  return (
    <View style={styles.searchCard}>
      <InputField
        icon="search-outline"
        label="Activity or destination"
        placeholder="Search experiences"
        value={form.destination}
        onChangeText={t => onChange({ destination: t })}
        onFocus={() => focus('destination')}
        onBlur={() => blur('destination')}
      />

      {focused === 'destination' && (
        <Suggestions
          query={form.destination}
          suggestions={suggestions}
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
          label="From date"
          value={fmtDate(form.checkIn)}
          onPress={onOpenCalendar}
        />
        <PickerField
          style={{ flex: 1 }}
          icon="calendar-outline"
          label="To date"
          value={fmtDate(form.checkOut)}
          onPress={onOpenCalendar}
        />
      </View>

      <PickerField
        icon="people-outline"
        label="Guests"
        value={plural(form.guests, 'guest', 'guests')}
        onPress={() => onOpenStepper('guests')}
      />

      <PrimaryButton
        label="Search activities"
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

