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
import { fetchAllCities, fetchTransports } from '../../../../slice/tourSlice';
import { RootState } from '../../../../store';
import { FILE_PATH } from '../../../../utils/axiosConfig';
import { EmptyState } from '../../components/EmptyState';
import { norm, plural } from '../../components/helpers';
import { C } from '../../components/theme';
import { Filters, Form, Listing } from '../../components/types';
import { CarCard } from './CarCard';
import { CarsSearchBar } from './CarsSearchBar';

interface CarsTabProps {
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

export const CarsTab = memo(function CarsTab({
  form,
  filters,
  favs,
  loadMoreTick = 0,
  onUpdateForm,
  onToggleFav,
  onViewDetail,
  onOpenCalendar,
  onOpenFilter,
}: CarsTabProps) {
  const dispatch = useDispatch();
  const { transportsList, isTransportsLoading, transportsError, allCity } =
    useSelector((state: RootState) => state.tour);

  const [visibleCount, setVisibleCount] = useState(4);
  const [loadingMore, setLoadingMore] = useState(false);
  const [appliedRoute, setAppliedRoute] = useState<{ from: string; to: string }>({
    from: '',
    to: '',
  });

  // Initial load: fetch transports & all cities
  useEffect(() => {
    dispatch(fetchTransports({}) as any);
    dispatch(fetchAllCities() as any);
  }, [dispatch]);

  // Reset pagination to 4 items whenever transportsList updates
  useEffect(() => {
    setVisibleCount(4);
  }, [transportsList]);

  // Dynamic city list for From & To auto-complete dropdowns
  const cityList = useMemo(() => {
    const defaultCities = [
      'Siliguri',
      'Gangtok',
      'Darjeeling',
      'Bagdogra Airport',
      'NJP Railway Station',
      'Kalimpong',
      'Pelling',
      'Changu Lake',
      'Lachung',
      'Lachen',
      'Kolkata',
    ];
    if (allCity && allCity.length > 0) {
      const names = allCity.map((c: any) => c.cityName).filter(Boolean);
      return Array.from(new Set([...names, ...defaultCities]));
    }
    return defaultCities;
  }, [allCity]);

  // Map raw API transports to Listing objects
  const rawListings: Listing[] = useMemo(() => {
    if (!transportsList || transportsList.length === 0) return [];

    return transportsList.map((it: any) => {
      // Exact browser Car.tsx price calculation
      const isAc = it.isAC === 'Y' || it.isAC === 'B';
      const rawPrice = isAc
        ? Number(it.priceSeasonAC) > 0
          ? it.priceSeasonAC
          : it.priceOffSeasonAC
        : Number(it.priceSeasonNonAC) > 0
        ? it.priceSeasonNonAC
        : it.priceOffSeasonNonAC;
      const price = Number(rawPrice) || 0;

      // Resolve transport image URL using FILE_PATH: `${FILE_PATH}transport/${item.mainImg}`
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
          : it.departure || it.destination || 'Private Transfer';

      const acLabel = isAc ? 'AC' : 'Non-AC';
      const fuelLabel = it.fuelType || 'N/A';
      const seatLabel = it.noOfseat ? `Seat: ${it.noOfseat}` : 'Seat: N/A';

      // Use transport id + routeId to guarantee unique keys per route
      const uniqueId = it.routeId ? `${it.id}-${it.routeId}` : String(it.id);

      return {
        id: uniqueId,
        tab: 'cars' as const,
        image: imageUrl,
        chip: `${acLabel} Car`,
        title: it.transportName ? it.transportName.trim() : 'Car / Transport',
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
  }, [transportsList]);

  // Apply single-field route match guard, favorites & sort filters
  const processedListings = useMemo(() => {
    let list = [...rawListings];

    // If only From or only To was searched, refine route rows accurately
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
      list = list.filter(l => favs.has(`cars:${l.id}`));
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
      dispatch(fetchTransports({ from: fromCity, to: toCity }) as any);
    } else if (fromCity || toCity) {
      dispatch(
        fetchTransports({
          from: fromCity,
          to: toCity,
          q: fromCity || toCity,
        }) as any
      );
    } else {
      dispatch(fetchTransports({}) as any);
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
    dispatch(fetchTransports({}) as any);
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
      <CarsSearchBar
        form={form}
        places={cityList}
        loading={isTransportsLoading}
        onChange={onUpdateForm}
        onSearch={handleSearch}
        onOpenCalendar={onOpenCalendar}
      />

      <View style={styles.resultsHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.resultsTitle}>Explore cars</Text>
          <Text style={styles.resultsSub}>
            {plural(processedListings.length, 'vehicle', 'vehicles')} · Reliable
            intercity & local transfers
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

      {isTransportsLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={styles.loadingText}>Searching for the best cars...</Text>
        </View>
      ) : transportsError ? (
        <EmptyState
          icon={{ lib: 'ion', name: 'car-outline' }}
          badge={{ lib: 'feather', name: 'x-circle' }}
          title="No cars found"
          text={
            transportsError || 'We could not find any cars for this route.'
          }
          cta="Clear route"
          onCta={handleClearSearch}
        />
      ) : processedListings.length === 0 ? (
        <EmptyState
          icon={{ lib: 'ion', name: 'car-outline' }}
          badge={{ lib: 'feather', name: 'x-circle' }}
          title="No cars found"
          text="We couldn’t find any car routes matching your search. Try changing pickup or drop locations."
          cta="Clear route"
          onCta={handleClearSearch}
        />
      ) : (
        <View>
          {visibleListings.map(it => (
            <CarCard
              key={`cars:${it.id}`}
              item={it}
              fav={favs.has(`cars:${it.id}`)}
              onToggleFav={onToggleFav}
              onView={onViewDetail}
            />
          ))}

          {visibleCount < processedListings.length && (
            <View style={styles.loadMoreWrap}>
              {loadingMore ? (
                <View style={styles.loadingMoreRow}>
                  <ActivityIndicator size="small" color={C.primary} />
                  <Text style={styles.loadingMoreText}>Loading more cars...</Text>
                </View>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleLoadMore}
                  style={styles.loadMoreBtn}
                >
                  <Text style={styles.loadMoreBtnText}>
                    Load More Cars ({processedListings.length - visibleCount}{' '}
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
