import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { BottomSheet, PrimaryButton } from '../components/FieldComponents';
import { C } from '../components/theme';
import { Filters, SortKey } from '../components/types';

export const SORTS: { key: SortKey; label: string; icon: string }[] = [
  { key: 'recommended', label: 'Recommended', icon: 'sparkles-outline' },
  { key: 'low', label: 'Price: Low to High', icon: 'trending-down-outline' },
  { key: 'high', label: 'Price: High to Low', icon: 'trending-up-outline' },
];

export const FilterSheet = ({
  visible,
  filters,
  favCount,
  onChange,
  onClose,
}: {
  visible: boolean;
  filters: Filters;
  favCount: number;
  onChange: (p: Partial<Filters>) => void;
  onClose: () => void;
}) => (
  <BottomSheet visible={visible} onClose={onClose} title="Sort & filter">
    <Text style={styles.sheetSection}>Sort by</Text>
    {SORTS.map(s => {
      const on = filters.sort === s.key;
      return (
        <TouchableOpacity
          key={s.key}
          style={[
            styles.optionRow,
            on && { backgroundColor: C.primarySoft, borderColor: C.primary },
          ]}
          onPress={() => onChange({ sort: s.key })}
        >
          <Ionicons name={s.icon as any} size={20} color={C.primary} />
          <Text
            style={[
              styles.optionText,
              on && { color: C.primary, fontWeight: '700' },
            ]}
          >
            {s.label}
          </Text>
          {on && <Feather name="check" size={18} color={C.primary} />}
        </TouchableOpacity>
      );
    })}
    <Text style={styles.sheetSection}>Show</Text>
    <TouchableOpacity
      style={[
        styles.optionRow,
        filters.favOnly && {
          backgroundColor: C.primarySoft,
          borderColor: C.primary,
        },
      ]}
      onPress={() => onChange({ favOnly: !filters.favOnly })}
    >
      <Ionicons name="heart-outline" size={20} color={C.primary} />
      <Text
        style={[
          styles.optionText,
          filters.favOnly && { color: C.primary, fontWeight: '700' },
        ]}
      >
        Saved only ({favCount})
      </Text>
      {filters.favOnly && <Feather name="check" size={18} color={C.primary} />}
    </TouchableOpacity>
    <View style={{ flexDirection: 'row', marginTop: 8 }}>
      <TouchableOpacity
        style={[styles.ctaBtn, { flex: 1, marginRight: 10, marginTop: 0 }]}
        onPress={() => onChange({ sort: 'recommended', favOnly: false })}
      >
        <Text style={styles.ctaText}>Reset</Text>
      </TouchableOpacity>
      <View style={{ flex: 1.4 }}>
        <PrimaryButton label="Show results" icon="check" onPress={onClose} />
      </View>
    </View>
  </BottomSheet>
);

const styles = StyleSheet.create({
  sheetSection: {
    fontSize: 13,
    fontWeight: '700',
    color: C.muted,
    marginTop: 16,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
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
  ctaBtn: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.primarySoft,
    borderRadius: 14,
    height: 50,
  },
  ctaText: { fontSize: 15, fontWeight: '700', color: C.primary },
});

