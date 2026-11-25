import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { AppIcon } from './AppIcon';
import { C, shadow } from './theme';
import { IconLib } from './types';

export const EmptyState = ({
  icon,
  badge,
  pill,
  title,
  text,
  cta,
  onCta,
  secondary,
  onSecondary,
}: {
  icon: { lib: IconLib; name: string };
  badge: { lib: IconLib; name: string };
  pill?: string;
  title: string;
  text: string;
  cta?: string;
  onCta?: () => void;
  secondary?: string;
  onSecondary?: () => void;
}) => (
  <View style={styles.emptyWrap}>
    <View style={styles.emptyCircle}>
      <AppIcon lib={icon.lib} name={icon.name} size={58} color={C.primary} />
      <View style={styles.emptyBadge}>
        <AppIcon
          lib={badge.lib}
          name={badge.name}
          size={16}
          color={C.primary}
        />
      </View>
    </View>
    {pill ? (
      <View style={[styles.soonPill, { marginTop: 14 }]}>
        <Text style={styles.soonPillText}>{pill}</Text>
      </View>
    ) : null}
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptyText}>{text}</Text>
    {cta && onCta ? (
      <TouchableOpacity activeOpacity={0.8} onPress={onCta} style={styles.ctaBtn}>
        <Text style={styles.ctaText}>{cta}</Text>
        <Feather
          name="arrow-right"
          size={16}
          color={C.primary}
          style={{ marginLeft: 10 }}
        />
      </TouchableOpacity>
    ) : null}
    {secondary && onSecondary ? (
      <TouchableOpacity
        onPress={onSecondary}
        style={{ marginTop: 14 }}
        hitSlop={8}
      >
        <Text style={styles.linkText}>{secondary}</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  emptyWrap: { alignItems: 'center', paddingTop: 40, paddingBottom: 20 },
  emptyCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FDE9DA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBadge: {
    position: 'absolute',
    right: -2,
    bottom: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  soonPill: {
    backgroundColor: C.primaryTint,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'center',
  },
  soonPillText: { fontSize: 11, fontWeight: '700', color: C.primary },
  emptyTitle: {
    fontSize: 22,
    color: C.text,
    marginTop: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: C.muted,
    textAlign: 'center',
    lineHeight: 22,
    marginTop: 10,
    paddingHorizontal: 16,
  },
  ctaBtn: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.primarySoft,
    borderRadius: 14,
    height: 50,
    marginTop: 20,
  },
  ctaText: { fontSize: 15, fontWeight: '700', color: C.primary },
  linkText: {
    fontSize: 13.5,
    color: C.primary,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
