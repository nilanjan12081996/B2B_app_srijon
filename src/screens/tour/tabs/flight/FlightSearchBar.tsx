import React, { memo, useState } from 'react';
import { Keyboard, StyleSheet, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  InputField,
  PickerField,
  PrimaryButton,
  Suggestions,
} from '../../components/FieldComponents';
import { fmtDate, plural } from '../../components/helpers';
import { C, shadow } from '../../components/theme';
import { Form, StepperKey } from '../../components/types';

interface FlightSearchBarProps {
  form: Form;
  airports: string[];
  onChange: (patch: Partial<Form>) => void;
  onSearch: () => void;
  onOpenCalendar: () => void;
  onOpenStepper: (k: StepperKey) => void;
  onOpenCabin: () => void;
}

export const FlightSearchBar = memo(function FlightSearchBar({
  form,
  airports,
  onChange,
  onSearch,
  onOpenCalendar,
  onOpenStepper,
  onOpenCabin,
}: FlightSearchBarProps) {
  const [focused, setFocused] = useState<string | null>(null);

  const focus = (k: string) => setFocused(k);
  const blur = (k: string) =>
    setTimeout(() => setFocused(f => (f === k ? null : f)), 150);

  const swap = () => onChange({ from: form.to, to: form.from });

  return (
    <View style={styles.searchCard}>
      <View style={{ position: 'relative' }}>
        <InputField
          icon="airplane-outline"
          label="From City / Airport"
          placeholder="Origin airport"
          value={form.from}
          onChangeText={t => onChange({ from: t })}
          onFocus={() => focus('from')}
          onBlur={() => blur('from')}
        />
        {focused === 'from' && (
          <Suggestions
            query={form.from}
            suggestions={airports}
            onPick={p => {
              onChange({ from: p });
              setFocused(null);
              Keyboard.dismiss();
            }}
          />
        )}

        <TouchableOpacity
          style={styles.swapBtn}
          onPress={swap}
          activeOpacity={0.8}
        >
          <Ionicons name="swap-vertical" size={18} color={C.primary} />
        </TouchableOpacity>

        <View style={{ marginTop: 12 }}>
          <InputField
            icon="navigate-outline"
            label="To City / Airport"
            placeholder="Destination airport"
            value={form.to}
            onChangeText={t => onChange({ to: t })}
            onFocus={() => focus('to')}
            onBlur={() => blur('to')}
          />
        </View>
        {focused === 'to' && (
          <Suggestions
            query={form.to}
            suggestions={airports}
            onPick={p => {
              onChange({ to: p });
              setFocused(null);
              Keyboard.dismiss();
            }}
          />
        )}
      </View>

      <PickerField
        icon="calendar-outline"
        label="Departure Date"
        value={fmtDate(form.date)}
        onPress={onOpenCalendar}
      />

      <View style={styles.row}>
        <PickerField
          style={{ flex: 1 }}
          icon="people-outline"
          label="Travellers"
          value={plural(form.travellers, 'traveller', 'travellers')}
          onPress={() => onOpenStepper('travellers')}
        />
        <PickerField
          style={{ flex: 1 }}
          icon="ribbon-outline"
          label="Cabin Class"
          value={form.cabin}
          onPress={onOpenCabin}
        />
      </View>

      <PrimaryButton label="Search flights" onPress={onSearch} />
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
  swapBtn: {
    position: 'absolute',
    right: 14,
    top: 50,
    zIndex: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
  },
});

