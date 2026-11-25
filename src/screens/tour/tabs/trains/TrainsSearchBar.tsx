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

interface TrainsSearchBarProps {
  form: Form;
  stations: string[];
  onChange: (patch: Partial<Form>) => void;
  onSearch: () => void;
  onOpenCalendar: () => void;
}

export const TrainsSearchBar = memo(function TrainsSearchBar({
  form,
  stations,
  onChange,
  onSearch,
  onOpenCalendar,
}: TrainsSearchBarProps) {
  const [focused, setFocused] = useState<string | null>(null);

  const focus = (k: string) => setFocused(k);
  const blur = (k: string) =>
    setTimeout(() => setFocused(f => (f === k ? null : f)), 150);

  const swap = () => onChange({ from: form.to, to: form.from });

  return (
    <View style={styles.searchCard}>
      <View style={{ position: 'relative' }}>
        <InputField
          icon="train-outline"
          label="From Station"
          placeholder="Origin station"
          value={form.from}
          onChangeText={t => onChange({ from: t })}
          onFocus={() => focus('from')}
          onBlur={() => blur('from')}
        />
        {focused === 'from' && (
          <Suggestions
            query={form.from}
            suggestions={stations}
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
            label="To Station"
            placeholder="Destination station"
            value={form.to}
            onChangeText={t => onChange({ to: t })}
            onFocus={() => focus('to')}
            onBlur={() => blur('to')}
          />
        </View>
        {focused === 'to' && (
          <Suggestions
            query={form.to}
            suggestions={stations}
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

      <PrimaryButton label="Search trains" onPress={onSearch} />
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

