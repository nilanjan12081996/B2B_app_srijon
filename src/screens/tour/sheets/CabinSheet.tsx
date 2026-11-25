import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { BottomSheet } from '../components/FieldComponents';
import { C } from '../components/theme';

export const CABINS = ['Economy', 'Premium Economy', 'Business', 'First'];

export const CabinSheet = ({
  visible,
  value,
  onSelect,
  onClose,
}: {
  visible: boolean;
  value: string;
  onSelect: (c: string) => void;
  onClose: () => void;
}) => (
  <BottomSheet visible={visible} onClose={onClose} title="Cabin class">
    {CABINS.map(c => {
      const on = c === value;
      return (
        <TouchableOpacity
          key={c}
          style={[
            styles.optionRow,
            on && { backgroundColor: C.primarySoft, borderColor: C.primary },
          ]}
          onPress={() => {
            onSelect(c);
            onClose();
          }}
        >
          <MaterialCommunityIcons
            name="sofa-outline"
            size={20}
            color={C.primary}
          />
          <Text
            style={[
              styles.optionText,
              on && { color: C.primary, fontWeight: '700' },
            ]}
          >
            {c}
          </Text>
          {on && <Feather name="check" size={18} color={C.primary} />}
        </TouchableOpacity>
      );
    })}
  </BottomSheet>
);

const styles = StyleSheet.create({
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.field,
    marginBottom: 10,
  },
  optionText: { flex: 1, fontSize: 15, color: C.text },
});

