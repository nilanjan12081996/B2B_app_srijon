// @ts-nocheck
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import { performLogout } from '../slice/authSlice';
import {
  fetchAllCities,
  fetchLeadCounts,
  fetchMyLeads,
  getMyLeads,
} from '../slice/tourSlice';
import { RootState } from '../store';
import { AllLeadsView } from './booking/AllLeadsView';
import { AssignedLeadsView } from './booking/AssignedLeadsView';
import { ClosedLeadsView } from './booking/ClosedLeadsView';
import { ConfirmCustomerLeadsView } from './booking/ConfirmCustomerLeadsView';
import { ConfirmPaxLeadsView } from './booking/ConfirmPaxLeadsView';
import { ConfirmPaymentLeadsView } from './booking/ConfirmPaymentLeadsView';
import { FollowupLeadsView } from './booking/FollowupLeadsView';
import { PaymentLeadsView } from './booking/PaymentLeadsView';
import { PotentialLeadsView } from './booking/PotentialLeadsView';
import { RequirementLeadsView } from './booking/RequirementLeadsView';
import { BottomNavBar } from './tour/components/BottomNavBar';
import { Header } from './tour/components/Header';
import { fmtDate, formatAmount } from './tour/components/helpers';
import { C, shadow } from './tour/components/theme';
import { MenuSheet } from './tour/sheets/MenuSheet';

export interface BookingCategory {
  id: string;
  label: string;
  displayLabel: string;
  icon: string;
  statusCode?: string;
  description: string;
}

export const BOOKING_CATEGORIES: BookingCategory[] = [
  {
    id: 'all_leads',
    label: 'All Leads',
    displayLabel: 'All Leads',
    icon: 'documents-outline',
    description: 'All received tour & hotel booking enquiries',
  },
  {
    id: 'assigned',
    label: 'Assigned',
    displayLabel: 'Assigned Leads',
    icon: 'person-add-outline',
    statusCode: 'ASS',
    description: 'Leads assigned to executive for handling',
  },
  {
    id: 'followup',
    label: 'Followup',
    displayLabel: 'Followup Leads',
    icon: 'call-outline',
    statusCode: 'FOLL',
    description: 'Leads awaiting follow-up call or client reply',
  },
  {
    id: 'potential',
    label: 'Potential',
    displayLabel: 'Potential Leads',
    icon: 'trending-up-outline',
    statusCode: 'POT',
    description: 'High-intent interested prospects',
  },
  {
    id: 'confirm_customer',
    label: 'Confirm\nCustomer',
    displayLabel: 'Confirm Customer',
    icon: 'person-outline',
    statusCode: 'CUS',
    description: 'Customer confirmed tour requirement',
  },
  {
    id: 'confirm_pax',
    label: 'Confirm\nPax',
    displayLabel: 'Confirm Pax',
    icon: 'people-outline',
    statusCode: 'PAX',
    description: 'Passenger details verified and confirmed',
  },
  {
    id: 'confirm_payment',
    label: 'Confirm\nPayment',
    displayLabel: 'Confirm Payment',
    icon: 'shield-checkmark-outline',
    statusCode: 'CPY',
    description: 'Payment verified and transaction approved',
  },
  {
    id: 'requirement',
    label: 'Requirement',
    displayLabel: 'Requirement',
    icon: 'clipboard-outline',
    statusCode: 'REQ',
    description: 'Tour & service requirements leads',
  },
  {
    id: 'payment',
    label: 'Payment',
    displayLabel: 'Payment',
    icon: 'card-outline',
    statusCode: 'PAY',
    description: 'Payment collected & invoice generated',
  },
  {
    id: 'closed',
    label: 'Closed',
    displayLabel: 'Closed Leads',
    icon: 'checkmark-done-circle-outline',
    statusCode: 'CLS',
    description: 'Completed or successfully closed bookings',
  },
];

const getStatusBadge = (status?: string, assignStatus?: string) => {
  const a = (assignStatus || '').trim().toUpperCase();
  const s = (status || '').trim().toUpperCase();

  if (a === 'CLS' || s === 'CLS' || a === 'CLOSED' || s === 'CLOSED') {
    return {
      label: 'Closed',
      bg: '#FEE2E2',
      text: '#B91C1C',
      icon: 'close-circle-outline',
    };
  }
  if (a === 'PAY' || a === 'PAYMENT' || a === 'CONFIRMED' || a === 'ACT') {
    return {
      label: 'Payment Done',
      bg: '#DCFCE7',
      text: '#15803D',
      icon: 'checkmark-circle-outline',
    };
  }
  if (a === 'CPY') {
    return {
      label: 'Confirm Payment',
      bg: '#E0E7FF',
      text: '#4338CA',
      icon: 'shield-checkmark-outline',
    };
  }
  if (a === 'REQ') {
    return {
      label: 'Requirement',
      bg: '#CCFBF1',
      text: '#0F766E',
      icon: 'clipboard-outline',
    };
  }
  if (a === 'PAX') {
    return {
      label: 'Confirm Pax',
      bg: '#F3E8FF',
      text: '#7E22CE',
      icon: 'people-outline',
    };
  }
  if (a === 'CUS') {
    return {
      label: 'Confirm Customer',
      bg: '#CFFAFE',
      text: '#0E7490',
      icon: 'person-outline',
    };
  }
  if (a === 'POT') {
    return {
      label: 'Potential',
      bg: '#FEF3C7',
      text: '#B45309',
      icon: 'trending-up-outline',
    };
  }
  if (a === 'FOLL') {
    return {
      label: 'Followup',
      bg: '#FFEDD5',
      text: '#C2410C',
      icon: 'time-outline',
    };
  }
  if (a === 'ASS') {
    return {
      label: 'Assigned',
      bg: '#DBEAFE',
      text: '#1D4ED8',
      icon: 'person-add-outline',
    };
  }
  return {
    label: assignStatus || status || 'Pending',
    bg: '#FEF3C7',
    text: '#B45309',
    icon: 'hourglass-outline',
  };
};

const filterLeadsByCategory = (leads: any[], categoryId: string) => {
  if (!Array.isArray(leads)) return [];
  if (categoryId === 'all_leads') return leads;

  return leads.filter(item => {
    const a = (item.assignStatus || '').trim().toUpperCase();
    const s = (item.status || '').trim().toUpperCase();

    switch (categoryId) {
      case 'assigned':
        return s === 'ACT' && a === 'ASS';
      case 'followup':
        return s === 'ACT' && a === 'FOLL';
      case 'potential':
        return s === 'ACT' && a === 'POT';
      case 'confirm_customer':
        return s === 'ACT' && a === 'CUS';
      case 'confirm_pax':
        return s === 'ACT' && a === 'PAX';
      case 'confirm_payment':
        return s === 'ACT' && a === 'CPY';
      case 'requirement':
        return s === 'ACT' && a === 'REQ';
      case 'payment':
        return s === 'ACT' && a === 'PAY';
      case 'closed':
        return s === 'CLS' || (s === 'ACT' && a === 'CLS');
      default:
        return true;
    }
  });
};

const safeParse = (val: any, fallback: any = {}) => {
  if (!val) return fallback;
  let current = val;
  for (let i = 0; i < 3; i++) {
    if (typeof current !== 'string') break;
    const trimmed = current.trim();
    if (!trimmed) return fallback;
    try {
      current = JSON.parse(trimmed);
    } catch {
      return i === 0 ? fallback : current;
    }
  }
  return current && typeof current === 'object' ? current : fallback;
};

export default function MyTripsScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const { myTrips, isTripsLoading, allCity } = useSelector(
    (state: RootState) => state.tour
  );

  const [selectedCategory, setSelectedCategory] = useState<BookingCategory | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'package' | 'hotel'>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState<any | null>(null);

  const loadTrips = useCallback(() => {
    dispatch(fetchMyLeads() as any);
    dispatch(fetchAllCities() as any);
    dispatch(fetchLeadCounts() as any);
  }, [dispatch]);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);

  // Handle hardware back press on Android
  useEffect(() => {
    const onBackPress = () => {
      if (selectedTrip) {
        setSelectedTrip(null);
        return true;
      }
      if (selectedCategory) {
        setSelectedCategory(null);
        setSearchQuery('');
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [selectedCategory, selectedTrip]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      dispatch(fetchMyLeads() as any),
      dispatch(fetchAllCities() as any),
      dispatch(fetchLeadCounts() as any),
    ]);
    setRefreshing(false);
  }, [dispatch]);

  const handleLogout = useCallback(() => {
    setMenuOpen(false);
    dispatch(performLogout() as any);
  }, [dispatch]);

  const getCityName = useCallback(
    (id: any) => {
      if (!id) return '';
      if (isNaN(Number(id))) return String(id);
      if (!allCity || allCity.length === 0) return '';
      const found = allCity.find((c: any) => Number(c.id) === Number(id));
      return found ? found.cityName : '';
    },
    [allCity]
  );

  const tripsList = Array.isArray(myTrips) ? myTrips : [];

  const getCategoryCount = (catId: string) => {
    return filterLeadsByCategory(tripsList, catId).length;
  };

  // Filter for the active category
  const categoryLeads = selectedCategory
    ? filterLeadsByCategory(tripsList, selectedCategory.id)
    : [];

  // Further filter by search query & package/hotel filter type
  const displayedLeads = categoryLeads.filter(item => {
    const b = safeParse(item.bookingDetails, {});
    const type = (b.bookingType || b.type || b.travelType || '').toLowerCase();

    if (filterType === 'package') {
      const isPkg = type.includes('package') || type.includes('tour') || b.packageName;
      if (!isPkg) return false;
    } else if (filterType === 'hotel') {
      const isHotel = type.includes('hotel') || type.includes('homestay') || b.hotelName;
      if (!isHotel) return false;
    }

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    const idStr = String(item.id || '').toLowerCase();
    const cityName = getCityName(b.destination).toLowerCase();
    const title = (b.packageName || b.hotelName || cityName || '').toLowerCase();
    const customerName = (b.name || b.customerName || item.customerName || '').toLowerCase();
    const mobile = (b.mobile || b.phone || '').toLowerCase();

    return (
      idStr.includes(q) ||
      title.includes(q) ||
      cityName.includes(q) ||
      customerName.includes(q) ||
      mobile.includes(q)
    );
  });

  // Calculate high-level statistics for overview
  const totalCount = tripsList.length;
  const activeCount = tripsList.filter(
    t => !['CLS', 'CLOSED'].includes((t.status || t.assignStatus || '').toUpperCase())
  ).length;
  const closedCount = tripsList.filter(
    t => ['CLS', 'CLOSED'].includes((t.status || t.assignStatus || '').toUpperCase())
  ).length;

  // ========================================================
  // 1A. SUB-VIEW: ALL LEADS (Dedicated Dynamic Card View)
  // ========================================================
  if (selectedCategory?.id === 'all_leads') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <AllLeadsView
          onBack={() => {
            setSelectedCategory(null);
            setSearchQuery('');
          }}
          navigation={navigation}
        />
        <BottomNavBar activeTab="booking" navigation={navigation} />
      </SafeAreaView>
    );
  }

  // ========================================================
  // 1B. SUB-VIEW: ASSIGNED LEADS (ACT + ASS)
  // ========================================================
  if (selectedCategory?.id === 'assigned') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <AssignedLeadsView
          onBack={() => {
            setSelectedCategory(null);
            setSearchQuery('');
          }}
          navigation={navigation}
        />
        <BottomNavBar activeTab="booking" navigation={navigation} />
      </SafeAreaView>
    );
  }

  // ========================================================
  // 1C. SUB-VIEW: FOLLOWUP LEADS (ACT + FOLL)
  // ========================================================
  if (selectedCategory?.id === 'followup') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <FollowupLeadsView
          onBack={() => {
            setSelectedCategory(null);
            setSearchQuery('');
          }}
          navigation={navigation}
        />
        <BottomNavBar activeTab="booking" navigation={navigation} />
      </SafeAreaView>
    );
  }

  // ========================================================
  // 1D. SUB-VIEW: POTENTIAL LEADS (ACT + POT + Sent Potential History)
  // ========================================================
  if (selectedCategory?.id === 'potential') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <PotentialLeadsView
          onBack={() => {
            setSelectedCategory(null);
            setSearchQuery('');
          }}
          navigation={navigation}
        />
        <BottomNavBar activeTab="booking" navigation={navigation} />
      </SafeAreaView>
    );
  }

  // ========================================================
  // 1E. SUB-VIEW: CONFIRM CUSTOMER LEADS (ACT + CUS)
  // ========================================================
  if (selectedCategory?.id === 'confirm_customer') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <ConfirmCustomerLeadsView
          onBack={() => {
            setSelectedCategory(null);
            setSearchQuery('');
          }}
          navigation={navigation}
        />
        <BottomNavBar activeTab="booking" navigation={navigation} />
      </SafeAreaView>
    );
  }

  // ========================================================
  // 1F. SUB-VIEW: CONFIRM PAX LEADS (ACT + PAX + Potentials + Pax Docs)
  // ========================================================
  if (selectedCategory?.id === 'confirm_pax') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <ConfirmPaxLeadsView
          onBack={() => {
            setSelectedCategory(null);
            setSearchQuery('');
          }}
          navigation={navigation}
        />
        <BottomNavBar activeTab="booking" navigation={navigation} />
      </SafeAreaView>
    );
  }

  // ========================================================
  // 1G. SUB-VIEW: CONFIRM PAYMENT LEADS (ACT + CPY + Potentials + Negotiations)
  // ========================================================
  if (selectedCategory?.id === 'confirm_payment') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <ConfirmPaymentLeadsView
          onBack={() => {
            setSelectedCategory(null);
            setSearchQuery('');
          }}
          navigation={navigation}
        />
        <BottomNavBar activeTab="booking" navigation={navigation} />
      </SafeAreaView>
    );
  }

  // ========================================================
  // 1G-B. SUB-VIEW: REQUIREMENT LEADS (ACT + REQ)
  // ========================================================
  if (selectedCategory?.id === 'requirement') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <RequirementLeadsView
          onBack={() => {
            setSelectedCategory(null);
            setSearchQuery('');
          }}
          navigation={navigation}
        />
        <BottomNavBar activeTab="booking" navigation={navigation} />
      </SafeAreaView>
    );
  }

  // ========================================================
  // 1H. SUB-VIEW: PAYMENT LEADS (ACT + PAY)
  // ========================================================
  if (selectedCategory?.id === 'payment') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <PaymentLeadsView
          onBack={() => {
            setSelectedCategory(null);
            setSearchQuery('');
          }}
          navigation={navigation}
        />
        <BottomNavBar activeTab="booking" navigation={navigation} />
      </SafeAreaView>
    );
  }

  // ========================================================
  // 1I. SUB-VIEW: CLOSED LEADS (CLS || (ACT + CLS))
  // ========================================================
  if (selectedCategory?.id === 'closed') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <ClosedLeadsView
          onBack={() => {
            setSelectedCategory(null);
            setSearchQuery('');
          }}
          navigation={navigation}
        />
        <BottomNavBar activeTab="booking" navigation={navigation} />
      </SafeAreaView>
    );
  }

  // ========================================================
  // 1B. SUB-VIEW: LEADS LIST FOR OTHER SELECTED CATEGORIES
  // ========================================================
  if (selectedCategory) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        {/* Top Navigation */}
        <View style={styles.topNav}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              setSelectedCategory(null);
              setSearchQuery('');
            }}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather name="arrow-left" size={20} color="#0F172A" />
          </TouchableOpacity>
          <Text style={styles.navTitle} numberOfLines={1}>
            {selectedCategory.displayLabel}
          </Text>
          <View style={styles.navPlaceholder} />
        </View>

        <ScrollView
          style={styles.flex1}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing || isTripsLoading}
              onRefresh={onRefresh}
              colors={[C.primary]}
            />
          }
        >
          {/* Header Orange Banner */}
          <View style={styles.banner}>
            <Text style={styles.bannerTitle}>{selectedCategory.displayLabel}</Text>
            <Text style={styles.bannerSubtitle}>
              {categoryLeads.length} {categoryLeads.length === 1 ? 'record' : 'records'} found
            </Text>
          </View>

          {/* Search Box */}
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color="#94A3B8" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name, destination, phone..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Feather name="x-circle" size={16} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>

          {/* Quick Category Switcher Horizontal Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipsScroll}
            contentContainerStyle={styles.chipsContent}
          >
            {BOOKING_CATEGORIES.map(cat => {
              const isActive = selectedCategory.id === cat.id;
              const count = getCategoryCount(cat.id);
              return (
                <TouchableOpacity
                  key={cat.id}
                  activeOpacity={0.75}
                  style={[styles.chip, isActive && styles.chipActive]}
                  onPress={() => {
                    setSelectedCategory(cat);
                    setSearchQuery('');
                  }}
                >
                  <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                    {cat.displayLabel.replace('\n', ' ')} ({count})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Filter Pills (All / Packages / Hotels) */}
          <View style={styles.filterPillsRow}>
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'package', label: 'Packages' },
                { key: 'hotel', label: 'Hotels' },
              ] as const
            ).map(tab => {
              const isActive = filterType === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  activeOpacity={0.8}
                  onPress={() => setFilterType(tab.key)}
                  style={[styles.filterPill, isActive && styles.filterPillActive]}
                >
                  <Text style={[styles.filterPillText, isActive && styles.filterPillTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Leads List / Loading / Empty */}
          {isTripsLoading && !refreshing && categoryLeads.length === 0 ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={C.primary} />
              <Text style={styles.loadingText}>Fetching leads...</Text>
            </View>
          ) : displayedLeads.length === 0 ? (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name={selectedCategory.icon} size={42} color={C.primary} />
              </View>
              <Text style={styles.emptyTitle}>No records found</Text>
              <Text style={styles.emptyDesc}>
                {searchQuery.trim()
                  ? `No leads matched "${searchQuery}". Try a different keyword.`
                  : `Currently there are no leads in the "${selectedCategory.displayLabel}" stage.`}
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  setSelectedCategory(BOOKING_CATEGORIES[0]);
                  setSearchQuery('');
                }}
                style={styles.exploreBtn}
              >
                <Ionicons name="documents-outline" size={17} color="#fff" style={{ marginRight: 6 }} />
                <Text style={styles.exploreBtnText}>View All Leads</Text>
              </TouchableOpacity>
            </View>
          ) : (
            displayedLeads.map((item, index) => {
              const b = safeParse(item.bookingDetails, {});
              const pDetails = safeParse(item.paxDetails, {});
              const sRates = safeParse(item.savedRates, {});
              const parsedReq = safeParse(item.requirements, {});
              const reqIti = parsedReq?.itinerary?.itineraryArr?.[0] || {};
              const paxList = Array.isArray(pDetails)
                ? pDetails
                : Array.isArray(pDetails?.paxArr)
                ? pDetails.paxArr
                : [];
              const adultCount = Number(reqIti.adultCount || reqIti.adults || b.adultCount || b.adults || 0);
              const kidCount = Number(reqIti.kidCount || reqIti.kids || b.kidCount || b.kids || 0);
              const infantCount = Number(reqIti.infantCount || reqIti.infants || b.infantCount || b.infants || 0);
              const totalPax = adultCount + kidCount + infantCount || b.guests || paxList.length || 1;
              const badge = getStatusBadge(item.status, item.assignStatus);
              const cityName = getCityName(b.destination);

              const title =
                b.packageName ||
                b.hotelName ||
                cityName ||
                'Travel Lead';

              const checkInStr = b.startDate || b.checkIn || b.journeyDate || null;
              const checkOutStr = b.endDate || b.checkOut || null;

              const amount =
                sRates?.itiTotal ||
                b.totalAmount ||
                b.price ||
                b.quotationPrice ||
                b.budget ||
                null;

              const customerName = b.name || b.customerName || item.customerName;

              return (
                <View key={item.id || index} style={styles.tripCard}>
                  {/* Header Row */}
                  <View style={styles.cardHeader}>
                    <View style={[styles.statusPill, { backgroundColor: badge.bg }]}>
                      <Ionicons
                        name={badge.icon}
                        size={13}
                        color={badge.text}
                        style={{ marginRight: 4 }}
                      />
                      <Text style={[styles.statusPillText, { color: badge.text }]}>
                        {badge.label}
                      </Text>
                    </View>
                  </View>

                  {/* Title */}
                  <Text style={styles.tripTitle} numberOfLines={2}>
                    {title}
                  </Text>

                  {/* Customer / Destination */}
                  {customerName ? (
                    <View style={styles.customerRow}>
                      <Ionicons name="person-outline" size={13} color="#64748B" style={{ marginRight: 4 }} />
                      <Text style={styles.customerText} numberOfLines={1}>
                        {customerName} {b.mobile ? `· ${b.mobile}` : ''}
                      </Text>
                    </View>
                  ) : null}

                  {cityName ? (
                    <View style={styles.destRow}>
                      <Ionicons name="location-outline" size={13} color="#64748B" style={{ marginRight: 4 }} />
                      <Text style={styles.destText} numberOfLines={1}>
                        {cityName} {b.travelType ? `· ${b.travelType}` : ''}
                      </Text>
                    </View>
                  ) : null}

                  <View style={styles.divider} />

                  {/* Details Grid */}
                  <View style={styles.detailsRow}>
                    {checkInStr ? (
                      <View style={styles.detailItem}>
                        <Text style={styles.detailLabel}>DATES</Text>
                        <Text style={styles.detailVal}>
                          {checkInStr}
                          {checkOutStr ? ` - ${checkOutStr}` : ''}
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.detailItem}>
                        <Text style={styles.detailLabel}>CREATED</Text>
                        <Text style={styles.detailVal}>
                          {item.createdAt ? fmtDate(new Date(item.createdAt)) : 'Recent'}
                        </Text>
                      </View>
                    )}

                    <View style={styles.detailItem}>
                      <Text style={styles.detailLabel}>GUESTS</Text>
                      <Text style={styles.detailVal}>
                        {totalPax} Guest(s)
                        {b.rooms ? ` · ${b.rooms} Room(s)` : ''}
                      </Text>
                    </View>
                  </View>

                  {/* Footer Price & View Action */}
                  <View style={styles.cardFooter}>
                    <View>
                      <Text style={styles.priceLabel}>Total Amount</Text>
                      <Text style={styles.priceVal}>
                        {amount ? `₹${formatAmount(amount)}` : 'Custom Quote'}
                      </Text>
                    </View>

                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => setSelectedTrip(item)}
                      style={styles.detailsBtn}
                    >
                      <Text style={styles.detailsBtnText}>View Details</Text>
                      <Feather name="chevron-right" size={15} color={C.primary} />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>

        {/* Lead Detail Modal */}
        {renderDetailModal(selectedTrip, () => setSelectedTrip(null))}

        {/* Fixed Bottom Navigation Bar */}
        <BottomNavBar activeTab="booking" navigation={navigation} />
      </SafeAreaView>
    );
  }

  // ========================================================
  // 2. MAIN VIEW: BOOKING DETAILS GRID (Styled exactly like Account)
  // ========================================================
  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <Header onMenuPress={() => setMenuOpen(true)} />

      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || isTripsLoading}
            onRefresh={onRefresh}
            colors={[C.primary]}
          />
        }
      >
        {/* Main Card: Booking Details */}
        <View style={styles.card}>
          {/* Section Header with Left Orange Accent Bar */}
          <View style={styles.sectionHeader}>
            <View style={styles.accentBar} />
            <Text style={styles.sectionTitle}>Booking Details</Text>
          </View>

          {/* 3x3 Grid of Booking Details Options */}
          <View style={styles.grid}>
            {BOOKING_CATEGORIES.map(cat => {
              const count = getCategoryCount(cat.id);
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={styles.gridItem}
                  activeOpacity={0.7}
                  onPress={() => {
                    setSelectedCategory(cat);
                    setSearchQuery('');
                  }}
                >
                  <View style={styles.iconCircle}>
                    <Ionicons name={cat.icon} size={24} color="#EA580C" />
                    {count > 0 && (
                      <View style={styles.countBadge}>
                        <Text style={styles.countBadgeText}>
                          {count > 99 ? '99+' : count}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.itemLabel} numberOfLines={2}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Overview Stats Card */}
        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <View style={styles.accentBar} />
            <Text style={styles.sectionTitle}>Overview</Text>
          </View>

          <View style={styles.overviewGrid}>
            <TouchableOpacity
              activeOpacity={0.75}
              style={[styles.overviewItem, { backgroundColor: '#FFF7ED', borderColor: '#FED7AA' }]}
              onPress={() => setSelectedCategory(BOOKING_CATEGORIES[0])}
            >
              <Text style={[styles.overviewNum, { color: '#EA580C' }]}>{totalCount}</Text>
              <Text style={styles.overviewLabel}>Total Leads</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              style={[styles.overviewItem, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}
              onPress={() => setSelectedCategory(BOOKING_CATEGORIES[1])}
            >
              <Text style={[styles.overviewNum, { color: '#16A34A' }]}>{activeCount}</Text>
              <Text style={styles.overviewLabel}>Active Pipeline</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              style={[styles.overviewItem, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}
              onPress={() => setSelectedCategory(BOOKING_CATEGORIES[8])}
            >
              <Text style={[styles.overviewNum, { color: '#DC2626' }]}>{closedCount}</Text>
              <Text style={styles.overviewLabel}>Closed</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Menu Sheet */}
      <MenuSheet
        visible={menuOpen}
        favCount={0}
        onClose={() => setMenuOpen(false)}
        onSaved={() => {
          setMenuOpen(false);
          navigation.navigate('Home', { favOnly: true });
        }}
        onProfile={() => {
          setMenuOpen(false);
          navigation.navigate('MyProfile');
        }}
        onUtility={() => {
          setMenuOpen(false);
          navigation.navigate('Utility');
        }}
        onLogout={handleLogout}
      />

      {/* Fixed Bottom Navigation Bar */}
      <BottomNavBar activeTab="booking" navigation={navigation} />
    </SafeAreaView>
  );
}

// Helper to render detailed modal
function renderDetailModal(selectedTrip: any, onClose: () => void) {
  if (!selectedTrip) return null;
  const b = safeParse(selectedTrip.bookingDetails, {});
  const pDetails = safeParse(selectedTrip.paxDetails, {});
  const pax = Array.isArray(pDetails)
    ? pDetails
    : Array.isArray(pDetails?.paxArr)
    ? pDetails.paxArr
    : [];
  const badge = getStatusBadge(selectedTrip.status, selectedTrip.assignStatus);

  return (
    <Modal
      visible={!!selectedTrip}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>Lead Details</Text>
              {b.name ? <Text style={styles.modalSub}>{b.name}</Text> : null}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
            {/* Status Section */}
            <View style={styles.modalSection}>
              <Text style={styles.sectionHeading}>STATUS</Text>
              <View style={[styles.statusPill, { backgroundColor: badge.bg, alignSelf: 'flex-start', paddingVertical: 5, paddingHorizontal: 12 }]}>
                <Ionicons name={badge.icon} size={14} color={badge.text} style={{ marginRight: 6 }} />
                <Text style={[styles.statusPillText, { color: badge.text, fontSize: 13 }]}>{badge.label}</Text>
              </View>
            </View>

            {/* Trip Info */}
            <View style={styles.modalSection}>
              <Text style={styles.sectionHeading}>TRIP INFORMATION</Text>
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Package / Hotel</Text>
                <Text style={styles.infoVal}>
                  {b.packageName || b.hotelName || b.destination || 'N/A'}
                </Text>
              </View>
              {b.checkIn && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoKey}>Check In</Text>
                  <Text style={styles.infoVal}>{fmtDate(new Date(b.checkIn))}</Text>
                </View>
              )}
              {b.checkOut && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoKey}>Check Out</Text>
                  <Text style={styles.infoVal}>{fmtDate(new Date(b.checkOut))}</Text>
                </View>
              )}
              {b.journeyDate && !b.checkIn && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoKey}>Journey Date</Text>
                  <Text style={styles.infoVal}>{fmtDate(new Date(b.journeyDate))}</Text>
                </View>
              )}
              {b.guests && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoKey}>Total Guests</Text>
                  <Text style={styles.infoVal}>{b.guests}</Text>
                </View>
              )}
              {b.rooms && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoKey}>Total Rooms</Text>
                  <Text style={styles.infoVal}>{b.rooms}</Text>
                </View>
              )}
            </View>

            {/* Customer Info */}
            {(b.name || b.mobile || b.email || b.address) && (
              <View style={styles.modalSection}>
                <Text style={styles.sectionHeading}>CUSTOMER INFORMATION</Text>
                {b.name && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Name</Text>
                    <Text style={styles.infoVal}>{b.name}</Text>
                  </View>
                )}
                {b.mobile && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Mobile</Text>
                    <Text style={styles.infoVal}>{b.mobile}</Text>
                  </View>
                )}
                {b.email && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Email</Text>
                    <Text style={styles.infoVal}>{b.email}</Text>
                  </View>
                )}
                {b.address && (
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Address</Text>
                    <Text style={styles.infoVal}>{b.address}</Text>
                  </View>
                )}
              </View>
            )}

            {/* Pax Details */}
            {Array.isArray(pax) && pax.length > 0 && (
              <View style={styles.modalSection}>
                <Text style={styles.sectionHeading}>
                  TRAVELLER INFORMATION ({pax.length})
                </Text>
                {pax.map((p: any, idx: number) => (
                  <View key={idx} style={styles.paxItem}>
                    <Text style={styles.paxName}>
                      {idx + 1}. {p.title ? `${p.title} ` : ''}
                      {p.firstName} {p.lastName}
                    </Text>
                    <Text style={styles.paxMeta}>
                      {p.gender || 'N/A'} · Age: {p.age || 'N/A'}
                      {p.dob ? ` · DOB: ${p.dob}` : ''}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onClose}
            style={styles.modalCloseBtn}
          >
            <Text style={styles.modalCloseBtnText}>Close</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },

  // Account-style Card & Grid
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...shadow,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  accentBar: {
    width: 4,
    height: 18,
    borderRadius: 2,
    backgroundColor: '#EA580C',
    marginRight: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  gridItem: {
    width: '33.333%',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  iconCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    position: 'relative',
  },
  countBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    backgroundColor: '#EA580C',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  countBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  itemLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    textAlign: 'center',
    lineHeight: 16,
  },

  // Overview Stats
  overviewGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  overviewItem: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  overviewNum: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  overviewLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    textAlign: 'center',
  },

  // Subview Nav
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? Math.max(StatusBar.currentHeight || 0, 36) + 16 : 16,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  navPlaceholder: {
    width: 36,
  },

  // Orange Banner
  banner: {
    backgroundColor: '#EA580C',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginBottom: 14,
  },
  bannerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#FED7AA',
    marginTop: 2,
  },

  // Search Box
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    paddingVertical: 0,
  },

  // Horizontal Quick Switch Chips
  chipsScroll: {
    marginBottom: 12,
  },
  chipsContent: {
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipActive: {
    backgroundColor: '#EA580C',
    borderColor: '#EA580C',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // Filter Pills (Packages / Hotels)
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterPillActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  filterPillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // Lead Cards
  tripCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  leadBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  leadBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  tripTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 21,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  customerText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  destRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  destText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  detailItem: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  detailVal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  priceLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '500',
  },
  priceVal: {
    fontSize: 16,
    fontWeight: '800',
    color: '#EA580C',
    marginTop: 1,
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  detailsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EA580C',
    marginRight: 2,
  },

  // Loading & Empty
  loadingBox: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 10,
    fontWeight: '500',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 10,
    ...shadow,
  },
  emptyIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
    paddingHorizontal: 12,
  },
  exploreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EA580C',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    ...shadow,
  },
  exploreBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSection: {
    marginBottom: 14,
    padding: 14,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F6',
  },
  infoKey: {
    fontSize: 12,
    color: '#64748B',
  },
  infoVal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },
  paxItem: {
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F6',
  },
  paxName: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#0F172A',
  },
  paxMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  modalCloseBtn: {
    backgroundColor: '#EA580C',
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  modalCloseBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
