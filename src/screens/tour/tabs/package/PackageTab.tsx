import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAllCities, searchPackageByCityName } from '../../../../slice/tourSlice';
import { RootState } from '../../../../store';
import { FILE_PATH } from '../../../../utils/axiosConfig';
import { EmptyState } from '../../components/EmptyState';
import { plural } from '../../components/helpers';
import { C } from '../../components/theme';
import { Filters, Form, Listing, StepperKey } from '../../components/types';
import { PackageCard } from './PackageCard';
import { PackageSearchBar } from './PackageSearchBar';

interface PackageTabProps {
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
  onOpenFilter: () => void;
  onScrollToResults?: () => void;
}

export const PackageTab = memo(function PackageTab({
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
  onOpenFilter,
  onScrollToResults,
}: PackageTabProps) {
  const dispatch = useDispatch();
  const { searchedPackages, isSearching, searchError, allCity } = useSelector(
    (state: RootState) => state.tour
  );

  const [visibleCount, setVisibleCount] = useState(4);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeQuery, setActiveQuery] = useState('');
  const lastExternalTsRef = useRef<number | null>(null);

  // Initial load (skip default empty fetch if an external search arrived on mount)
  useEffect(() => {
    dispatch(fetchAllCities() as any);
    if (externalSearch?.query) {
      lastExternalTsRef.current = externalSearch.ts;
      setActiveQuery(externalSearch.query);
      setVisibleCount(4);
      dispatch(searchPackageByCityName(externalSearch.query) as any);
      if (onScrollToResults) {
        setTimeout(onScrollToResults, 100);
      }
    } else {
      dispatch(searchPackageByCityName('') as any);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dispatch]);

  // Trigger search when returning from PackageDetails / PackageItinerary search bar
  useEffect(() => {
    if (
      externalSearch &&
      externalSearch.query &&
      externalSearch.ts !== lastExternalTsRef.current
    ) {
      lastExternalTsRef.current = externalSearch.ts;
      setActiveQuery(externalSearch.query);
      setVisibleCount(4);
      dispatch(searchPackageByCityName(externalSearch.query) as any);
      if (onScrollToResults) {
        setTimeout(onScrollToResults, 100);
      }
    }
  }, [externalSearch, dispatch, onScrollToResults]);

  // Reset pagination when search results arrive
  useEffect(() => {
    setVisibleCount(4);
  }, [searchedPackages]);

  // Extract city names from allCity
  const cityList = useMemo(() => {
    const defaultCities = [
      'Gangtok',
      'Darjeeling',
      'Kolkata',
      'Siliguri',
      'Pelling',
      'Lachung',
      'Lachen',
      'Shillong',
      'Guwahati',
      'Arunachal',
      'Srinagar',
      'Pahalgam',
      'Varanasi',
    ];
    if (allCity && allCity.length > 0) {
      const names = allCity
        .map((c: any) => c.cityName)
        .filter(Boolean);
      return Array.from(new Set([...names, ...defaultCities]));
    }
    return defaultCities;
  }, [allCity]);

  // Convert raw API packages to Listing objects
  const rawListings: Listing[] = useMemo(() => {
    if (!searchedPackages || searchedPackages.length === 0) return [];

    return searchedPackages.map((it: any) => {
      // Calculate price from pax JSON array exactly as in browser ItinerarySnippetLarge:
      // const pax = JSON.parse(props.data.pax);
      // let paxTC = [0, 0, 0, 0];
      // if (pax.length > 4) { paxTC = _.split(pax[4], ","); }
      // price = _.round((4 * pax[1] + pax[2] + Number(paxTC[1])) / 8)
      let price = 0;
      try {
        const pax = typeof it.pax === 'string' ? JSON.parse(it.pax) : it.pax;
        if (Array.isArray(pax)) {
          let paxTC: (string | number)[] = [0, 0, 0, 0];
          if (pax.length > 4 && pax[4] != null) {
            if (Array.isArray(pax[4])) {
              paxTC = pax[4];
            } else if (typeof pax[4] === 'string') {
              paxTC = pax[4].split(',');
            } else {
              paxTC = String(pax[4]).split(',');
            }
          }
          const p1 = Number(pax[1]) || 0;
          const p2 = Number(pax[2]) || 0;
          const ptc = Number(paxTC[1]) || 0;
          if (p1 > 0 || ptc > 0) {
            price = Math.round((4 * p1 + p2 + ptc) / 8);
          }
        }
      } catch (e) {
        price = 0;
      }

      // Duration: {totalDays - 1} Nights {totalDays} Days
      const totalDays = Number(it.totalDays) || 1;
      const nights = Math.max(0, totalDays - 1);
      const durationText =
        nights > 0
          ? `${nights} Nights ${totalDays} Days`
          : `${totalDays} Day${totalDays > 1 ? 's' : ''}`;

      // Highlights:
      const highlights = it.highlightsCSV
        ? it.highlightsCSV
            .split(',')
            .map((s: string) => s.trim())
            .filter(Boolean)
        : [];
      const highlightsText =
        highlights.length > 0
          ? `Highlighted places: ${highlights.join(' · ')}`
          : 'Package tour with hotels & sightseeing';

      // Resolve thumbnail URL using FILE_PATH from .env: `${FILE_PATH}${it.thumbnail}`
      let imageUrl = '';
      if (it.thumbnail) {
        if (it.thumbnail.startsWith('http://') || it.thumbnail.startsWith('https://')) {
          imageUrl = it.thumbnail;
        } else {
          let base = FILE_PATH || 'http://10.0.2.2:3001/images/';
          if (!base.endsWith('/')) base += '/';
          imageUrl = `${base}${it.thumbnail}`;
        }
      } else {
        imageUrl = '';
      }

      return {
        id: String(it.id),
        tab: 'package' as const,
        image: imageUrl,
        chip: 'Package tour',
        title: it.tourName ? it.tourName.trim() : 'Package Tour',
        meta: durationText,
        detail: highlightsText,
        price: price,
        searchText: `${it.tourName || ''} ${it.highlightsCSV || ''}`.toLowerCase(),
        raw: it,
      };
    });
  }, [searchedPackages]);

  // Apply filters & sorting
  const processedListings = useMemo(() => {
    let list = [...rawListings];

    if (filters.favOnly) {
      list = list.filter(l => favs.has(`package:${l.id}`));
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

  // Display only up to visibleCount
  const visibleListings = useMemo(() => {
    return processedListings.slice(0, visibleCount);
  }, [processedListings, visibleCount]);

  // Search handler
  const handleSearch = useCallback(() => {
    const query = form.destination ? form.destination.trim() : '';
    setActiveQuery(query);
    setVisibleCount(4);
    dispatch(searchPackageByCityName(query) as any);
    if (onScrollToResults) {
      setTimeout(onScrollToResults, 100);
    }
  }, [form.destination, dispatch, onScrollToResults]);

  // Clear search
  const handleClearSearch = useCallback(() => {
    onUpdateForm({ destination: '' });
    setActiveQuery('');
    setVisibleCount(4);
    dispatch(searchPackageByCityName('') as any);
  }, [onUpdateForm, dispatch]);

  // Infinite scroll load more handler (called when reaching bottom)
  const handleLoadMore = useCallback(() => {
    if (visibleCount < processedListings.length && !loadingMore) {
      setLoadingMore(true);
      setTimeout(() => {
        setVisibleCount(prev => prev + 4);
        setLoadingMore(false);
      }, 300);
    }
  }, [visibleCount, processedListings.length, loadingMore]);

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
      {/* Package Specific Search Bar */}
      <PackageSearchBar
        form={form}
        cityList={cityList}
        loading={isSearching}
        onChange={onUpdateForm}
        onSearch={handleSearch}
        onOpenCalendar={onOpenCalendar}
        onOpenStepper={onOpenStepper}
      />

      {/* Results Header */}
      <View style={styles.resultsHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.resultsTitle}>Package tours</Text>
          <Text style={styles.resultsSub}>
            {plural(processedListings.length, 'journey', 'journeys')} to explore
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

      {/* Active Search Query Pill */}
      {activeQuery ? (
        <TouchableOpacity
          style={styles.appliedPill}
          onPress={handleClearSearch}
          activeOpacity={0.8}
        >
          <Text style={styles.appliedText} numberOfLines={1}>
            Results for “{activeQuery}”
          </Text>
          <Feather
            name="x"
            size={14}
            color={C.primary}
            style={{ marginLeft: 8 }}
          />
        </TouchableOpacity>
      ) : null}

      {/* Content / Loading / Empty / List */}
      {isSearching ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={styles.loadingText}>Searching for the best packages...</Text>
        </View>
      ) : searchError ? (
        <EmptyState
          icon={{ lib: 'ion', name: 'search-outline' }}
          badge={{ lib: 'feather', name: 'x-circle' }}
          title="No packages found"
          text={searchError || 'We could not find any packages matching your search.'}
          cta="Clear Search"
          onCta={handleClearSearch}
        />
      ) : processedListings.length === 0 ? (
        <EmptyState
          icon={{ lib: 'ion', name: 'search-outline' }}
          badge={{ lib: 'feather', name: 'x-circle' }}
          title="No matches found"
          text="We couldn’t find anything for your search or filters. Try a different destination or reset the filters."
          cta="Clear search & filters"
          onCta={handleClearSearch}
        />
      ) : (
        <View>
          {visibleListings.map(it => (
            <PackageCard
              key={`package:${it.id}`}
              item={it}
              fav={favs.has(`package:${it.id}`)}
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
                  <Text style={styles.loadingMoreText}>Loading more packages...</Text>
                </View>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleLoadMore}
                  style={styles.loadMoreBtn}
                >
                  <Text style={styles.loadMoreBtnText}>
                    Load More Packages ({processedListings.length - visibleCount} remaining)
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
