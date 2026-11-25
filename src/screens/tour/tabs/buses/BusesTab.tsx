import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAllCities, fetchBuses } from '../../../../slice/tourSlice';
import { RootState } from '../../../../store';
import { FILE_PATH } from '../../../../utils/axiosConfig';
import { EmptyState } from '../../components/EmptyState';
import { norm, plural } from '../../components/helpers';
import { C } from '../../components/theme';
import { Filters, Form, Listing } from '../../components/types';
import { BusCard } from './BusCard';
import { BusesSearchBar } from './BusesSearchBar';

interface BusesTabProps {
  form: Form;
  filters: Filters;
  favs: Set<string>;
  loadMoreTick?: number;
  onUpdateForm: (patch: Partial<Form>) => void;
  onToggleFav: (l: Listing) => void;
  onViewDetail: (l: Listing) => void;
  onOpenCalendar: () => void;
  onOpenFilter: () => void;
}

export const BusesTab = memo(function BusesTab({
  form,
  filters,
  favs,
  loadMoreTick = 0,
  onUpdateForm,
  onToggleFav,
  onViewDetail,
  onOpenCalendar,
  onOpenFilter,
}: BusesTabProps) {
  const dispatch = useDispatch();
  const { busesList, isBusesLoading, busesError, allCity } = useSelector(
    (state: RootState) => state.tour
  );

  const [visibleCount, setVisibleCount] = useState(4);
  const [loadingMore, setLoadingMore] = useState(false);
  const [appliedRoute, setAppliedRoute] = useState<{ from: string; to: string }>({
    from: '',
    to: '',
  });

  // Initial load: fetch buses & all cities
  useEffect(() => {
    dispatch(fetchBuses({}) as any);
    dispatch(fetchAllCities() as any);
  }, [dispatch]);

  // Reset pagination to 4 items whenever busesList updates
  useEffect(() => {
    setVisibleCount(4);
  }, [busesList]);

  // Dynamic city list for From & To auto-complete dropdowns
  const cityList = useMemo(() => {
    const defaultCities = [
      'Siliguri',
      'Kolkata',
      'Gangtok',
      'Darjeeling',
      'Kalimpong',
      'Malda',
      'Cooch Behar',
      'Bagdogra Airport',
      'NJP Railway Station',
      'Pelling',
    ];
    if (allCity && allCity.length > 0) {
      const names = allCity.map((c: any) => c.cityName).filter(Boolean);
      return Array.from(new Set([...names, ...defaultCities]));
    }
    return defaultCities;
  }, [allCity]);

  // Map raw API buses to Listing objects
  const rawListings: Listing[] = useMemo(() => {
    if (!busesList || busesList.length === 0) return [];

    return busesList.map((it: any) => {
      // Exact browser Bus.tsx price calculation
      const isAc = it.isAC === 'Y' || it.isAC === 'B';
      const rawPrice = isAc
        ? Number(it.priceSeasonAC) > 0
          ? it.priceSeasonAC
          : it.priceOffSeasonAC
        : Number(it.priceSeasonNonAC) > 0
        ? it.priceSeasonNonAC
        : it.priceOffSeasonNonAC;
      const price = Number(rawPrice) || 0;

      // Resolve bus image URL using FILE_PATH: `${FILE_PATH}transport/${item.mainImg}`
      let imageUrl = '';
      if (it.mainImg) {
        if (
          it.mainImg.startsWith('http://') ||
          it.mainImg.startsWith('https://')
        ) {
          imageUrl = it.mainImg;
        } else {
          let base = FILE_PATH || 'http://10.0.2.2:3001/images/';
          if (!base.endsWith('/')) base += '/';
          imageUrl = `${base}transport/${it.mainImg}`;
        }
      } else {
        imageUrl = '';
      }

      const routeLabel =
        it.departure && it.destination
          ? `${it.departure} to ${it.destination}`
          : it.departure || it.destination || 'Bus Route';

      const acLabel = isAc ? 'AC' : 'Non-AC';
      const fuelLabel = it.fuelType || 'N/A';
      const seatLabel = it.noOfseat ? `Seat: ${it.noOfseat}` : 'Seat: N/A';

      // Unique key per transport & route
      const uniqueId = it.routeId ? `${it.id}-${it.routeId}` : String(it.id);

      return {
        id: uniqueId,
        tab: 'buses' as const,
        image: imageUrl,
        chip: `${acLabel} Bus`,
        title: it.transportName ? it.transportName.trim() : 'Bus Service',
        route: [it.departure || '', it.destination || ''],
        meta: routeLabel,
        detail: `${seatLabel} · Fuel: ${fuelLabel} · ${acLabel}`,
        price: price,
        searchText: `${it.transportName || ''} ${it.departure || ''} ${
          it.destination || ''
        } ${fuelLabel}`.toLowerCase(),
        raw: it,
      };
    });
  }, [busesList]);

  // Apply single-field route match guard, favorites & sort filters
  const processedListings = useMemo(() => {
    let list = [...rawListings];

    const f = norm(appliedRoute.from);
    const t = norm(appliedRoute.to);
    if (f && !t) {
      list = list.filter(
        l =>
          norm(l.raw?.departure || '').includes(f) ||
          norm(l.title || '').includes(f)
      );
    } else if (!f && t) {
      list = list.filter(
        l =>
          norm(l.raw?.destination || '').includes(t) ||
          norm(l.title || '').includes(t)
      );
    }

    if (filters.favOnly) {
      list = list.filter(l => favs.has(`buses:${l.id}`));
    }

    if (filters.sort !== 'recommended') {
      list.sort((a, b) => {
        const valA = a.price || 0;
        const valB = b.price || 0;
        return filters.sort === 'low' ? valA - valB : valB - valA;
      });
    }

    return list;
  }, [rawListings, appliedRoute, filters, favs]);

  // Visible slice (4 initially, +4 per load more)
  const visibleListings = useMemo(() => {
    return processedListings.slice(0, visibleCount);
  }, [processedListings, visibleCount]);

  // Search triggered on button press
  const handleSearch = useCallback(() => {
    const fromCity = form.from.trim();
    const toCity = form.to.trim();

    setAppliedRoute({ from: fromCity, to: toCity });
    setVisibleCount(4);

    if (fromCity && toCity) {
      dispatch(fetchBuses({ from: fromCity, to: toCity }) as any);
    } else if (fromCity || toCity) {
      dispatch(
        fetchBuses({
          from: fromCity,
          to: toCity,
          q: fromCity || toCity,
        }) as any
      );
    } else {
      dispatch(fetchBuses({}) as any);
    }
  }, [form.from, form.to, dispatch]);

  // Sync route updates from external navigation
  useEffect(() => {
    if (
      (form.from && form.from.trim() !== appliedRoute.from) ||
      (form.to && form.to.trim() !== appliedRoute.to)
    ) {
      handleSearch();
    }
  }, [form.from, form.to, handleSearch, appliedRoute.from, appliedRoute.to]);

  const handleClearSearch = useCallback(() => {
    onUpdateForm({ from: '', to: '' });
    setAppliedRoute({ from: '', to: '' });
    setVisibleCount(4);
    dispatch(fetchBuses({}) as any);
  }, [onUpdateForm, dispatch]);

  // Infinite scroll load more handler (+4 items)
  const handleLoadMore = useCallback(() => {
    if (loadingMore || visibleCount >= processedListings.length) return;
    setLoadingMore(true);
    setTimeout(() => {
      setVisibleCount(c => Math.min(c + 4, processedListings.length));
      setLoadingMore(false);
    }, 300);
  }, [loadingMore, visibleCount, processedListings.length]);

  // Automatically trigger load more when user scrolls near bottom
  const prevTickRef = useRef(loadMoreTick);
  useEffect(() => {
    if (loadMoreTick !== prevTickRef.current) {
      prevTickRef.current = loadMoreTick;
      handleLoadMore();
    }
  }, [loadMoreTick, handleLoadMore]);

  const activeQueryLabel = useMemo(() => {
    return [appliedRoute.from, appliedRoute.to].filter(Boolean).join(' → ');
  }, [appliedRoute]);

  const filterActive = filters.sort !== 'recommended' || filters.favOnly;

  return (
    <View style={styles.container}>
      <BusesSearchBar
        form={form}
        places={cityList}
        loading={isBusesLoading}
        onChange={onUpdateForm}
        onSearch={handleSearch}
        onOpenCalendar={onOpenCalendar}
      />

      <View style={styles.resultsHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.resultsTitle}>Explore buses</Text>
          <Text style={styles.resultsSub}>
            {plural(processedListings.length, 'bus', 'buses')} · AC Volvo &
            deluxe routes
          </Text>
        </View>
        <TouchableOpacity
          hitSlop={10}
          onPress={onOpenFilter}
          style={{ padding: 4 }}
        >
          <Ionicons name="options-outline" size={24} color={C.primary} />
          {filterActive && <View style={styles.filterDot} />}
        </TouchableOpacity>
      </View>

      {activeQueryLabel ? (
        <TouchableOpacity
          style={styles.appliedPill}
          onPress={handleClearSearch}
          activeOpacity={0.8}
        >
          <Text style={styles.appliedText} numberOfLines={1}>
            Route: “{activeQueryLabel}”
          </Text>
          <Feather
            name="x"
            size={14}
            color={C.primary}
            style={{ marginLeft: 8 }}
          />
        </TouchableOpacity>
      ) : null}

      {isBusesLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={styles.loadingText}>Searching for the best buses...</Text>
        </View>
      ) : busesError ? (
        <EmptyState
          icon={{ lib: 'ion', name: 'bus-outline' }}
          badge={{ lib: 'feather', name: 'x-circle' }}
          title="No buses found"
          text={busesError || 'We could not find any buses for this route.'}
          cta="Clear route"
          onCta={handleClearSearch}
        />
      ) : processedListings.length === 0 ? (
        <EmptyState
          icon={{ lib: 'ion', name: 'bus-outline' }}
          badge={{ lib: 'feather', name: 'x-circle' }}
          title="No buses found"
          text="We couldn’t find any buses matching your search. Try changing boarding or dropping locations."
          cta="Clear route"
          onCta={handleClearSearch}
        />
      ) : (
        <View>
          {visibleListings.map(it => (
            <BusCard
              key={`buses:${it.id}`}
              item={it}
              fav={favs.has(`buses:${it.id}`)}
              onToggleFav={onToggleFav}
              onView={onViewDetail}
            />
          ))}

          {visibleCount < processedListings.length && (
            <View style={styles.loadMoreWrap}>
              {loadingMore ? (
                <View style={styles.loadingMoreRow}>
                  <ActivityIndicator size="small" color={C.primary} />
                  <Text style={styles.loadingMoreText}>
                    Loading more buses...
                  </Text>
                </View>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleLoadMore}
                  style={styles.loadMoreBtn}
                >
                  <Text style={styles.loadMoreBtnText}>
                    Load More Buses ({processedListings.length - visibleCount}{' '}
                    remaining)
                  </Text>
                  <Feather
                    name="chevron-down"
                    size={16}
                    color={C.primary}
                    style={{ marginLeft: 6 }}
                  />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: { marginTop: 4 },
  resultsHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 24,
    marginBottom: 14,
  },
  resultsTitle: { fontSize: 24, color: C.text, fontWeight: '700' },
  resultsSub: { fontSize: 13, color: C.muted, marginTop: 4 },
  filterDot: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.danger,
    borderWidth: 1.5,
    borderColor: C.bg,
  },
  appliedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: C.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    marginBottom: 14,
    maxWidth: '100%',
  },
  appliedText: {
    fontSize: 12.5,
    color: C.primary,
    fontWeight: '600',
    flexShrink: 1,
  },
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  loadingText: {
    fontSize: 14,
    color: C.primary,
    fontWeight: '600',
    marginTop: 12,
  },
  loadMoreWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginBottom: 16,
  },
  loadingMoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  loadingMoreText: {
    fontSize: 13,
    color: C.primary,
    fontWeight: '600',
    marginLeft: 8,
  },
  loadMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.primarySoft,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 20,
    width: '100%',
  },
  loadMoreBtnText: {
    fontSize: 13.5,
    color: C.primary,
    fontWeight: '700',
  },
});
