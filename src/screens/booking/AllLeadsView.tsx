// @ts-nocheck
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  RefreshControl,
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
import {
  fetchAllCities,
  fetchLeadCounts,
  fetchMyLeads,
} from '../../slice/tourSlice';
import { RootState } from '../../store';
import { formatAmount } from '../tour/components/helpers';
import { C, shadow } from '../tour/components/theme';
import { B2BLeadDetailsView } from './B2BLeadDetailsView';

interface AllLeadsViewProps {
  onBack: () => void;
  navigation?: any;
  title?: string;
  emptyIcon?: string;
  emptyDesc?: string;
  leadFilter?: (lead: any) => boolean;
  onPreviewPress?: (lead: any) => void;
  hideApproveAction?: boolean;
  previewLabel?: string;
  previewIcon?: string;
  previewTone?: 'amber' | 'blue';
  secondaryActionLabel?: string;
  secondaryActionIcon?: string;
  secondaryActionTone?: 'blue' | 'orange' | 'purple';
  onSecondaryActionPress?: (lead: any) => void;
}

const RANGES = [
  'All Time',
  'Today',
  'Yesterday',
  'This Week',
  'Last Week',
  'This Month',
  'Last Month',
  'This Year',
  'Custom',
];

const FILTERS = ['All', 'Paid', 'Unpaid', 'Overdue'];
const PER_PAGE_OPTIONS = [10, 25, 50, 100, 200];

const safeParse = (val: any, fallback: any = {}) => {
  if (!val) return fallback;
  let current = val;
  let tries = 0;
  while (typeof current === 'string' && tries < 3) {
    try {
      current = JSON.parse(current);
      tries++;
    } catch {
      return fallback;
    }
  }
  return current && typeof current === 'object' ? current : fallback;
};

const formatLeadDateTime = (dateStr?: string) => {
  if (!dateStr) return { date: '-', time: '-' };
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return { date: '-', time: '-' };
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    return {
      date: `${yyyy}/${mm}/${dd}`,
      time: `${hh}:${min}:${ss}`,
    };
  } catch {
    return { date: '-', time: '-' };
  }
};

const formatDisplayPrice = (val: any) => {
  if (val === null || val === undefined || val === '' || val === 'N/A') {
    return 'N/A';
  }
  const num = parseFloat(String(val).replace(/[₹,\s]/g, ''));
  if (isNaN(num)) return String(val);
  return `₹${formatAmount(val)}`;
};

const getAssignStageBadge = (assignStatus?: string, status?: string) => {
  const a = (assignStatus || '').trim().toUpperCase();
  const s = (status || '').trim().toUpperCase();

  if (a === 'CLS' || s === 'CLS') {
    return { label: 'Closed', bg: '#FEE2E2', text: '#B91C1C', border: '#FECACA' };
  }
  if (a === 'PAY') {
    return { label: 'Payment', bg: '#DCFCE7', text: '#15803D', border: '#BBF7D0' };
  }
  if (a === 'CPY') {
    return { label: 'Confirm Payment', bg: '#E0E7FF', text: '#4338CA', border: '#C7D2FE' };
  }
  if (a === 'REQ') {
    return { label: 'Requirement', bg: '#CCFBF1', text: '#0F766E', border: '#99F6E4' };
  }
  if (a === 'PAX') {
    return { label: 'Confirm Pax', bg: '#F3E8FF', text: '#7E22CE', border: '#E9D5FF' };
  }
  if (a === 'CUS') {
    return { label: 'Confirm Customer', bg: '#CFFAFE', text: '#0E7490', border: '#A5F3FC' };
  }
  if (a === 'POT') {
    return { label: 'Potential', bg: '#FFF7ED', text: '#EA580C', border: '#FED7AA' };
  }
  if (a === 'FOLL') {
    return { label: 'Follow-up', bg: '#FEF2F2', text: '#DC2626', border: '#FECACA' };
  }
  if (a === 'ASS') {
    return { label: 'Assigned', bg: '#FEFCE8', text: '#A16207', border: '#FEF08A' };
  }
  if (a === 'NL') {
    return { label: 'Unassigned', bg: '#F0FDF4', text: '#15803D', border: '#BBF7D0' };
  }
  return { label: status || 'ACT', bg: '#DCFCE7', text: '#15803D', border: '#BBF7D0' };
};

export const AllLeadsView: React.FC<AllLeadsViewProps> = ({
  onBack,
  navigation,
  title = 'All Leads',
  emptyIcon = 'documents-outline',
  emptyDesc,
  leadFilter,
  onPreviewPress,
  previewLabel = 'Preview',
  previewIcon = 'eye-outline',
  previewTone = 'amber',
  secondaryActionLabel,
  secondaryActionIcon,
  secondaryActionTone = 'blue',
  onSecondaryActionPress,
}) => {
  const dispatch = useDispatch();
  const { myLeads, isMyLeadsLoading, allCity, leadCounts } = useSelector(
    (state: RootState) => state.tour
  );

  const [refreshing, setRefreshing] = useState(false);
  const [searchStr, setSearchStr] = useState('');
  const [selectedRange, setSelectedRange] = useState('All Time');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const [rangeModalOpen, setRangeModalOpen] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [perPageModalOpen, setPerPageModalOpen] = useState(false);

  const [dataPerPage, setDataPerPage] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);
  const [showTotal, setShowTotal] = useState(true);
  const [previewLead, setPreviewLead] = useState<any | null>(null);
  const [detailsLead, setDetailsLead] = useState<any | null>(null);

  // Fetch all 3 required APIs on mount
  const loadData = useCallback(async () => {
    await Promise.all([
      dispatch(fetchMyLeads() as any),
      dispatch(fetchAllCities() as any),
      dispatch(fetchLeadCounts() as any),
    ]);
  }, [dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  // Helper to resolve city name from ID
  const getCityName = useCallback(
    (id: any) => {
      if (!id) return '-';
      if (isNaN(Number(id))) return String(id);
      if (!allCity || allCity.length === 0) return '-';
      const foundCity = allCity.find((c: any) => Number(c.id) === Number(id));
      return foundCity ? foundCity.cityName : 'NA';
    },
    [allCity]
  );

  // 8 Dynamic Stats Cards matching web AllLeads
  const stats = useMemo(
    () => [
      {
        title: 'Total Lead',
        value: leadCounts?.totalLead ?? (Array.isArray(myLeads) ? myLeads.length : 0),
        icon: 'people-outline',
        bg: '#EFF6FF',
        color: '#2563EB',
        border: '#BFDBFE',
      },
      {
        title: 'Unassign',
        value: leadCounts?.unassign ?? 0,
        icon: 'person-remove-outline',
        bg: '#F0FDF4',
        color: '#16A34A',
        border: '#BBF7D0',
      },
      {
        title: 'Assign',
        value: leadCounts?.assign ?? 0,
        icon: 'person-add-outline',
        bg: '#FEFCE8',
        color: '#CA8A04',
        border: '#FEF08A',
      },
      {
        title: 'Follow-up',
        value: leadCounts?.followUp ?? 0,
        icon: 'call-outline',
        bg: '#FEF2F2',
        color: '#DC2626',
        border: '#FECACA',
      },
      {
        title: 'Potential',
        value: leadCounts?.potential ?? 0,
        icon: 'star-outline',
        bg: '#FFF7ED',
        color: '#EA580C',
        border: '#FED7AA',
      },
      {
        title: 'Confirmation',
        value: leadCounts?.confirmation ?? 0,
        icon: 'thumbs-up-outline',
        bg: '#ECFDF5',
        color: '#059669',
        border: '#A7F3D0',
      },
      {
        title: 'Invoice',
        value: leadCounts?.invoice ?? 0,
        icon: 'document-text-outline',
        bg: '#FAF5FF',
        color: '#9333EA',
        border: '#E9D5FF',
      },
      {
        title: 'Closed',
        value: leadCounts?.closed ?? 0,
        icon: 'archive-outline',
        bg: '#FEF2F2',
        color: '#B91C1C',
        border: '#FECACA',
      },
    ],
    [leadCounts, myLeads]
  );

  // Data Mapping + Search + Date Range + Filter logic
  const mappedData = useMemo(() => {
    if (!Array.isArray(myLeads) || myLeads.length === 0) return [];

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const baseLeads = leadFilter ? myLeads.filter(leadFilter) : myLeads;

    const mapped = baseLeads.map((lead: any) => {
      const bDetails = safeParse(lead.bookingDetails, {});
      const pDetails = safeParse(lead.paxDetails, {});
      const sRates = safeParse(lead.savedRates, {});
      const parsedReq = safeParse(lead.requirements, {});

      const reqIti = parsedReq?.itinerary?.itineraryArr?.[0] || {};
      const adultCount = Number(
        reqIti.adultCount || reqIti.adults || bDetails.adultCount || bDetails.adults || 0
      );
      const kidCount = Number(
        reqIti.kidCount || reqIti.kids || bDetails.kidCount || bDetails.kids || 0
      );
      const infantCount = Number(
        reqIti.infantCount || reqIti.infants || bDetails.infantCount || bDetails.infants || 0
      );
      const totalPax = adultCount + kidCount + infantCount;

      const createdDT = formatLeadDateTime(lead.createdAt);
      const updatedDT = formatLeadDateTime(lead.updatedAt);

      const destinationName = getCityName(bDetails.destination);

      return {
        ...lead,
        bDetails,
        pDetails,
        sRates,
        parsedReq,
        customerName: bDetails.name || 'N/A',
        email: bDetails.email || 'N/A',
        phone: bDetails.mobile || 'N/A',
        address: bDetails.address || '',
        travelType: bDetails.travelType || 'N/A',
        startDate: bDetails.startDate || bDetails.checkIn || bDetails.journeyDate || 'N/A',
        endDate: bDetails.endDate || bDetails.checkOut || 'N/A',
        budget: bDetails.budget ?? 'N/A',
        destinationId: bDetails.destination,
        destinationName,
        cost: sRates.itiTotal ?? 'N/A',
        adultCount,
        kidCount,
        infantCount,
        totalPax,
        createdDate: createdDT.date,
        createdTime: createdDT.time,
        updatedDate: updatedDT.date,
        updatedTime: updatedDT.time,
      };
    });

    return mapped.filter((lead: any) => {
      // 1. Search filter (ID, customerName, email, phone, destinationName)
      if (searchStr.trim()) {
        const q = searchStr.toLowerCase().trim();
        const matchId = String(lead.id || '').includes(q);
        const matchName = (lead.customerName || '').toLowerCase().includes(q);
        const matchEmail = (lead.email || '').toLowerCase().includes(q);
        const matchPhone = (lead.phone || '').toLowerCase().includes(q);
        const matchDest = (lead.destinationName || '').toLowerCase().includes(q);
        if (!matchId && !matchName && !matchEmail && !matchPhone && !matchDest) {
          return false;
        }
      }

      // 2. Date Range Filter
      if (selectedRange !== 'All Time' && lead.createdAt) {
        const cDate = new Date(lead.createdAt);
        if (!isNaN(cDate.getTime())) {
          if (selectedRange === 'Today') {
            if (cDate < startOfToday) return false;
          } else if (selectedRange === 'Yesterday') {
            const yest = new Date(startOfToday);
            yest.setDate(yest.getDate() - 1);
            if (cDate < yest || cDate >= startOfToday) return false;
          } else if (selectedRange === 'This Week') {
            const weekStart = new Date(startOfToday);
            weekStart.setDate(weekStart.getDate() - weekStart.getDay());
            if (cDate < weekStart) return false;
          } else if (selectedRange === 'Last Week') {
            const thisWeekStart = new Date(startOfToday);
            thisWeekStart.setDate(thisWeekStart.getDate() - thisWeekStart.getDay());
            const lastWeekStart = new Date(thisWeekStart);
            lastWeekStart.setDate(lastWeekStart.getDate() - 7);
            if (cDate < lastWeekStart || cDate >= thisWeekStart) return false;
          } else if (selectedRange === 'This Month') {
            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
            if (cDate < monthStart) return false;
          } else if (selectedRange === 'Last Month') {
            const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
            const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            if (cDate < lastMonthStart || cDate >= thisMonthStart) return false;
          } else if (selectedRange === 'This Year') {
            const yearStart = new Date(now.getFullYear(), 0, 1);
            if (cDate < yearStart) return false;
          } else if (selectedRange === 'Custom') {
            if (fromDate) {
              const fDate = new Date(fromDate);
              if (!isNaN(fDate.getTime()) && cDate < fDate) return false;
            }
            if (toDate) {
              const tDate = new Date(toDate);
              tDate.setHours(23, 59, 59, 999);
              if (!isNaN(tDate.getTime()) && cDate > tDate) return false;
            }
          }
        }
      }

      // 3. Filter By (Paid / Unpaid / Overdue)
      if (selectedFilter !== 'All') {
        const aStatus = (lead.assignStatus || '').toUpperCase();
        if (selectedFilter === 'Paid' && aStatus !== 'PAY' && aStatus !== 'CPY') {
          return false;
        }
        if (selectedFilter === 'Unpaid' && (aStatus === 'PAY' || aStatus === 'CPY' || aStatus === 'CLS')) {
          return false;
        }
        if (selectedFilter === 'Overdue') {
          if (!lead.startDate || lead.startDate === 'N/A') return false;
          const sDate = new Date(lead.startDate);
          if (isNaN(sDate.getTime()) || sDate >= now || aStatus === 'PAY' || aStatus === 'CLS') {
            return false;
          }
        }
      }

      return true;
    });
  }, [myLeads, leadFilter, searchStr, selectedRange, fromDate, toDate, selectedFilter, getCityName]);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchStr, selectedRange, selectedFilter, fromDate, toDate, dataPerPage]);

  // Pagination logic
  const totalRows = mappedData.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / dataPerPage));
  const startIndex = (currentPage - 1) * dataPerPage;
  const endIndex = Math.min(startIndex + dataPerPage, totalRows);
  const currentData = mappedData.slice(startIndex, endIndex);

  const handlePrev = () => {
    if (currentPage > 1) setCurrentPage((p) => p - 1);
  };

  const handleNext = () => {
    if (currentPage < totalPages) setCurrentPage((p) => p + 1);
  };

  const handleOpenLeadDetails = useCallback(
    (lead: any) => {
      if (onPreviewPress) {
        onPreviewPress(lead);
      } else {
        setDetailsLead(lead);
      }
    },
    [onPreviewPress]
  );

  const handleCreateLead = () => {
    if (navigation) {
      navigation.navigate('Home');
    }
  };

  if (detailsLead) {
    return (
      <B2BLeadDetailsView
        leadId={detailsLead.id}
        statusParam={detailsLead.assignStatus || 'ALL'}
        onBack={() => setDetailsLead(null)}
        navigation={navigation}
      />
    );
  }

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topNav}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onBack}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="arrow-left" size={20} color="#0F172A" />
        </TouchableOpacity>

        <Text style={styles.navTitle}>{title}</Text>

        <View style={styles.navPlaceholder} />
      </View>

      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing || isMyLeadsLoading}
            onRefresh={onRefresh}
            colors={[C.primary]}
          />
        }
      >
        {/* Orange Gradient-Style Header Banner */}
        <View style={styles.banner}>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>{title}</Text>
            <Text style={styles.bannerSubtitle}>
              Showing {totalRows} {totalRows === 1 ? 'lead' : 'leads'} · Page {currentPage} of {totalPages}
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleCreateLead}
            style={styles.bannerCreateBtn}
          >
            <Text style={styles.bannerCreateText}>+ Create Lead</Text>
          </TouchableOpacity>
        </View>

        {/* 8 Dynamic Stats Cards (4 x 2 Grid from fetchLeadCounts) */}
        <View style={styles.statsGrid}>
          {stats.map((item, idx) => (
            <View
              key={idx}
              style={[
                styles.statCard,
                { backgroundColor: item.bg, borderColor: item.border },
              ]}
            >
              <View style={styles.statTopRow}>
                <Ionicons name={item.icon} size={14} color={item.color} />
                <Text style={[styles.statVal, { color: item.color }]}>
                  {item.value}
                </Text>
              </View>
              <Text
                style={styles.statLabel}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {item.title}
              </Text>
            </View>
          ))}
        </View>

        {/* Filter Controls Row (Date Range + Filter By) */}
        <View style={styles.controlsRow}>
          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.dropdownBtn}
            onPress={() => setRangeModalOpen(true)}
          >
            <Feather name="calendar" size={14} color="#EA580C" />
            <Text style={styles.dropdownBtnText} numberOfLines={1}>
              {selectedRange}
            </Text>
            <Feather name="chevron-down" size={14} color="#64748B" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.dropdownBtn}
            onPress={() => setFilterModalOpen(true)}
          >
            <Feather name="filter" size={14} color="#EA580C" />
            <Text style={styles.dropdownBtnText} numberOfLines={1}>
              Filter: {selectedFilter}
            </Text>
            <Feather name="chevron-down" size={14} color="#64748B" />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color="#94A3B8" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by customer name, city..."
            placeholderTextColor="#94A3B8"
            value={searchStr}
            onChangeText={setSearchStr}
          />
          {searchStr.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchStr('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Active Custom Date Indicator */}
        {selectedRange === 'Custom' && (fromDate || toDate) ? (
          <View style={styles.customRangeBadge}>
            <Text style={styles.customRangeText}>
              Custom Range: {fromDate || 'Start'} to {toDate || 'Now'}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setSelectedRange('All Time');
                setFromDate('');
                setToDate('');
              }}
            >
              <Text style={styles.customRangeClear}>Clear</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Lead Cards List */}
        {isMyLeadsLoading && !refreshing && currentData.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={C.primary} />
            <Text style={styles.loadingText}>Loading Leads...</Text>
          </View>
        ) : currentData.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name={emptyIcon} size={38} color={C.primary} />
            </View>
            <Text style={styles.emptyTitle}>No Leads Found</Text>
            <Text style={styles.emptyDesc}>
              {searchStr.trim() || selectedRange !== 'All Time' || selectedFilter !== 'All'
                ? 'Try clearing your search or changing date/status filters.'
                : emptyDesc || 'No leads have been created yet. Tap Create Lead to get started.'}
            </Text>
            {(searchStr.trim() || selectedRange !== 'All Time' || selectedFilter !== 'All') && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  setSearchStr('');
                  setSelectedRange('All Time');
                  setSelectedFilter('All');
                  setFromDate('');
                  setToDate('');
                }}
                style={styles.resetFilterBtn}
              >
                <Text style={styles.resetFilterBtnText}>Reset All Filters</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          currentData.map((lead: any) => {
            const stage = getAssignStageBadge(lead.assignStatus, lead.status);

            return (
              <TouchableOpacity
                key={lead.id}
                activeOpacity={0.9}
                onPress={() => handleOpenLeadDetails(lead)}
                style={styles.leadCard}
              >
                {/* Row 1: Stage Pill + Status Badge */}
                <View style={styles.cardHeader}>
                  <View style={styles.cardHeaderLeft}>
                    <View
                      style={[
                        styles.stageBadge,
                        { backgroundColor: stage.bg, borderColor: stage.border },
                      ]}
                    >
                      <Text style={[styles.stageBadgeText, { color: stage.text }]}>
                        {stage.label}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.statusBadge}>
                    <Text style={styles.statusBadgeText}>
                      {lead.status || 'ACT'}
                    </Text>
                  </View>
                </View>

                {/* Row 2: Destination & Travel Details */}
                <View style={styles.travelHeaderBox}>
                  <View style={styles.destIconBox}>
                    <Ionicons name="location" size={16} color="#EA580C" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.destName} numberOfLines={1}>
                      {lead.destinationName}
                    </Text>
                    <Text style={styles.travelSub} numberOfLines={1}>
                      {lead.travelType} · Itinerary
                    </Text>
                  </View>
                </View>

                {/* Row 3: Customer Details */}
                <View style={styles.customerBox}>
                  <View style={styles.customerNameRow}>
                    <Feather name="user" size={13} color="#475569" />
                    <Text style={styles.customerName} numberOfLines={1}>
                      {lead.customerName}
                    </Text>
                  </View>
                  <View style={styles.customerMetaRow}>
                    <View style={styles.metaChip}>
                      <Feather name="mail" size={11} color="#64748B" />
                      <Text style={styles.metaChipText} numberOfLines={1}>
                        {lead.email}
                      </Text>
                    </View>
                    <View style={styles.metaChip}>
                      <Feather name="phone" size={11} color="#64748B" />
                      <Text style={styles.metaChipText} numberOfLines={1}>
                        {lead.phone}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Row 4: Travellers (Adult, Kid, Infant, Total) */}
                <View style={styles.travellersBox}>
                  <View style={styles.travellerItem}>
                    <Ionicons name="person" size={13} color="#2563EB" />
                    <Text style={styles.travellerLabel}>Adult</Text>
                    <Text style={styles.travellerVal}>{lead.adultCount}</Text>
                  </View>
                  <View style={styles.travellerSep} />
                  <View style={styles.travellerItem}>
                    <Ionicons name="person-outline" size={13} color="#EA580C" />
                    <Text style={styles.travellerLabel}>Kid</Text>
                    <Text style={styles.travellerVal}>{lead.kidCount}</Text>
                  </View>
                  <View style={styles.travellerSep} />
                  <View style={styles.travellerItem}>
                    <MaterialCommunityIcons name="baby-face-outline" size={14} color="#7C3AED" />
                    <Text style={styles.travellerLabel}>Infant</Text>
                    <Text style={styles.travellerVal}>{lead.infantCount}</Text>
                  </View>
                  <View style={styles.travellerSep} />
                  <View style={styles.travellerItem}>
                    <Ionicons name="people" size={13} color="#0F172A" />
                    <Text style={styles.travellerLabel}>Total</Text>
                    <Text style={[styles.travellerVal, { color: '#EA580C' }]}>
                      {lead.totalPax}
                    </Text>
                  </View>
                </View>

                {/* Row 5: Travel Dates & Lead Created/Updated Timestamps */}
                <View style={styles.datesGrid}>
                  <View style={styles.dateCol}>
                    <Text style={styles.dateColTitle}>TRAVEL DATE</Text>
                    <Text style={styles.dateLine} numberOfLines={1}>
                      Start: <Text style={styles.dateLineBold}>{lead.startDate}</Text>
                    </Text>
                    <Text style={styles.dateLine} numberOfLines={1}>
                      End: <Text style={styles.dateLineBold}>{lead.endDate}</Text>
                    </Text>
                  </View>

                  <View style={styles.dateColDivider} />

                  <View style={styles.dateCol}>
                    <Text style={styles.dateColTitle}>LEAD / UPDATED</Text>
                    <Text style={styles.dateLine} numberOfLines={1}>
                      {lead.createdDate}{' '}
                      <Text style={styles.pipeSep}>|</Text> {lead.createdTime}
                    </Text>
                    <Text style={styles.dateLine} numberOfLines={1}>
                      {lead.updatedDate}{' '}
                      <Text style={styles.pipeSep}>|</Text> {lead.updatedTime}
                    </Text>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Row 6: Budget / Cost & Action Buttons */}
                <View style={styles.cardFooter}>
                  <View style={styles.priceGroup}>
                    <View style={styles.priceItem}>
                      <Text style={styles.priceTag}>Budget</Text>
                      <Text style={styles.priceValue}>
                        {formatDisplayPrice(lead.budget)}
                      </Text>
                    </View>
                    <View style={styles.priceItem}>
                      <Text style={styles.priceTag}>Cost</Text>
                      <Text style={[styles.priceValue, { color: '#EA580C' }]}>
                        {formatDisplayPrice(lead.cost)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.actionBtns}>
                    {onSecondaryActionPress && secondaryActionLabel ? (
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => onSecondaryActionPress(lead)}
                        style={[
                          styles.previewBtn,
                          secondaryActionTone === 'blue' && {
                            backgroundColor: '#EFF6FF',
                            borderColor: '#BFDBFE',
                          },
                          secondaryActionTone === 'orange' && {
                            backgroundColor: '#FFF7ED',
                            borderColor: '#FED7AA',
                          },
                          secondaryActionTone === 'purple' && {
                            backgroundColor: '#FAF5FF',
                            borderColor: '#E9D5FF',
                          },
                        ]}
                      >
                        <Ionicons
                          name={secondaryActionIcon || 'layers-outline'}
                          size={14}
                          color={
                            secondaryActionTone === 'blue'
                              ? '#2563EB'
                              : secondaryActionTone === 'purple'
                              ? '#7C3AED'
                              : '#EA580C'
                          }
                        />
                        <Text
                          style={[
                            styles.previewBtnText,
                            secondaryActionTone === 'blue' && { color: '#1D4ED8' },
                            secondaryActionTone === 'orange' && { color: '#C2410C' },
                            secondaryActionTone === 'purple' && { color: '#6D28D9' },
                          ]}
                        >
                          {secondaryActionLabel}
                        </Text>
                      </TouchableOpacity>
                    ) : null}

                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => handleOpenLeadDetails(lead)}
                      style={[
                        styles.previewBtn,
                        previewTone === 'blue' && {
                          backgroundColor: '#EFF6FF',
                          borderColor: '#BFDBFE',
                        },
                      ]}
                    >
                      <Ionicons
                        name={previewIcon}
                        size={15}
                        color={previewTone === 'blue' ? '#2563EB' : '#CA8A04'}
                      />
                      <Text
                        style={[
                          styles.previewBtnText,
                          previewTone === 'blue' && { color: '#1D4ED8' },
                        ]}
                      >
                        {previewLabel}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        {/* Pagination Footer Bar */}
        {totalRows > 0 && (
          <View style={styles.paginationCard}>
            <View style={styles.paginationLeft}>
              <Text style={styles.totalLabel}>Total Count: </Text>
              <TouchableOpacity onPress={() => setShowTotal(!showTotal)}>
                <Text style={styles.totalLink}>
                  {showTotal ? totalRows : 'View'}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.paginationRight}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setPerPageModalOpen(true)}
                style={styles.perPageBtn}
              >
                <Feather name="settings" size={12} color="#475569" />
                <Text style={styles.perPageText}>{dataPerPage}/pg</Text>
              </TouchableOpacity>

              <View style={styles.pageNavBox}>
                <TouchableOpacity
                  onPress={handlePrev}
                  disabled={currentPage === 1}
                  style={[styles.pageArrowBtn, currentPage === 1 && { opacity: 0.35 }]}
                >
                  <Feather name="chevron-left" size={16} color="#0F172A" />
                </TouchableOpacity>
                <Text style={styles.pageRangeText}>
                  {startIndex + 1}-{endIndex}
                </Text>
                <TouchableOpacity
                  onPress={handleNext}
                  disabled={currentPage >= totalPages}
                  style={[styles.pageArrowBtn, currentPage >= totalPages && { opacity: 0.35 }]}
                >
                  <Feather name="chevron-right" size={16} color="#0F172A" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* DATE RANGE MODAL */}
      <Modal
        visible={rangeModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setRangeModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModal}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Select Date Range</Text>
              <TouchableOpacity onPress={() => setRangeModalOpen(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 360 }}>
              {RANGES.map((r) => {
                const active = selectedRange === r;
                return (
                  <TouchableOpacity
                    key={r}
                    style={[styles.pickerOption, active && styles.pickerOptionActive]}
                    onPress={() => {
                      setSelectedRange(r);
                      if (r !== 'Custom') {
                        setRangeModalOpen(false);
                      }
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerOptionText,
                        active && styles.pickerOptionTextActive,
                      ]}
                    >
                      {r}
                    </Text>
                    {active && <Feather name="check" size={16} color="#EA580C" />}
                  </TouchableOpacity>
                );
              })}

              {selectedRange === 'Custom' && (
                <View style={styles.customDateBox}>
                  <Text style={styles.customDateLabel}>From Date (YYYY-MM-DD)</Text>
                  <TextInput
                    style={styles.customDateInput}
                    placeholder="e.g. 2026-10-01"
                    placeholderTextColor="#94A3B8"
                    value={fromDate}
                    onChangeText={setFromDate}
                  />
                  <Text style={[styles.customDateLabel, { marginTop: 10 }]}>
                    To Date (YYYY-MM-DD)
                  </Text>
                  <TextInput
                    style={styles.customDateInput}
                    placeholder="e.g. 2026-11-30"
                    placeholderTextColor="#94A3B8"
                    value={toDate}
                    onChangeText={setToDate}
                  />
                  <View style={styles.customDateBtns}>
                    <TouchableOpacity
                      onPress={() => {
                        setFromDate('');
                        setToDate('');
                      }}
                      style={styles.clearDateBtn}
                    >
                      <Text style={styles.clearDateBtnText}>Clear</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => setRangeModalOpen(false)}
                      style={styles.applyDateBtn}
                    >
                      <Text style={styles.applyDateBtnText}>Apply</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* FILTER BY MODAL */}
      <Modal
        visible={filterModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModal}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Filter By</Text>
              <TouchableOpacity onPress={() => setFilterModalOpen(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>
            {FILTERS.map((f) => {
              const active = selectedFilter === f;
              return (
                <TouchableOpacity
                  key={f}
                  style={[styles.pickerOption, active && styles.pickerOptionActive]}
                  onPress={() => {
                    setSelectedFilter(f);
                    setFilterModalOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerOptionText,
                      active && styles.pickerOptionTextActive,
                    ]}
                  >
                    {f}
                  </Text>
                  {active && <Feather name="check" size={16} color="#EA580C" />}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>

      {/* PER PAGE MODAL */}
      <Modal
        visible={perPageModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPerPageModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModal}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Records Per Page</Text>
              <TouchableOpacity onPress={() => setPerPageModalOpen(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>
            {PER_PAGE_OPTIONS.map((val) => {
              const active = dataPerPage === val;
              return (
                <TouchableOpacity
                  key={val}
                  style={[styles.pickerOption, active && styles.pickerOptionActive]}
                  onPress={() => {
                    setDataPerPage(val);
                    setCurrentPage(1);
                    setPerPageModalOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.pickerOptionText,
                      active && styles.pickerOptionTextActive,
                    ]}
                  >
                    {val} per page
                  </Text>
                  {active && <Feather name="check" size={16} color="#EA580C" />}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>

      {/* LEAD PREVIEW MODAL */}
      {previewLead && (
        <Modal
          visible={!!previewLead}
          transparent
          animationType="slide"
          onRequestClose={() => setPreviewLead(null)}
        >
          <View style={styles.sheetOverlay}>
            <View style={styles.sheetContent}>
              <View style={styles.sheetHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sheetTitle}>Lead Preview</Text>
                  <Text style={styles.sheetSub}>
                    {previewLead.destinationName} · {previewLead.customerName}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setPreviewLead(null)}
                  style={styles.sheetCloseBtn}
                >
                  <Ionicons name="close" size={20} color="#64748B" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 450 }}>
                {/* Customer Section */}
                <View style={styles.modalSection}>
                  <Text style={styles.sectionHeading}>CUSTOMER DETAILS</Text>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Name</Text>
                    <Text style={styles.infoVal}>{previewLead.customerName}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Email</Text>
                    <Text style={styles.infoVal}>{previewLead.email}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Mobile</Text>
                    <Text style={styles.infoVal}>{previewLead.phone}</Text>
                  </View>
                  {previewLead.address ? (
                    <View style={styles.infoRow}>
                      <Text style={styles.infoKey}>Address</Text>
                      <Text style={styles.infoVal}>{previewLead.address}</Text>
                    </View>
                  ) : null}
                </View>

                {/* Travel Details */}
                <View style={styles.modalSection}>
                  <Text style={styles.sectionHeading}>TRAVEL DETAILS</Text>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Destination</Text>
                    <Text style={styles.infoVal}>{previewLead.destinationName}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Travel Type</Text>
                    <Text style={styles.infoVal}>{previewLead.travelType}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Start Date</Text>
                    <Text style={styles.infoVal}>{previewLead.startDate}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>End Date</Text>
                    <Text style={styles.infoVal}>{previewLead.endDate}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Status</Text>
                    <Text style={[styles.infoVal, { color: '#16A34A' }]}>
                      {previewLead.status || 'ACT'}
                      {previewLead.assignStatus ? ` (${previewLead.assignStatus})` : ''}
                    </Text>
                  </View>
                </View>

                {/* Travellers */}
                <View style={styles.modalSection}>
                  <Text style={styles.sectionHeading}>TRAVELLERS</Text>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Adults</Text>
                    <Text style={styles.infoVal}>{previewLead.adultCount}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Kids</Text>
                    <Text style={styles.infoVal}>{previewLead.kidCount}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Infants</Text>
                    <Text style={styles.infoVal}>{previewLead.infantCount}</Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Total Pax</Text>
                    <Text style={[styles.infoVal, { color: '#EA580C' }]}>
                      {previewLead.totalPax}
                    </Text>
                  </View>
                </View>

                {/* Budget & Cost */}
                <View style={styles.modalSection}>
                  <Text style={styles.sectionHeading}>BUDGET / COST & TIMESTAMPS</Text>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Budget</Text>
                    <Text style={styles.infoVal}>
                      {formatDisplayPrice(previewLead.budget)}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Itinerary Cost</Text>
                    <Text style={[styles.infoVal, { color: '#EA580C' }]}>
                      {formatDisplayPrice(previewLead.cost)}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Created At</Text>
                    <Text style={styles.infoVal}>
                      {previewLead.createdDate} | {previewLead.createdTime}
                    </Text>
                  </View>
                  <View style={styles.infoRow}>
                    <Text style={styles.infoKey}>Updated At</Text>
                    <Text style={styles.infoVal}>
                      {previewLead.updatedDate} | {previewLead.updatedTime}
                    </Text>
                  </View>
                </View>
              </ScrollView>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setPreviewLead(null)}
                style={styles.sheetClosePrimaryBtn}
              >
                <Text style={styles.sheetClosePrimaryText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  flex1: {
    flex: 1,
  },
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
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },

  // Orange Banner
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EA580C',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  bannerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bannerSubtitle: {
    fontSize: 11.5,
    color: '#FED7AA',
    marginTop: 2,
  },
  bannerCreateBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  bannerCreateText: {
    color: '#EA580C',
    fontSize: 11.5,
    fontWeight: '700',
  },

  // 8 Stats Grid (4 x 2)
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statCard: {
    width: '23.6%',
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 7,
    marginBottom: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  statTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 3,
  },
  statVal: {
    fontSize: 14,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
  },

  // Filter Controls
  controlsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  dropdownBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 11,
    paddingHorizontal: 12,
    height: 40,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  dropdownBtnText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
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
  customRangeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginBottom: 12,
  },
  customRangeText: {
    fontSize: 11.5,
    color: '#9A3412',
    fontWeight: '600',
  },
  customRangeClear: {
    fontSize: 11.5,
    color: '#EA580C',
    fontWeight: '700',
  },

  // Lead Card
  leadCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  idBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  idBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  stageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  stageBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  statusBadge: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16A34A',
  },

  // Travel Details Header
  travelHeaderBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  destIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  destName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  travelSub: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 1,
  },

  // Customer Details
  customerBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  customerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  customerName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
    flex: 1,
  },
  customerMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '100%',
  },
  metaChipText: {
    fontSize: 11,
    color: '#64748B',
  },

  // Travellers 4-col bar
  travellersBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFBF7',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  travellerItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  travellerLabel: {
    fontSize: 10.5,
    color: '#64748B',
    fontWeight: '600',
  },
  travellerVal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
  },
  travellerSep: {
    width: 1,
    height: 16,
    backgroundColor: '#FED7AA',
  },

  // Dates Grid
  datesGrid: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: 2,
  },
  dateCol: {
    flex: 1,
  },
  dateColDivider: {
    width: 1,
    backgroundColor: '#F1F5F9',
    marginHorizontal: 10,
  },
  dateColTitle: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.4,
    marginBottom: 3,
  },
  dateLine: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  dateLineBold: {
    color: '#1E293B',
    fontWeight: '600',
  },
  pipeSep: {
    color: '#FCA5A5',
    fontWeight: '700',
  },

  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },

  // Footer
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  priceGroup: {
    flexDirection: 'row',
    gap: 16,
  },
  priceItem: {},
  priceTag: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '600',
  },
  priceValue: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#1E293B',
    marginTop: 1,
  },
  actionBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEFCE8',
    borderWidth: 1,
    borderColor: '#FEF08A',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
  },
  previewBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#A16207',
  },
  approveBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Pagination Bar
  paginationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  paginationLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  totalLink: {
    fontSize: 12.5,
    color: '#2563EB',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  paginationRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  perPageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  perPageText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  pageNavBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 3,
    gap: 4,
  },
  pageArrowBtn: {
    padding: 3,
  },
  pageRangeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0F172A',
    paddingHorizontal: 4,
  },

  // Loading & Empty
  loadingBox: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 13,
    color: '#EA580C',
    marginTop: 10,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 10,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptyDesc: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  resetFilterBtn: {
    marginTop: 14,
    backgroundColor: '#EA580C',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
  },
  resetFilterBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },

  // Picker Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 24,
  },
  pickerModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 8,
  },
  pickerTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  pickerOptionActive: {
    backgroundColor: '#FFF7ED',
  },
  pickerOptionText: {
    fontSize: 13.5,
    color: '#334155',
    fontWeight: '500',
  },
  pickerOptionTextActive: {
    color: '#EA580C',
    fontWeight: '700',
  },
  customDateBox: {
    marginTop: 10,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
  },
  customDateLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 4,
  },
  customDateInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
    fontSize: 12.5,
    color: '#0F172A',
  },
  customDateBtns: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 12,
  },
  clearDateBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  clearDateBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  applyDateBtn: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#EA580C',
  },
  applyDateBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Bottom Sheet Preview Modal
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheetContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  sheetSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSection: {
    marginBottom: 12,
    padding: 13,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
  },
  sectionHeading: {
    fontSize: 10.5,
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
    gap: 10,
  },
  infoKey: {
    fontSize: 12,
    color: '#64748B',
  },
  infoVal: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
    flexShrink: 1,
    textAlign: 'right',
  },
  sheetClosePrimaryBtn: {
    backgroundColor: '#EA580C',
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  sheetClosePrimaryText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
