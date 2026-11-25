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

interface HomestaysSearchBarProps {
  form: Form;
  cityList: string[];
  loading: boolean;
  onChange: (patch: Partial<Form>) => void;
  onSearch: () => void;
  onOpenCalendar: () => void;
  onOpenStepper: (k: StepperKey) => void;
  onOpenPax?: () => void;
}

export const HomestaysSearchBar = memo(function HomestaysSearchBar({
  form,
  cityList,
  loading,
  onChange,
  onSearch,
  onOpenCalendar,
  onOpenStepper,
  onOpenPax,
}: HomestaysSearchBarProps) {
  const [focused, setFocused] = useState<string | null>(null);

  const focus = (k: string) => setFocused(k);
  const blur = (k: string) =>
    setTimeout(() => setFocused(f => (f === k ? null : f)), 150);

  return (
    <View style={styles.searchCard}>
      <InputField
        icon="search-outline"
        label="Homestay or destination"
        placeholder="Where would you like to stay?"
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

      <PickerField
        icon="people-outline"
        label="Guests & Rooms"
        value={
          form.hotelRooms && form.hotelRooms.length > 1
            ? `${form.guests} Guests · ${form.hotelRooms.length} Rooms`
            : `${form.guests || 2} ${form.guests === 1 ? 'Guest' : 'Guests'}`
        }
        onPress={onOpenPax || (() => onOpenStepper('guests'))}
      />

      <PrimaryButton
        label="Search homestays"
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

