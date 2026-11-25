import React, { memo, useState } from 'react';
import { Keyboard, StyleSheet, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  InputField,
  PickerField,
  PrimaryButton,
  Suggestions,
} from '../../components/FieldComponents';
import { fmtDate } from '../../components/helpers';
import { C, shadow } from '../../components/theme';
import { Form } from '../../components/types';

interface CarsSearchBarProps {
  form: Form;
  places: string[];
  loading: boolean;
  onChange: (patch: Partial<Form>) => void;
  onSearch: () => void;
  onOpenCalendar: () => void;
}

export const CarsSearchBar = memo(function CarsSearchBar({
  form,
  places,
  loading,
  onChange,
  onSearch,
  onOpenCalendar,
}: CarsSearchBarProps) {
  const [focused, setFocused] = useState<string | null>(null);

  const focus = (k: string) => setFocused(k);
  const blur = (k: string) =>
    setTimeout(() => setFocused(f => (f === k ? null : f)), 150);

  const swap = () => onChange({ from: form.to, to: form.from });

  return (
    <View style={styles.searchCard}>
      <View>
        <InputField
          icon="location-outline"
          label="From"
          placeholder="Starting location"
          value={form.from}
          onChangeText={t => onChange({ from: t })}
          onFocus={() => focus('from')}
          onBlur={() => blur('from')}
        />
        {focused === 'from' && (
          <Suggestions
            query={form.from}
            suggestions={places}
            onPick={p => {
              onChange({ from: p });
              setFocused(null);
              Keyboard.dismiss();
            }}
          />
        )}

        {/* Swap button anchored cleanly between From & To without colliding with clear button */}
        <View style={styles.swapAnchor}>
          <TouchableOpacity
            style={styles.swapBtn}
            onPress={swap}
            activeOpacity={0.8}
          >
            <Ionicons name="swap-vertical" size={18} color={C.primary} />
          </TouchableOpacity>
        </View>

        <InputField
          icon="navigate-outline"
          label="To"
          placeholder="Destination location"
          value={form.to}
          onChangeText={t => onChange({ to: t })}
          onFocus={() => focus('to')}
          onBlur={() => blur('to')}
        />
        {focused === 'to' && (
          <Suggestions
            query={form.to}
            suggestions={places}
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
        label="Date of journey"
        value={fmtDate(form.date)}
        onPress={onOpenCalendar}
      />

      <PrimaryButton
        label="Search cars"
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
  swapAnchor: {
    height: 12,
    position: 'relative',
    zIndex: 10,
  },
  swapBtn: {
    position: 'absolute',
    right: 40,
    top: -11,
    zIndex: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
    elevation: 4,
  },
});
