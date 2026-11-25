import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { fetchAllCities, fetchHomeStays } from '../../../../slice/tourSlice';
import { RootState } from '../../../../store';
import { FILE_PATH } from '../../../../utils/axiosConfig';
import { EmptyState } from '../../components/EmptyState';
import { plural } from '../../components/helpers';
import { C } from '../../components/theme';
import { Filters, Form, Listing, StepperKey } from '../../components/types';
import { HomestayCard } from './HomestayCard';
import { HomestaysSearchBar } from './HomestaysSearchBar';

interface HomestaysTabProps {
  form: Form;
  filters: Filters;
  favs: Set<string>;
  loadMoreTick?: number;
  externalSearch?: { query: string; ts: number } | null;
  onUpdateForm: (patch: Partial<Form>) => void;
  onToggleFav: (l: Listing) => void;
  onViewDetail: (l: Listing) => void;
  onOpenCalendar: () => void;
  onOpenStepper: (k: StepperKey) => void;
  onOpenPax?: () => void;
  onOpenFilter: () => void;
  onScrollToResults?: () => void;
}

export const HomestaysTab = memo(function HomestaysTab({
  form,
  filters,
  favs,
  loadMoreTick = 0,
  externalSearch = null,
  onUpdateForm,
  onToggleFav,
  onViewDetail,
  onOpenCalendar,
  onOpenStepper,
  onOpenPax,
  onOpenFilter,
  onScrollToResults,
}: HomestaysTabProps) {
  const dispatch = useDispatch();
  const { homeStaysList, isHomeStaysLoading, homeStaysError, allCity } = useSelector(
    (state: RootState) => state.tour
  );

  const [visibleCount, setVisibleCount] = useState(4);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeQuery, setActiveQuery] = useState('');
  const lastExternalTsRef = useRef<number | null>(null);

  // Initial load
  useEffect(() => {
    dispatch(fetchAllCities() as any);
    if (externalSearch?.query) {
      lastExternalTsRef.current = externalSearch.ts;
      setActiveQuery(externalSearch.query);
      setVisibleCount(4);
      dispatch(fetchHomeStays({ q: externalSearch.query }) as any);
      if (onScrollToResults) {
        setTimeout(onScrollToResults, 100);
      }
    } else {
      dispatch(fetchHomeStays({}) as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  // Trigger search when returning from HomestayDetailScreen / HomestayRoomsScreen
  useEffect(() => {
    if (
      externalSearch &&
      externalSearch.query &&
      externalSearch.ts !== lastExternalTsRef.current
    ) {
      lastExternalTsRef.current = externalSearch.ts;
      setActiveQuery(externalSearch.query);
      setVisibleCount(4);
      dispatch(fetchHomeStays({ q: externalSearch.query }) as any);
      if (onScrollToResults) {
        setTimeout(onScrollToResults, 100);
      }
    }
  }, [externalSearch, dispatch, onScrollToResults]);

  // Reset pagination when homeStaysList updates
  useEffect(() => {
    setVisibleCount(4);
  }, [homeStaysList]);

  // City suggestions from allCity
  const cityList = useMemo(() => {
    const defaultCities = [
      'Jayanti',
      'Darjeeling',
      'Yuksom',
      'Kalimpong',
      'Mirik',
      'Kurseong',
      'Gangtok',
      'Pelling',
      'Siliguri',
      'Lachen',
      'Lachung',
    ];
    if (allCity && allCity.length > 0) {
      const names = allCity
        .map((c: any) => c.cityName)
        .filter(Boolean);
      return Array.from(new Set([...names, ...defaultCities]));
    }
    return defaultCities;
  }, [allCity]);

  // Convert raw API homestays to Listing objects
  const rawListings: Listing[] = useMemo(() => {
    if (!homeStaysList || homeStaysList.length === 0) return [];

    return homeStaysList.map((it: any) => {
      // Calculate price matching browser logic:
      // item.minRoomRentSeasonAC > item.minRoomRentSeasonNonAC ? item.minRoomRentSeasonAC : item.minRoomRentSeasonNonAC || 0
      const ac = Number(it.minRoomRentSeasonAC) || 0;
      const nonAc = Number(it.minRoomRentSeasonNonAC) || 0;
      const price = (ac > nonAc ? ac : nonAc) || ac || nonAc || 0;

      // Resolve homestay image URL using FILE_PATH from .env: `${FILE_PATH}hotel/${item.mainImg}`
      let imageUrl = '';
      if (it.mainImg) {
        if (it.mainImg.startsWith('http://') || it.mainImg.startsWith('https://')) {
          imageUrl = it.mainImg;
        } else {
          let base = FILE_PATH || 'http://10.0.2.2:3001/images/';
          if (!base.endsWith('/')) base += '/';
          imageUrl = `${base}hotel/${it.mainImg}`;
        }
      } else {
        imageUrl = '';
      }

      return {
        id: String(it.id),
        tab: 'homestays' as const,
        image: imageUrl,
        chip: it.hotelType || 'Home Stay',
        title: it.hotelName ? it.hotelName.trim() : 'Home Stay',
        meta: it.address ? it.address.trim() : 'Cozy Homestay',
        detail: `Star Rating: ${it.starRating || 'Standard'} · Phone: ${it.hotelPhone || 'Available upon booking'}`,
        price: price,
        searchText: `${it.hotelName || ''} ${it.address || ''} ${it.hotelType || ''}`.toLowerCase(),
        raw: it,
      };
    });
  }, [homeStaysList]);

  // Apply filters & sorting
  const processedListings = useMemo(() => {
    let list = [...rawListings];

    if (filters.favOnly) {
      list = list.filter(l => favs.has(`homestays:${l.id}`));
    }

    if (filters.sort !== 'recommended') {
      list.sort((a, b) => {
        const valA = a.price || 0;
        const valB = b.price || 0;
        return filters.sort === 'low' ? valA - valB : valB - valA;
      });
    }

    return list;
  }, [rawListings, filters, favs]);

  // Display only up to visibleCount (Infinite scroll pagination)
  const visibleListings = useMemo(() => {
    return processedListings.slice(0, visibleCount);
  }, [processedListings, visibleCount]);

  // Trigger homestay search
  const handleSearch = useCallback(() => {
    const q = form.destination.trim();
    setActiveQuery(q);
    if (q) {
      dispatch(fetchHomeStays({ q }) as any);
    } else {
      dispatch(fetchHomeStays({}) as any);
    }
  }, [form.destination, dispatch]);

  // Clear search
  const handleClearSearch = useCallback(() => {
    onUpdateForm({ destination: '' });
    setActiveQuery('');
    dispatch(fetchHomeStays({}) as any);
  }, [onUpdateForm, dispatch]);

  // Load more handler
  const handleLoadMore = useCallback(() => {
    if (loadingMore || visibleCount >= processedListings.length) return;
    setLoadingMore(true);
    setTimeout(() => {
      setVisibleCount(c => Math.min(c + 4, processedListings.length));
      setLoadingMore(false);
    }, 300);
  }, [loadingMore, visibleCount, processedListings.length]);

  const prevTickRef = useRef(loadMoreTick);
  useEffect(() => {
    if (loadMoreTick !== prevTickRef.current) {
      prevTickRef.current = loadMoreTick;
      handleLoadMore();
    }
  }, [loadMoreTick, handleLoadMore]);

  const filterActive = filters.sort !== 'recommended' || filters.favOnly;

  return (
    <View style={styles.container}>
      {/* Homestays Search Bar */}
      <HomestaysSearchBar
        form={form}
        cityList={cityList}
        loading={isHomeStaysLoading}
        onChange={onUpdateForm}
        onSearch={handleSearch}
        onOpenCalendar={onOpenCalendar}
        onOpenStepper={onOpenStepper}
        onOpenPax={onOpenPax}
      />

      {/* Results Header */}
      <View style={styles.resultsHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.resultsTitle}>Explore homestays</Text>
          <Text style={styles.resultsSub}>
            {plural(processedListings.length, 'homestay', 'homestays')} · Experience local warmth & culture
          </Text>
        </View>
        <TouchableOpacity hitSlop={10} onPress={onOpenFilter} style={{ padding: 4 }}>
          <Ionicons name="options-outline" size={24} color={C.primary} />
          {filterActive && <View style={styles.filterDot} />}
        </TouchableOpacity>
      </View>

      {/* Applied Query Pill */}
      {activeQuery ? (
        <TouchableOpacity
          style={styles.appliedPill}
          onPress={handleClearSearch}
          activeOpacity={0.8}
        >
          <Text style={styles.appliedText} numberOfLines={1}>
            Results for “{activeQuery}”
          </Text>
          <Feather name="x" size={14} color={C.primary} style={{ marginLeft: 8 }} />
        </TouchableOpacity>
      ) : null}

      {/* Content / Loading / Empty / List */}
      {isHomeStaysLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={styles.loadingText}>Searching for the best home stays...</Text>
        </View>
      ) : homeStaysError ? (
        <EmptyState
          icon={{ lib: 'ion', name: 'home-outline' }}
          badge={{ lib: 'feather', name: 'x-circle' }}
          title="No home stays found"
          text={homeStaysError || 'We could not find any home stays matching your search.'}
          cta="Clear Search"
          onCta={handleClearSearch}
        />
      ) : processedListings.length === 0 ? (
        <EmptyState
          icon={{ lib: 'ion', name: 'home-outline' }}
          badge={{ lib: 'feather', name: 'x-circle' }}
          title="No matches found"
          text="We couldn’t find any home stays for your search or filters. Try a different destination or reset the filters."
          cta="Clear search & filters"
          onCta={handleClearSearch}
        />
      ) : (
        <View>
          {visibleListings.map(it => (
            <HomestayCard
              key={`homestays:${it.id}`}
              item={it}
              fav={favs.has(`homestays:${it.id}`)}
              onToggleFav={onToggleFav}
              onView={onViewDetail}
            />
          ))}

          {/* Infinite Scroll Load More Indicator / Button */}
          {visibleCount < processedListings.length && (
            <View style={styles.loadMoreWrap}>
              {loadingMore ? (
                <View style={styles.loadingMoreRow}>
                  <ActivityIndicator size="small" color={C.primary} />
                  <Text style={styles.loadingMoreText}>Loading more homestays...</Text>
                </View>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleLoadMore}
                  style={styles.loadMoreBtn}
                >
                  <Text style={styles.loadMoreBtnText}>
                    Load More Homestays ({processedListings.length - visibleCount} remaining)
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
