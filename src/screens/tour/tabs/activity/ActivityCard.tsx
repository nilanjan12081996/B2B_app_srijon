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

export const ActivityCard = memo(function ActivityCard({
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
  const ratingText = raw.rating ? String(raw.rating).trim() : 'N/A';

  return (
    <Pressable onPress={() => onView(item)} style={styles.card}>
      <RemoteImage uri={item.image} seed={item.id} style={styles.cardImage}>
        {/* Activity Type Badge */}
        {item.chip ? (
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText} numberOfLines={1}>
              {item.chip}
            </Text>
          </View>
        ) : null}

        {/* Rating Badge */}
        <View style={styles.starBadge}>
          <Ionicons name="star" size={12} color="#F59E0B" />
          <Text style={styles.starText}>{ratingText}</Text>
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

        {item.meta ? (
          <View style={styles.metaRow}>
            <Ionicons
              name="time-outline"
              size={14}
              color={C.muted}
              style={{ marginRight: 4, marginTop: 1 }}
            />
            <Text style={styles.cardMeta} numberOfLines={2}>
              {item.meta}
            </Text>
          </View>
        ) : null}

        {item.detail ? (
          <Text style={styles.cardDetail} numberOfLines={2}>
            {item.detail}
          </Text>
        ) : null}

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
  typeBadge: {
    position: 'absolute',
    left: 12,
    top: 12,
    maxWidth: '72%',
    backgroundColor: 'rgba(0,0,0,0.62)',
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  typeBadgeText: { color: '#fff', fontSize: 11.5, fontWeight: '700' },
  starBadge: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 3,
  },
  starText: { color: C.text, fontSize: 11, fontWeight: '700' },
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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 6,
  },
  cardMeta: {
    flex: 1,
    fontSize: 13,
    color: C.muted,
    lineHeight: 18,
  },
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

