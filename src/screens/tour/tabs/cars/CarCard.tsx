import React, { memo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { inr } from '../../components/helpers';
import { RemoteImage } from '../../components/RemoteImage';
import { C, shadow } from '../../components/theme';
import { Listing } from '../../components/types';

export const CarCard = memo(function CarCard({
  item,
  fav,
  onToggleFav,
  onView,
}: {
  item: Listing;
  fav: boolean;
  onToggleFav: (l: Listing) => void;
  onView: (l: Listing) => void;
}) {
  const raw = item.raw || {};
  const isAc = raw.isAC === 'Y' || raw.isAC === 'B';
  const acLabel = isAc ? 'AC' : 'Non-AC';
  const seats = raw.noOfseat ? String(raw.noOfseat) : 'N/A';
  const fuel = raw.fuelType ? String(raw.fuelType).trim() : 'N/A';

  const routeBadgeText =
    raw.departure && raw.destination
      ? `${raw.departure} to ${raw.destination}`
      : raw.departure || raw.destination || item.chip || 'Car journey';

  return (
    <Pressable onPress={() => onView(item)} style={styles.card}>
      <RemoteImage uri={item.image} seed={item.id} style={styles.cardImage}>
        {/* Route Badge */}
        <View style={styles.routeBadge}>
          <Text style={styles.routeBadgeText} numberOfLines={1}>
            {routeBadgeText}
          </Text>
        </View>

        {/* AC / Non-AC Badge */}
        <View style={styles.acBadge}>
          <Ionicons
            name={isAc ? 'snow-outline' : 'car-outline'}
            size={12}
            color={C.primary}
          />
          <Text style={styles.acText}>{acLabel}</Text>
        </View>

        {/* Favorite Heart Button */}
        <TouchableOpacity
          style={styles.heartBtn}
          onPress={() => onToggleFav(item)}
          hitSlop={8}
          activeOpacity={0.8}
        >
          <Ionicons
            name={fav ? 'heart' : 'heart-outline'}
            size={18}
            color={fav ? C.danger : '#fff'}
          />
        </TouchableOpacity>
      </RemoteImage>

      <View style={styles.cardBody}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>

        {/* Specs Row: Seat, Fuel, AC */}
        <View style={styles.specsRow}>
          <View style={styles.specItem}>
            <Ionicons name="people-outline" size={14} color={C.muted} />
            <Text style={styles.specText}>Seat: {seats}</Text>
          </View>

          <View style={styles.specDot} />

          <View style={styles.specItem}>
            <MaterialCommunityIcons
              name="gas-station-outline"
              size={14}
              color={C.muted}
            />
            <Text style={styles.specText}>{fuel}</Text>
          </View>

          <View style={styles.specDot} />

          <View style={styles.specItem}>
            <Ionicons
              name={isAc ? 'snow-outline' : 'sunny-outline'}
              size={14}
              color={C.muted}
            />
            <Text style={styles.specText}>{acLabel}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.priceRow}>
          <View>
            <Text style={styles.priceLabel}>Starting from</Text>
            <Text style={styles.priceValue}>{inr(item.price ?? 0)}</Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onView(item)}
            style={styles.viewBtn}
          >
            <Text style={styles.viewBtnText}>View</Text>
            <Feather
              name="arrow-up-right"
              size={14}
              color={C.primary}
              style={{ marginLeft: 6 }}
            />
          </TouchableOpacity>
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 18,
    overflow: 'hidden',
    ...shadow,
  },
  cardImage: { height: 185, width: '100%' },
  routeBadge: {
    position: 'absolute',
    left: 12,
    top: 12,
    maxWidth: '72%',
    backgroundColor: 'rgba(0,0,0,0.62)',
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  routeBadgeText: { color: '#fff', fontSize: 11.5, fontWeight: '700' },
  acBadge: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 4,
  },
  acText: { color: C.text, fontSize: 11, fontWeight: '700' },
  heartBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(0,0,0,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: { padding: 16 },
  cardTitle: { fontSize: 18, color: C.text, fontWeight: '700', lineHeight: 24 },
  specsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginTop: 8,
    gap: 8,
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  specText: {
    fontSize: 12.5,
    color: C.muted,
    fontWeight: '500',
  },
  specDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: C.faint,
  },
  divider: {
    height: 1,
    backgroundColor: C.borderSoft,
    marginTop: 14,
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceLabel: { fontSize: 11, color: C.muted },
  priceValue: {
    fontSize: 22,
    fontWeight: '800',
    color: C.primary,
    marginTop: 2,
  },
  viewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.primarySoft,
    borderRadius: 12,
    height: 42,
    paddingHorizontal: 20,
  },
  viewBtnText: { fontSize: 14, fontWeight: '600', color: C.primary },
});

