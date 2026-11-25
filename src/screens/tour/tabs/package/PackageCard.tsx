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
import { inr } from '../../components/helpers';
import { RemoteImage } from '../../components/RemoteImage';
import { C, shadow } from '../../components/theme';
import { Listing } from '../../components/types';

export const PackageCard = memo(function PackageCard({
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
  return (
    <Pressable onPress={() => onView(item)} style={styles.card}>
      <RemoteImage uri={item.image} seed={item.id} style={styles.cardImage}>
        {item.meta ? (
          <View style={styles.durationBadge}>
            <Text style={styles.durationBadgeText}>{item.meta}</Text>
          </View>
        ) : null}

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
        <View style={styles.chip}>
          <Text style={styles.chipText}>{item.chip || 'Package tour'}</Text>
        </View>

        <Text style={styles.cardTitle}>{item.title}</Text>

        {item.meta ? <Text style={styles.cardMeta}>{item.meta}</Text> : null}
        {item.detail ? (
          <Text style={styles.cardDetail} numberOfLines={2}>
            {item.detail}
          </Text>
        ) : null}

        <View style={styles.divider} />

        <View style={styles.priceRow}>
          <View>
            <Text style={styles.priceLabel}>Starting from</Text>
            <Text style={styles.priceValue}>
              {inr(item.price ?? 0)}
            </Text>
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
  durationBadge: {
    position: 'absolute',
    left: 12,
    top: 12,
    backgroundColor: 'rgba(0,0,0,0.60)',
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  durationBadgeText: { color: '#fff', fontSize: 11.5, fontWeight: '700' },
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
  chip: {
    alignSelf: 'flex-start',
    backgroundColor: C.primarySoft,
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 10,
  },
  chipText: { fontSize: 11.5, fontWeight: '700', color: C.primary },
  cardTitle: { fontSize: 18, color: C.text, fontWeight: '700', lineHeight: 24 },
  cardMeta: { fontSize: 13, color: C.muted, marginTop: 6, lineHeight: 18 },
  cardDetail: {
    fontSize: 12.5,
    color: C.textSoft,
    marginTop: 6,
    lineHeight: 18,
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
