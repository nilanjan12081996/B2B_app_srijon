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
import { fetchActivities, fetchAllCities } from '../../../../slice/tourSlice';
import { RootState } from '../../../../store';
import { FILE_PATH } from '../../../../utils/axiosConfig';
import { EmptyState } from '../../components/EmptyState';
import { plural } from '../../components/helpers';
import { C } from '../../components/theme';
import { Filters, Form, Listing, StepperKey } from '../../components/types';
import { ActivityCard } from './ActivityCard';
import { ActivitySearchBar } from './ActivitySearchBar';

interface ActivityTabProps {
  form: Form;
  filters: Filters;
  favs: Set<string>;
  loadMoreTick?: number;
  onUpdateForm: (patch: Partial<Form>) => void;
  onToggleFav: (l: Listing) => void;
  onViewDetail: (l: Listing) => void;
  onOpenCalendar: () => void;
  onOpenStepper: (k: StepperKey) => void;
  onOpenFilter: () => void;
}

const stripHtml = (s?: string | null) => {
  if (!s) return '';
  return String(s)
    .replace(/<[^>]*>?/gm, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

export const ActivityTab = memo(function ActivityTab({
  form,
  filters,
  favs,
  loadMoreTick = 0,
  onUpdateForm,
  onToggleFav,
  onViewDetail,
  onOpenCalendar,
  onOpenStepper,
  onOpenFilter,
}: ActivityTabProps) {
  const dispatch = useDispatch();
  const { activitiesList, isActivitiesLoading, activitiesError, allCity } =
    useSelector((state: RootState) => state.tour);

  const [visibleCount, setVisibleCount] = useState(4);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeQuery, setActiveQuery] = useState('');

  // Initial load: fetch activities & all cities
  useEffect(() => {
    dispatch(fetchActivities({}) as any);
    dispatch(fetchAllCities() as any);
  }, [dispatch]);

  // Reset pagination to 4 items whenever activitiesList updates
  useEffect(() => {
    setVisibleCount(4);
  }, [activitiesList]);

  // Dynamic city/activity suggestions from allCity
  const suggestions = useMemo(() => {
    const defaultPlaces = [
      'Gangtok',
      'Darjeeling',
      'Tawang',
      'Shillong',
      'Cherrapunji',
      'Dawki',
      'Kalimpong',
      'Pelling',
      'Kolkata',
      'Nathula Pass',
    ];
    if (allCity && allCity.length > 0) {
      const names = allCity.map((c: any) => c.cityName).filter(Boolean);
      return Array.from(new Set([...names, ...defaultPlaces]));
    }
    return defaultPlaces;
  }, [allCity]);

  // Map raw API activities to Listing objects
  const rawListings: Listing[] = useMemo(() => {
    if (!activitiesList || activitiesList.length === 0) return [];

    return activitiesList.map((it: any) => {
      // Exact browser price logic: item.adultFee ? item.adultFee : item.infantFee || 0
      const adult = Number(it.adultFee) || 0;
      const infant = Number(it.infantFee) || 0;
      const price = adult > 0 ? adult : infant;

      // Resolve activity image URL using FILE_PATH: `${FILE_PATH}activity/${item.mainImg}`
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
          imageUrl = `${base}activity/${it.mainImg}`;
        }
      } else {
        imageUrl = '';
      }

      const timingParts: string[] = [];
      if (it.duration) timingParts.push(String(it.duration).trim());
      if (it.startTime && it.endTime) {
        timingParts.push(`${it.startTime} - ${it.endTime}`);
      } else if (it.startTime) {
        timingParts.push(`Starts ${it.startTime}`);
      }
      const metaText =
        timingParts.length > 0
          ? timingParts.join(' · ')
          : it.activityType || 'Sightseeing & Experience';

      const cleanDesc = stripHtml(it.desc);
      const detailText =
        cleanDesc ||
        `Rating: ${it.rating || 'N/A'}${
          it.activityType ? ` · ${it.activityType}` : ''
        }`;

      return {
        id: String(it.id),
        tab: 'activity' as const,
        image: imageUrl,
        chip: it.activityType || 'Activity',
        title: it.activityName ? it.activityName.trim() : 'Activity',
        meta: metaText,
        detail: detailText,
        price: price,
        searchText: `${it.activityName || ''} ${it.activityType || ''} ${cleanDesc}`.toLowerCase(),
        raw: it,
      };
    });
  }, [activitiesList]);

  // Apply favorites & sorting filters
  const processedListings = useMemo(() => {
    let list = [...rawListings];

    if (filters.favOnly) {
      list = list.filter(l => favs.has(`activity:${l.id}`));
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

  // Display only up to visibleCount (4 initially, +4 per load more)
  const visibleListings = useMemo(() => {
    return processedListings.slice(0, visibleCount);
  }, [processedListings, visibleCount]);

  // Search triggered on button press
  const handleSearch = useCallback(() => {
    const q = form.destination.trim();
    setVisibleCount(4);
    if (q && q !== 'Nearby') {
      setActiveQuery(q);
      dispatch(fetchActivities({ q }) as any);
    } else {
      setActiveQuery('');
      dispatch(fetchActivities({}) as any);
    }
  }, [form.destination, dispatch]);

  // Sync external destination updates from navigation
  useEffect(() => {
    if (form.destination && form.destination.trim() !== activeQuery) {
      handleSearch();
    }
  }, [form.destination, handleSearch, activeQuery]);

  const handleClearSearch = useCallback(() => {
    onUpdateForm({ destination: '' });
    setActiveQuery('');
    setVisibleCount(4);
    dispatch(fetchActivities({}) as any);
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

  // Auto load more on reaching bottom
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
      <ActivitySearchBar
        form={form}
        suggestions={suggestions}
        loading={isActivitiesLoading}
        onChange={onUpdateForm}
        onSearch={handleSearch}
        onOpenCalendar={onOpenCalendar}
        onOpenStepper={onOpenStepper}
      />

      <View style={styles.resultsHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.resultsTitle}>Explore activities</Text>
          <Text style={styles.resultsSub}>
            {plural(processedListings.length, 'experience', 'experiences')} ·
            Sightseeing, adventures & guides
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

      {isActivitiesLoading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={styles.loadingText}>
            Searching for the best activities...
          </Text>
        </View>
      ) : activitiesError ? (
        <EmptyState
          icon={{ lib: 'mci', name: 'shoe-print' }}
          badge={{ lib: 'feather', name: 'x-circle' }}
          title="No activities found"
          text={
            activitiesError ||
            'We could not find any activities matching your search.'
          }
          cta="Clear Search"
          onCta={handleClearSearch}
        />
      ) : processedListings.length === 0 ? (
        <EmptyState
          icon={{ lib: 'mci', name: 'shoe-print' }}
          badge={{ lib: 'feather', name: 'x-circle' }}
          title="No activities found"
          text="We couldn’t find any activities matching your search. Try a different destination or reset the filters."
          cta="Clear search & filters"
          onCta={handleClearSearch}
        />
      ) : (
        <View>
          {visibleListings.map(it => (
            <ActivityCard
              key={`activity:${it.id}`}
              item={it}
              fav={favs.has(`activity:${it.id}`)}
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
                    Loading more activities...
                  </Text>
                </View>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleLoadMore}
                  style={styles.loadMoreBtn}
                >
                  <Text style={styles.loadMoreBtnText}>
                    Load More Activities (
                    {processedListings.length - visibleCount} remaining)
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
