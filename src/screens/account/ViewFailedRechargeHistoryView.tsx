// @ts-nocheck
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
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
import { fetchFailedPendingTransactions } from '../../slice/transactionTopupSlice';
import { fmtDate, formatAmount } from '../tour/components/helpers';
import { shadow } from '../tour/components/theme';

interface ViewFailedRechargeHistoryViewProps {
  onBack: () => void;
  navigation?: any;
}

const FILTER_TABS = ['All', 'Failed', 'Pending'];

export const ViewFailedRechargeHistoryView: React.FC<ViewFailedRechargeHistoryViewProps> = ({
  onBack,
}) => {
  const dispatch = useDispatch();
  const { failedPendingTransactions, isFailedPendingLoading } = useSelector(
    (state: any) => state.transactionTopup || {}
  );

  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');

  const loadData = useCallback(async () => {
    dispatch(fetchFailedPendingTransactions() as any);
  }, [dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const rawList = Array.isArray(failedPendingTransactions)
    ? failedPendingTransactions
    : [];

  const filteredList = rawList.filter((item: any) => {
    // 1. Status Filter
    if (selectedFilter !== 'All') {
      if (
        String(item.paymentStatus || '').toLowerCase() !==
        selectedFilter.toLowerCase()
      ) {
        return false;
      }
    }

    // 2. Search
    const q = search.trim().toLowerCase();
    if (!q) return true;

    let gatewayJSON = item.gatewayReturnJSON;
    if (typeof gatewayJSON === 'string') {
      try {
        gatewayJSON = JSON.parse(gatewayJSON);
      } catch {
        gatewayJSON = {};
      }
    }

    const txId = String(item.transactionId || '').toLowerCase();
    const payId = String(gatewayJSON?.razorpay_payment_id || '').toLowerCase();
    const orderId = String(gatewayJSON?.razorpay_order_id || '').toLowerCase();
    const refId = `wlt-${item.id}`.toLowerCase();

    return (
      txId.includes(q) ||
      payId.includes(q) ||
      orderId.includes(q) ||
      refId.includes(q)
    );
  });

  const renderCard = ({ item }: { item: any }) => {
    const isFailed = item.paymentStatus === 'Failed';
    const isPending = item.paymentStatus === 'Pending';

    const dateObj = new Date(item.createdAt || item.transactionDate);
    const dateStr = !isNaN(dateObj) ? fmtDate(dateObj) : 'NA';
    const timeStr = !isNaN(dateObj)
      ? dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      : '';

    let gatewayJSON = item.gatewayReturnJSON;
    if (typeof gatewayJSON === 'string') {
      try {
        gatewayJSON = JSON.parse(gatewayJSON);
      } catch {
        gatewayJSON = {};
      }
    }

    const paymentId = item.transactionId || gatewayJSON?.razorpay_payment_id || 'NA';
    const orderId = gatewayJSON?.razorpay_order_id || 'NA';
    const amountVal = item.pAmmount || item.transactionAmount || 0;

    return (
      <View style={[styles.card, isFailed ? styles.cardBorderFailed : styles.cardBorderPending]}>
        {/* Card Header: Date & Status Badge */}
        <View style={styles.cardHeader}>
          <View style={styles.dateRow}>
            <Feather name="clock" size={13} color="#64748B" />
            <Text style={styles.dateText}>{dateStr}</Text>
            {timeStr ? (
              <>
                <Text style={styles.dotSeparator}>•</Text>
                <Text style={styles.timeText}>{timeStr}</Text>
              </>
            ) : null}
          </View>

          <View
            style={[
              styles.statusBadge,
              isFailed ? styles.badgeFailed : styles.badgePending,
            ]}
          >
            <Feather
              name={isFailed ? 'alert-circle' : 'clock'}
              size={12}
              color={isFailed ? '#DC2626' : '#D97706'}
            />
            <Text
              style={[
                styles.statusBadgeText,
                isFailed ? styles.badgeFailedText : styles.badgePendingText,
              ]}
            >
              {item.paymentStatus || 'Failed'}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Amount Row */}
        <View style={styles.amountRow}>
          <View>
            <Text style={styles.amountLabel}>AMOUNT</Text>
            <Text style={[styles.amountValue, isFailed ? styles.textFailed : styles.textPending]}>
              ₹{formatAmount(amountVal)}
            </Text>
          </View>

          <View style={styles.modeBadge}>
            <Text style={styles.modeText}>{item.pMode || 'Online'}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Details Grid */}
        <View style={styles.detailsGrid}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>PAYMENT ID</Text>
            <Text style={styles.detailValue} numberOfLines={1}>
              {paymentId}
            </Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>REFERENCE NO.</Text>
            <Text style={[styles.detailValue, styles.highlightText]} numberOfLines={1}>
              {orderId !== 'NA' ? orderId : item.id ? `WLT-${item.id}` : 'NA'}
            </Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>INTERNAL ID</Text>
            <Text style={styles.detailValue} numberOfLines={1}>
              {item.id ? `#${item.id}` : 'NA'}
            </Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>GATEWAY</Text>
            <Text style={styles.detailValue} numberOfLines={1}>
              {item.gatewayType || 'Razorpay'}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={styles.topNav}>
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          style={styles.backBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Feather name="arrow-left" size={20} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.navTitle}>View Failed Recharge History</Text>
        <View style={styles.navPlaceholder} />
      </View>

      <FlatList
        data={filteredList}
        keyExtractor={(item, index) => String(item.id || index)}
        renderItem={renderCard}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#EA580C']}
          />
        }
        ListHeaderComponent={
          <>
            {/* Top Orange Banner */}
            <View style={styles.banner}>
              <Text style={styles.bannerTitle}>View Failed Recharge History</Text>
              <Text style={styles.bannerSubtitle}>
                Review all recent transactions.
              </Text>
            </View>

            {/* Red Notice Banner */}
            <View style={styles.noticeBox}>
              <Ionicons name="information-circle" size={18} color="#EF4444" style={{ marginTop: 1 }} />
              <Text style={styles.noticeText}>
                This report requires updating local database with RazorPay failed recharge data. Please run this report atleast once in every 180 days for proper reflection.
              </Text>
            </View>

            {/* Filter Tabs */}
            <View style={styles.filterTabsRow}>
              {FILTER_TABS.map((tab) => {
                const isActive = selectedFilter === tab;
                return (
                  <TouchableOpacity
                    key={tab}
                    activeOpacity={0.75}
                    style={[styles.filterTab, isActive && styles.filterTabActive]}
                    onPress={() => setSelectedFilter(tab)}
                  >
                    <Text style={[styles.filterTabText, isActive && styles.filterTabTextActive]}>
                      {tab}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Search Box */}
            <View style={styles.searchBox}>
              <Feather name="search" size={16} color="#94A3B8" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search Payment ID, Reference No..."
                placeholderTextColor="#94A3B8"
                value={search}
                onChangeText={setSearch}
              />
              {search.length > 0 && (
                <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Feather name="x" size={16} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.summaryBar}>
              <Text style={styles.summaryText}>
                Total Count: <Text style={styles.summaryHighlight}>{filteredList.length}</Text>
              </Text>
            </View>
          </>
        }
        ListEmptyComponent={
          isFailedPendingLoading && !refreshing ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="large" color="#EA580C" />
              <Text style={styles.loadingText}>Loading transactions...</Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="checkmark-done-circle-outline" size={40} color="#10B981" />
              </View>
              <Text style={styles.emptyTitle}>No Failed or Pending Transactions Found</Text>
              <Text style={styles.emptySubtitle}>
                {search
                  ? 'No records match your search query.'
                  : 'All your recharge transactions have processed successfully!'}
              </Text>
            </View>
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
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
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  navPlaceholder: {
    width: 36,
  },
  listContent: {
    padding: 16,
    paddingBottom: 36,
  },
  banner: {
    backgroundColor: '#EA580C',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginBottom: 12,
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
  noticeBox: {
    flexDirection: 'row',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    gap: 8,
  },
  noticeText: {
    flex: 1,
    fontSize: 11.5,
    color: '#DC2626',
    lineHeight: 16,
    fontWeight: '500',
  },
  filterTabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  filterTab: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterTabActive: {
    backgroundColor: '#EA580C',
    borderColor: '#EA580C',
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  filterTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    padding: 0,
  },
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  summaryText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  summaryHighlight: {
    color: '#EA580C',
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    ...shadow,
    elevation: 2,
  },
  cardBorderFailed: {
    borderColor: '#FEE2E2',
  },
  cardBorderPending: {
    borderColor: '#FEF3C7',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  dotSeparator: {
    color: '#CBD5E1',
    fontWeight: '700',
  },
  timeText: {
    fontSize: 11.5,
    color: '#64748B',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 4,
  },
  badgeFailed: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  badgeFailedText: {
    color: '#DC2626',
    fontSize: 11,
    fontWeight: '700',
  },
  badgePending: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  badgePendingText: {
    color: '#D97706',
    fontSize: 11,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  amountLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  amountValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  textFailed: {
    color: '#DC2626',
  },
  textPending: {
    color: '#D97706',
  },
  modeBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  modeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  detailItem: {
    width: '50%',
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  highlightText: {
    color: '#2563EB',
    fontWeight: '700',
  },
  emptyBox: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 10,
    fontWeight: '500',
  },
});
