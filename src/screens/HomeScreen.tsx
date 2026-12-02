import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Alert,
  Animated,
  BackHandler,
  Easing,
  PanResponder,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useDispatch } from 'react-redux';
import { performLogout } from '../slice/authSlice';
import { fetchActivities, fetchBuses, fetchTransports } from '../slice/tourSlice';

// Components
import { Header } from './tour/components/Header';
import { TabBar } from './tour/components/TabBar';
import { BottomNavBar } from './tour/components/BottomNavBar';
import { makeDefaultForm } from './tour/components/helpers';
import { C, shadow } from './tour/components/theme';
import {
  Filters,
  Form,
  Listing,
  StepperKey,
  TABS,
  TabKey,
} from './tour/components/types';

// Sheets
import { CabinSheet } from './tour/sheets/CabinSheet';
import { CalendarSheet } from './tour/sheets/CalendarSheet';
import { DetailSheet } from './tour/sheets/DetailSheet';
import { FilterSheet } from './tour/sheets/FilterSheet';
import { MenuSheet } from './tour/sheets/MenuSheet';
import { navigate as rootNavigate } from '../utils/navigationRef';
import { PaxSheet } from './tour/sheets/PaxSheet';
import { StepperSheet } from './tour/sheets/StepperSheet';

// Modular Tabs
import { ActivityTab } from './tour/tabs/activity/ActivityTab';
import { BusesTab } from './tour/tabs/buses/BusesTab';
import { CarsTab } from './tour/tabs/cars/CarsTab';
import { FlightTab } from './tour/tabs/flight/FlightTab';
import { HomestaysTab } from './tour/tabs/homestays/HomestaysTab';
import { HotelsTab } from './tour/tabs/hotels/HotelsTab';
import { PackageTab } from './tour/tabs/package/PackageTab';
import { TrainsTab } from './tour/tabs/trains/TrainsTab';

export default function HomeScreen({ navigation, route }: any) {
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();

  // Tab State
  const [activeTab, setActiveTab] = useState<TabKey>('package');

  // Form states per tab
  const [forms, setForms] = useState<Record<TabKey, Form>>(() => ({
    package: makeDefaultForm(),
    hotels: makeDefaultForm(),
    homestays: makeDefaultForm(),
    cars: makeDefaultForm(),
    buses: makeDefaultForm(),
    activity: makeDefaultForm(),
    trains: makeDefaultForm(),
    flight: makeDefaultForm(),
  }));

  const updateForm = useCallback(
    (tab: TabKey, patch: Partial<Form>) => {
      setForms(prev => ({
        ...prev,
        [tab]: { ...prev[tab], ...patch },
      }));
    },
    []
  );

  const lastHandledSearchRef = useRef<number | string | null>(null);
  const [externalPackageSearch, setExternalPackageSearch] = useState<{
    query: string;
    ts: number;
  } | null>(null);
  const [externalHotelSearch, setExternalHotelSearch] = useState<{
    query: string;
    ts: number;
  } | null>(null);
  const [externalHomestaySearch, setExternalHomestaySearch] = useState<{
    query: string;
    ts: number;
  } | null>(null);

  // Tab switch via route params when no searchDestination is present
  useEffect(() => {
    const specifiedTab = route?.params?.targetTab || route?.params?.tab;
    if (
      specifiedTab &&
      specifiedTab !== activeTab &&
      TABS.some((t: any) => t.key === specifiedTab) &&
      !route?.params?.searchDestination
    ) {
      setActiveTab(specifiedTab as TabKey);
    }
  }, [route?.params?.targetTab, route?.params?.tab, activeTab, route?.params?.searchDestination]);

  useEffect(() => {
    const dest = route?.params?.searchDestination;
    const rawTs = route?.params?.searchTs;
    const targetTab: TabKey = (
      route?.params?.targetTab ||
      route?.params?.tab ||
      'package'
    ) as TabKey;

    const searchKey =
      typeof dest === 'string' && dest.trim()
        ? `${targetTab}__${dest.trim()}__${rawTs ?? ''}`
        : null;

    if (searchKey && searchKey !== lastHandledSearchRef.current) {
      lastHandledSearchRef.current = searchKey;
      const trimmed = dest.trim();
      const ts = typeof rawTs === 'number' ? rawTs : Date.now();

      setActiveTab(targetTab);
      setFilters(prev => (prev.favOnly ? { ...prev, favOnly: false } : prev));

      const patch: Partial<Form> = { destination: trimmed };
      if (route?.params?.from) patch.from = String(route.params.from).trim();
      if (route?.params?.to) patch.to = String(route.params.to).trim();
      if (route?.params?.checkIn) {
        try {
          const d = new Date(route.params.checkIn);
          if (!isNaN(d.getTime())) patch.checkIn = d;
        } catch (e) {}
      }
      if (route?.params?.checkOut) {
        try {
          const d = new Date(route.params.checkOut);
          if (!isNaN(d.getTime())) patch.checkOut = d;
        } catch (e) {}
      }
      if (route?.params?.guests != null) {
        const g = Number(route.params.guests);
        if (!isNaN(g) && g > 0) patch.guests = g;
      }
      if (route?.params?.hotelRooms && Array.isArray(route.params.hotelRooms)) {
        patch.hotelRooms = route.params.hotelRooms;
        patch.rooms = route.params.hotelRooms.length;
      }

      updateForm(targetTab, patch);

      if (targetTab === 'hotels') {
        setExternalHotelSearch({ query: trimmed, ts });
      } else if (targetTab === 'homestays') {
        setExternalHomestaySearch({ query: trimmed, ts });
      } else if (targetTab === 'activity') {
        dispatch(fetchActivities({ q: trimmed }) as any);
      } else if (targetTab === 'cars') {
        const f = patch.from || '';
        const t = patch.to || trimmed || '';
        dispatch(fetchTransports({ from: f, to: t, q: f || t }) as any);
      } else if (targetTab === 'buses') {
        const f = patch.from || '';
        const t = patch.to || trimmed || '';
        dispatch(fetchBuses({ from: f, to: t, q: f || t }) as any);
      } else {
        setExternalPackageSearch({ query: trimmed, ts });
      }

      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({ y: 0, animated: false });
      });
    }
  }, [
    route?.params?.searchDestination,
    route?.params?.from,
    route?.params?.to,
    route?.params?.searchTs,
    route?.params?.targetTab,
    route?.params?.tab,
    route?.params?.checkIn,
    route?.params?.checkOut,
    route?.params?.guests,
    route?.params?.hotelRooms,
    updateForm,
  ]);

  // Filters & Favorites
  const [filters, setFilters] = useState<Filters>({
    sort: 'recommended',
    favOnly: false,
  });
  const [favs, setFavs] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (route?.params?.favOnly !== undefined) {
      setFilters(prev => ({ ...prev, favOnly: !!route.params.favOnly }));
      if (route.params.favOnly) {
        requestAnimationFrame(() => {
          scrollRef.current?.scrollTo({ y: 0, animated: true });
        });
      }
    }
  }, [route?.params?.favOnly]);

  const toggleFav = useCallback((l: Listing) => {
    const key = `${l.tab}:${l.id}`;
    setFavs(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  // Sheets & Modals
  const [menuOpen, setMenuOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [stepperKind, setStepperKind] = useState<StepperKey | null>(null);
  const [cabinOpen, setCabinOpen] = useState(false);
  const [paxOpen, setPaxOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [detailItem, setDetailItem] = useState<Listing | null>(null);

  // Scroll View & Fab
  const scrollRef = useRef<any>(null);
  const [showFab, setShowFab] = useState(false);
  const fabAnim = useRef(new Animated.Value(0)).current;
  const [loadMoreTick, setLoadMoreTick] = useState(0);
  const lastLoadMoreRef = useRef(0);

  // Slide Animation for Tab Change
  const slideAnim = useRef(new Animated.Value(0)).current;

  const switchTab = useCallback(
    (nextTab: TabKey) => {
      if (nextTab === activeTab) return;
      Animated.sequence([
        Animated.timing(slideAnim, {
          toValue: 6,
          duration: 90,
          useNativeDriver: true,
          easing: Easing.out(Easing.quad),
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 160,
          useNativeDriver: true,
          easing: Easing.out(Easing.quad),
        }),
      ]).start();
      setActiveTab(nextTab);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    },
    [activeTab, slideAnim]
  );

  // Pan Responder for horizontal tab swipe
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 28 && Math.abs(g.dy) < 20,
        onPanResponderRelease: (_, g) => {
          const idx = TABS.findIndex((t: any) => t.key === activeTab);
          if (idx < 0) return;
          if (g.dx < -50 && idx < TABS.length - 1) {
            switchTab(TABS[idx + 1].key);
          } else if (g.dx > 50 && idx > 0) {
            switchTab(TABS[idx - 1].key);
          }
        },
      }),
    [activeTab, switchTab]
  );

  // Android Back Handler
  useEffect(() => {
    const onBackPress = () => {
      if (menuOpen || calendarOpen || stepperKind || cabinOpen || filterOpen || detailItem) {
        setMenuOpen(false);
        setCalendarOpen(false);
        setStepperKind(null);
        setCabinOpen(false);
        setFilterOpen(false);
        setDetailItem(null);
        return true;
      }

      Alert.alert(
        'Exit App',
        'Are you sure you want to exit the app?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Exit', onPress: () => BackHandler.exitApp() },
        ],
        { cancelable: true }
      );
      return true;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [menuOpen, calendarOpen, stepperKind, cabinOpen, filterOpen, detailItem]);

  // FAB animation & infinite scroll near bottom
  const handleScroll = useCallback(
    (e: any) => {
      const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
      const y = contentOffset.y;
      const shouldShow = y > 240;
      if (shouldShow !== showFab) {
        setShowFab(shouldShow);
        Animated.spring(fabAnim, {
          toValue: shouldShow ? 1 : 0,
          useNativeDriver: true,
          friction: 6,
        }).start();
      }

      if (
        contentSize.height > layoutMeasurement.height + 50 &&
        layoutMeasurement.height + y >= contentSize.height - 140
      ) {
        const now = Date.now();
        if (now - lastLoadMoreRef.current > 650) {
          lastLoadMoreRef.current = now;
          setLoadMoreTick(t => t + 1);
        }
      }
    },
    [showFab, fabAnim]
  );

  const scrollToTop = useCallback(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  }, []);

  // Logout handler
  const handleLogout = useCallback(() => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => {
            dispatch(performLogout() as any);
          },
        },
      ],
      { cancelable: true }
    );
  }, [dispatch]);

  // Profile handler
  const handleProfile = useCallback(() => {
    setMenuOpen(false);
    if (navigation?.navigate) {
      navigation.navigate('MyProfile');
    } else {
      rootNavigate('MyProfile', undefined);
    }
  }, [navigation]);

  // Enquire handler
  const handleEnquire = useCallback((l: Listing) => {
    Alert.alert(
      'Enquiry Sent',
      `Thank you for your interest in "${l.title}". Our team will contact you shortly with the best quote!`,
      [{ text: 'OK' }]
    );
  }, []);

  const curForm = forms[activeTab];

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      <Header onMenuPress={() => setMenuOpen(true)} />

      <TabBar active={activeTab} onSelect={switchTab} />

      <View style={{ flex: 1 }} {...panResponder.panHandlers}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          <Animated.View
            style={{
              transform: [{ translateY: slideAnim }],
            }}
          >
            {activeTab === 'package' && (
              <PackageTab
                form={curForm}
                filters={filters}
                favs={favs}
                loadMoreTick={loadMoreTick}
                externalSearch={externalPackageSearch}
                onUpdateForm={patch => updateForm('package', patch)}
                onToggleFav={toggleFav}
                onViewDetail={item =>
                  navigation.navigate('PackageDetails', {
                    item,
                    checkIn: forms.package.checkIn?.toISOString(),
                    checkOut: forms.package.checkOut?.toISOString(),
                    guests: forms.package.guests,
                  })
                }
                onOpenCalendar={() => setCalendarOpen(true)}
                onOpenStepper={kind => setStepperKind(kind)}
                onOpenFilter={() => setFilterOpen(true)}
                onScrollToResults={scrollToTop}
              />
            )}

            {activeTab === 'hotels' && (
              <HotelsTab
                form={curForm}
                filters={filters}
                favs={favs}
                loadMoreTick={loadMoreTick}
                externalSearch={externalHotelSearch}
                onUpdateForm={patch => updateForm('hotels', patch)}
                onToggleFav={toggleFav}
                onViewDetail={item =>
                  navigation.navigate('HotelDetails', {
                    hotelId: item.id,
                    item,
                    checkIn: forms.hotels.checkIn?.toISOString(),
                    checkOut: forms.hotels.checkOut?.toISOString(),
                    guests: forms.hotels.guests,
                    destination: forms.hotels.destination,
                    fromTab: 'hotels',
                    hotelRooms: forms.hotels.hotelRooms,
                  })
                }
                onOpenCalendar={() => setCalendarOpen(true)}
                onOpenStepper={kind => setStepperKind(kind)}
                onOpenPax={() => setPaxOpen(true)}
                onOpenFilter={() => setFilterOpen(true)}
                onScrollToResults={scrollToTop}
              />
            )}

            {activeTab === 'homestays' && (
              <HomestaysTab
                form={curForm}
                filters={filters}
                favs={favs}
                loadMoreTick={loadMoreTick}
                externalSearch={externalHomestaySearch}
                onUpdateForm={patch => updateForm('homestays', patch)}
                onToggleFav={toggleFav}
                onViewDetail={item =>
                  navigation.navigate('HomestayDetails', {
                    homestayId: item.id,
                    item,
                    checkIn: forms.homestays.checkIn?.toISOString(),
                    checkOut: forms.homestays.checkOut?.toISOString(),
                    guests: forms.homestays.guests,
                    destination: forms.homestays.destination,
                    fromTab: 'homestays',
                    hotelRooms: forms.homestays.hotelRooms,
                  })
                }
                onOpenCalendar={() => setCalendarOpen(true)}
                onOpenStepper={kind => setStepperKind(kind)}
                onOpenPax={() => setPaxOpen(true)}
                onOpenFilter={() => setFilterOpen(true)}
                onScrollToResults={scrollToTop}
              />
            )}

            {activeTab === 'cars' && (
              <CarsTab
                form={curForm}
                filters={filters}
                favs={favs}
                loadMoreTick={loadMoreTick}
                onUpdateForm={patch => updateForm('cars', patch)}
                onToggleFav={toggleFav}
                onViewDetail={item =>
                  navigation.navigate('CarDetails', {
                    id: item.raw?.id || item.id,
                    routeId: item.raw?.routeId || item.raw?.route_id,
                    car: item,
                    type: 'car',
                  })
                }
                onOpenCalendar={() => setCalendarOpen(true)}
                onOpenFilter={() => setFilterOpen(true)}
              />
            )}

            {activeTab === 'buses' && (
              <BusesTab
                form={curForm}
                filters={filters}
                favs={favs}
                loadMoreTick={loadMoreTick}
                onUpdateForm={patch => updateForm('buses', patch)}
                onToggleFav={toggleFav}
                onViewDetail={item =>
                  navigation.navigate('CarDetails', {
                    id: item.raw?.id || item.id,
                    routeId: item.raw?.routeId || item.raw?.route_id,
                    car: item,
                    isBus: true,
                    type: 'bus',
                  })
                }
                onOpenCalendar={() => setCalendarOpen(true)}
                onOpenFilter={() => setFilterOpen(true)}
              />
            )}

            {activeTab === 'activity' && (
              <ActivityTab
                form={curForm}
                filters={filters}
                favs={favs}
                loadMoreTick={loadMoreTick}
                onUpdateForm={patch => updateForm('activity', patch)}
                onToggleFav={toggleFav}
                onViewDetail={item =>
                  navigation.navigate('ActivityDetails', {
                    item,
                    activityId: item.raw?.id || item.id,
                  })
                }
                onOpenCalendar={() => setCalendarOpen(true)}
                onOpenStepper={kind => setStepperKind(kind)}
                onOpenFilter={() => setFilterOpen(true)}
              />
            )}

            {activeTab === 'trains' && (
              <TrainsTab
                form={curForm}
                onUpdateForm={patch => updateForm('trains', patch)}
                onOpenCalendar={() => setCalendarOpen(true)}
              />
            )}

            {activeTab === 'flight' && (
              <FlightTab
                form={curForm}
                onUpdateForm={patch => updateForm('flight', patch)}
                onOpenCalendar={() => setCalendarOpen(true)}
                onOpenStepper={kind => setStepperKind(kind)}
                onOpenCabin={() => setCabinOpen(true)}
              />
            )}
          </Animated.View>
        </ScrollView>
      </View>

      {/* Bottom Navigation Bar */}
      <BottomNavBar
        activeTab="explore"
        navigation={navigation}
        onTabPress={(tab: any) => {
          if (tab === 'explore') {
            if (filters.favOnly) {
              setFilters(prev => ({ ...prev, favOnly: false }));
            }
            scrollToTop();
            return true;
          }
          return false;
        }}
      />

      {/* Floating Scroll to Top FAB */}
      {showFab && (
        <Animated.View
          style={[
            styles.fab,
            {
              transform: [{ scale: fabAnim }],
              opacity: fabAnim,
            },
          ]}
        >
          <TouchableOpacity
            style={styles.fabBtn}
            onPress={scrollToTop}
            activeOpacity={0.85}
          >
            <Feather name="chevron-up" size={24} color="#fff" />
          </TouchableOpacity>
        </Animated.View>
      )}

      {/* Calendar Sheet */}
      <CalendarSheet
        visible={calendarOpen}
        mode={
          activeTab === 'cars' ||
            activeTab === 'buses' ||
            activeTab === 'trains' ||
            activeTab === 'flight'
            ? 'single'
            : 'range'
        }
        title={
          activeTab === 'cars' ||
            activeTab === 'buses' ||
            activeTab === 'trains'
            ? 'Select journey date'
            : activeTab === 'flight'
              ? 'Select departure date'
              : 'Select dates'
        }
        start={
          activeTab === 'cars' ||
            activeTab === 'buses' ||
            activeTab === 'trains' ||
            activeTab === 'flight'
            ? curForm.date
            : curForm.checkIn
        }
        end={curForm.checkOut}
        onApply={(s, e) => {
          if (
            activeTab === 'cars' ||
            activeTab === 'buses' ||
            activeTab === 'trains' ||
            activeTab === 'flight'
          ) {
            updateForm(activeTab, { date: s });
          } else {
            updateForm(activeTab, { checkIn: s, checkOut: e });
          }
          setCalendarOpen(false);
        }}
        onClose={() => setCalendarOpen(false)}
      />

      {/* Stepper Sheet */}
      {stepperKind && (
        <StepperSheet
          visible={!!stepperKind}
          kind={stepperKind}
          value={curForm[stepperKind]}
          onChange={val => updateForm(activeTab, { [stepperKind]: val })}
          onClose={() => setStepperKind(null)}
        />
      )}

      {/* Pax Sheet for Hotels */}
      <PaxSheet
        visible={paxOpen}
        rooms={curForm.hotelRooms}
        onApply={(rooms, totalGuests) => {
          updateForm(activeTab, {
            guests: totalGuests,
            rooms: rooms.length,
            hotelRooms: rooms,
          });
        }}
        onClose={() => setPaxOpen(false)}
      />

      {/* Cabin Class Sheet */}
      <CabinSheet
        visible={cabinOpen}
        value={curForm.cabin}
        onSelect={c => {
          updateForm('flight', { cabin: c });
          setCabinOpen(false);
        }}
        onClose={() => setCabinOpen(false)}
      />

      {/* Filter Sheet */}
      <FilterSheet
        visible={filterOpen}
        filters={filters}
        favCount={favs.size}
        onChange={p => setFilters(prev => ({ ...prev, ...p }))}
        onClose={() => setFilterOpen(false)}
      />

      {/* Detail Modal */}
      <DetailSheet
        item={detailItem}
        fav={detailItem ? favs.has(`${detailItem.tab}:${detailItem.id}`) : false}
        onToggleFav={toggleFav}
        onClose={() => setDetailItem(null)}
        onEnquire={handleEnquire}
      />

      {/* Menu / Profile / Settings Sheet */}
      <MenuSheet
        visible={menuOpen}
        favCount={favs.size}
        onClose={() => setMenuOpen(false)}
        onSaved={() => {
          setFilters(prev => ({ ...prev, favOnly: true }));
        }}
        onProfile={handleProfile}
        onUtility={() => {
          setMenuOpen(false);
          navigation.navigate('Utility');
        }}
        onLogout={handleLogout}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
  },
  fab: {
    position: 'absolute',
    bottom: 74,
    right: 20,
    zIndex: 99,
  },
  fabBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
});
