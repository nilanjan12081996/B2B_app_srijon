import React, { useRef } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { BottomSheet, PrimaryButton } from '../components/FieldComponents';
import { inr } from '../components/helpers';
import { RemoteImage } from '../components/RemoteImage';
import { C } from '../components/theme';
import { Listing, TabKey } from '../components/types';

export const INCLUSIONS: Partial<Record<TabKey, string[]>> = {
  package: [
    'Hotel stay with breakfast',
    'Private cab for sightseeing',
    'Driver, fuel & tolls',
    '24×7 trip assistance',
  ],
  hotels: [
    'Free Wi-Fi',
    'Room service',
    'Hot water & heating',
    'Free cancellation*',
  ],
  homestays: [
    'Home-cooked meals',
    'Local host guidance',
    'Free parking',
    'Warm bedding',
  ],
  cars: [
    'Experienced local driver',
    'Fuel & tolls included',
    'Air-conditioned cab',
    'Clean & sanitised',
  ],
  buses: [
    'Confirmed seat allocation',
    'AC / Luxury coach comfort',
    'Experienced highway driver',
    'Luggage space & 24×7 support',
  ],
  activity: [
    'Local guide',
    'Pick-up & drop',
    'Entry permits assistance',
    'Photo stops',
  ],
};

export const DetailSheet = ({
  item,
  fav,
  onToggleFav,
  onClose,
  onEnquire,
}: {
  item: Listing | null;
  fav: boolean;
  onToggleFav: (l: Listing) => void;
  onClose: () => void;
  onEnquire: (l: Listing) => void;
}) => {
  const last = useRef<Listing | null>(item);
  if (item) last.current = item;
  const it = last.current;
  return (
    <BottomSheet visible={!!item} onClose={onClose}>
      {it && (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={{ maxHeight: 520 }}
          >
            <RemoteImage uri={it.image} seed={it.id} style={styles.detailImage}>
              <TouchableOpacity
                style={styles.heartBtn}
                onPress={() => onToggleFav(it)}
                hitSlop={8}
              >
                <Ionicons
                  name={fav ? 'heart' : 'heart-outline'}
                  size={18}
                  color={fav ? C.danger : '#fff'}
                />
              </TouchableOpacity>
            </RemoteImage>
            <View style={[styles.chip, { marginTop: 14 }]}>
              <Text style={styles.chipText}>{it.chip}</Text>
            </View>
            <Text style={[styles.cardTitle, { fontSize: 22 }]}>{it.title}</Text>
            {it.meta ? <Text style={styles.cardMeta}>{it.meta}</Text> : null}
            {it.detail ? (
              <Text style={styles.cardDetail}>{it.detail}</Text>
            ) : null}
            <Text style={styles.sheetSection}>What’s included</Text>
            {(INCLUSIONS[it.tab] ?? []).map(x => (
              <View key={x} style={styles.incRow}>
                <View style={styles.incIcon}>
                  <Feather name="check" size={12} color={C.primary} />
                </View>
                <Text style={styles.incText}>{x}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={styles.detailFooter}>
            <View>
              <Text style={styles.priceLabel}>Starting from</Text>
              <Text style={styles.priceValue}>
                {inr(it.price ?? 0)}
              </Text>
            </View>
            <View style={{ flex: 1, marginLeft: 18 }}>
              <PrimaryButton
                label="Send enquiry"
                icon="send"
                onPress={() => onEnquire(it)}
              />
            </View>
          </View>
        </>
      )}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  detailImage: { height: 200, borderRadius: 16 },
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
  chip: {
    alignSelf: 'flex-start',
    backgroundColor: C.primarySoft,
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  chipText: { fontSize: 11.5, fontWeight: '700', color: C.primary },
  cardTitle: { fontSize: 19, color: C.text, fontWeight: '700', lineHeight: 26 },
  cardMeta: { fontSize: 13.5, color: C.muted, marginTop: 6, lineHeight: 19 },
  cardDetail: {
    fontSize: 13.5,
    color: C.textSoft,
    marginTop: 8,
    lineHeight: 20,
  },
  sheetSection: {
    fontSize: 13,
    fontWeight: '700',
    color: C.muted,
    marginTop: 16,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  incRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  incIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  incText: { fontSize: 14, color: C.textSoft },
  detailFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 14,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: C.borderSoft,
  },
  priceLabel: { fontSize: 11.5, color: C.muted },
  priceValue: {
    fontSize: 22,
    fontWeight: '800',
    color: C.primary,
    marginTop: 2,
  },
});

