import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { BottomSheet, PrimaryButton } from '../components/FieldComponents';
import { C } from '../components/theme';
import { StepperKey } from '../components/types';

export const STEPPERS: Record<
  StepperKey,
  { title: string; one: string; many: string; min: number; max: number }
> = {
  guests: { title: 'Guests', one: 'guest', many: 'guests', min: 1, max: 20 },
  rooms: { title: 'Rooms', one: 'room', many: 'rooms', min: 1, max: 10 },
  travellers: {
    title: 'Travellers',
    one: 'adult',
    many: 'adults',
    min: 1,
    max: 9,
  },
};

export const StepperSheet = ({
  visible,
  kind,
  value,
  onChange,
  onClose,
}: {
  visible: boolean;
  kind: StepperKey;
  value: number;
  onChange: (n: number) => void;
  onClose: () => void;
}) => {
  const cfg = STEPPERS[kind] || STEPPERS.guests;
  return (
    <BottomSheet visible={visible} onClose={onClose} title={cfg.title}>
      <View style={styles.stepperRow}>
        <TouchableOpacity
          disabled={value <= cfg.min}
          onPress={() => onChange(value - 1)}
          style={[styles.stepBtn, value <= cfg.min && { opacity: 0.35 }]}
        >
          <Feather name="minus" size={20} color={C.primary} />
        </TouchableOpacity>
        <View style={{ alignItems: 'center', minWidth: 120 }}>
          <Text style={styles.stepValue}>{value}</Text>
          <Text style={styles.stepUnit}>
            {value === 1 ? cfg.one : cfg.many}
          </Text>
        </View>
        <TouchableOpacity
          disabled={value >= cfg.max}
          onPress={() => onChange(value + 1)}
          style={[styles.stepBtn, value >= cfg.max && { opacity: 0.35 }]}
        >
          <Feather name="plus" size={20} color={C.primary} />
        </TouchableOpacity>
      </View>
      <PrimaryButton label="Done" icon="check" onPress={onClose} />
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    paddingVertical: 26,
  },
  stepBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: { fontSize: 44, fontWeight: '300', color: C.text },
  stepUnit: { fontSize: 13, color: C.muted, marginTop: 2 },
});

