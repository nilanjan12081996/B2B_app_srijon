import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { AppIcon } from './AppIcon';
import { clamp } from './helpers';
import { C, shadow } from './theme';
import { TabDef, TabKey } from './types';

export const TABS: TabDef[] = [
  { key: 'package', label: 'Package Tour', lib: 'mci', icon: 'palm-tree' },
  {
    key: 'hotels',
    label: 'Hotels',
    lib: 'mci',
    icon: 'office-building-outline',
  },
  { key: 'homestays', label: 'Homestays', lib: 'ion', icon: 'home-outline' },
  { key: 'cars', label: 'Cars', lib: 'ion', icon: 'car-outline' },
  { key: 'buses', label: 'Buses', lib: 'ion', icon: 'bus-outline' },
  { key: 'activity', label: 'Activity', lib: 'mci', icon: 'shoe-print' },
  {
    key: 'trains',
    label: 'Trains',
    lib: 'ion',
    icon: 'train-outline',
    comingSoon: true,
  },
  {
    key: 'flight',
    label: 'Flight',
    lib: 'ion',
    icon: 'airplane-outline',
    comingSoon: true,
  },
];

export interface TabBarHandle {
  scrollPage: (dir: 1 | -1) => void;
}

export const TabBar = forwardRef<
  TabBarHandle,
  {
    active: TabKey;
    onSelect: (k: TabKey) => void;
    onEdge?: (e: { start: boolean; end: boolean }) => void;
  }
>(function TabBar({ active, onSelect, onEdge }, ref) {
  const { width } = useWindowDimensions();
  const tabW = Math.max(76, Math.round(width / 4.6));
  const total = tabW * TABS.length;
  const maxX = Math.max(0, total - width);
  const idx = TABS.findIndex(t => t.key === active);

  const scrollRef = useRef<any>(null);
  const xRef = useRef(0);
  const indicator = useRef(
    new Animated.Value(idx * tabW + (tabW - 32) / 2),
  ).current;
  const [edge, setEdge] = useState({ start: true, end: false });
  const edgeRef = useRef(edge);

  const report = useCallback(
    (x: number) => {
      const next = { start: x <= 4, end: x >= maxX - 4 };
      if (
        next.start !== edgeRef.current.start ||
        next.end !== edgeRef.current.end
      ) {
        edgeRef.current = next;
        setEdge(next);
        onEdge?.(next);
      }
    },
    [maxX, onEdge],
  );

  useEffect(() => {
    Animated.spring(indicator, {
      toValue: idx * tabW + (tabW - 32) / 2,
      friction: 8,
      tension: 70,
      useNativeDriver: true,
    }).start();
    scrollRef.current?.scrollTo({
      x: clamp(idx * tabW - (width - tabW) / 2, 0, maxX),
      animated: true,
    });
  }, [idx, tabW, width, maxX, indicator]);

  useEffect(() => {
    report(xRef.current);
  }, [report]);

  const scrollPage = useCallback(
    (dir: 1 | -1) => {
      const nextX = clamp(xRef.current + dir * tabW * 2.5, 0, maxX);
      xRef.current = nextX;
      report(nextX);
      scrollRef.current?.scrollTo({
        x: nextX,
        animated: true,
      });
    },
    [tabW, maxX, report],
  );

  useImperativeHandle(
    ref,
    () => ({
      scrollPage,
    }),
    [scrollPage],
  );

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    xRef.current = e.nativeEvent.contentOffset.x;
    report(xRef.current);
  };

  return (
    <View style={styles.tabBarWrap}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        decelerationRate="fast"
      >
        <View style={{ width: total, flexDirection: 'row' }}>
          {TABS.map(t => {
            const on = t.key === active;
            return (
              <TouchableOpacity
                key={t.key}
                activeOpacity={0.7}
                onPress={() => onSelect(t.key)}
                style={[styles.tabItem, { width: tabW }]}
              >
                <AppIcon
                  lib={t.lib}
                  name={t.icon}
                  size={24}
                  color={on ? C.primary : C.muted}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.tabLabel,
                    on && { color: C.primary, fontWeight: '700' },
                  ]}
                >
                  {t.label}
                </Text>
                {t.comingSoon ? (
                  <Text style={styles.tabSoon}>Coming soon</Text>
                ) : null}
              </TouchableOpacity>
            );
          })}
          <Animated.View
            style={[
              styles.tabIndicator,
              { transform: [{ translateX: indicator }] },
            ]}
          />
        </View>
      </ScrollView>

      <TouchableOpacity
        activeOpacity={0.8}
        disabled={edge.start}
        hitSlop={8}
        onPress={() => scrollPage(-1)}
        style={[styles.arrowBtn, { left: 10 }, edge.start && { opacity: 0.35 }]}
      >
        <Feather name="arrow-left" size={16} color={C.primary} />
      </TouchableOpacity>
      <TouchableOpacity
        activeOpacity={0.8}
        disabled={edge.end}
        hitSlop={8}
        onPress={() => scrollPage(1)}
        style={[styles.arrowBtn, { right: 10 }, edge.end && { opacity: 0.35 }]}
      >
        <Feather name="arrow-right" size={16} color={C.primary} />
      </TouchableOpacity>
    </View>
  );
});

const styles = StyleSheet.create({
  tabBarWrap: { backgroundColor: C.header, paddingBottom: 6 },
  tabItem: { height: 80, alignItems: 'center', paddingTop: 14 },
  tabLabel: { fontSize: 12.5, color: C.muted, marginTop: 8, fontWeight: '500' },
  tabSoon: { fontSize: 9.5, color: C.primary, marginTop: 4 },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 32,
    height: 3,
    borderRadius: 2,
    backgroundColor: C.primary,
  },
  arrowBtn: {
    position: 'absolute',
    top: 14,
    zIndex: 20,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: C.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
    elevation: 4,
  },
});
