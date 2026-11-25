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
import { fetchMyTransactions } from '../../slice/transactionTopupSlice';
import { fmtDate, formatAmount } from '../tour/components/helpers';
import { shadow } from '../tour/components/theme';

interface ViewRechargeHistoryViewProps {
  onBack: () => void;
  navigation?: any;
}

export const ViewRechargeHistoryView: React.FC<ViewRechargeHistoryViewProps> = ({
  onBack,
}) => {
  const dispatch = useDispatch();
  const { myTransactions, isTransactionsLoading } = useSelector(
    (state: any) => state.transactionTopup || {}
  );

  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const loadTransactions = useCallback(async () => {
    dispatch(fetchMyTransactions() as any);
  }, [dispatch]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadTransactions();
    setRefreshing(false);
  }, [loadTransactions]);

  // Extract raw array
  const rawList = Array.isArray(myTransactions?.data)
    ? myTransactions.data
    : Array.isArray(myTransactions)
    ? myTransactions
    : [];

  // Helper to parse payment ID from gatewayReturnJSON
  const getPaymentId = (jsonVal: any) => {
    if (!jsonVal) return 'NA';
    if (typeof jsonVal === 'object') {
      return jsonVal.id || jsonVal.razorpay_payment_id || 'NA';
    }
    try {
      const parsed = JSON.parse(jsonVal);
      return parsed.id || parsed.razorpay_payment_id || 'NA';
    } catch {
      return 'NA';
    }
  };

  const filteredList = rawList.filter((item: any) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const txId = String(item.transactionId || '').toLowerCase();
    const refId = `wlt-${item.id}`.toLowerCase();
    const pMode = String(item.pMode || '').toLowerCase();
    const payId = String(getPaymentId(item.gatewayReturnJSON)).toLowerCase();
    const status = String(item.paymentStatus || '').toLowerCase();
    return (
      txId.includes(q) ||
      refId.includes(q) ||
      pMode.includes(q) ||
      payId.includes(q) ||
      status.includes(q)
    );
  });

  const renderTransactionCard = ({ item }: { item: any }) => {
    const isSuccess = item.paymentStatus === 'Success';
    const isFailed = item.paymentStatus === 'Failed';
    const dateObj = item.createdAt ? new Date(item.createdAt) : null;
    const dateStr = dateObj ? fmtDate(dateObj) : 'NA';
    const timeStr = dateObj
      ? dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      : '';
    const paymentId = getPaymentId(item.gatewayReturnJSON);

    return (
      <View style={styles.card}>
        {/* Card Header: Date & Status Badge */}
        <View style={styles.cardHeader}>
          <View style={styles.dateRow}>
            <Feather name="calendar" size={13} color="#64748B" />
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
              isSuccess
                ? styles.badgeSuccess
                : isFailed
                ? styles.badgeFailed
                : styles.badgePending,
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                isSuccess
                  ? styles.badgeSuccessText
                  : isFailed
                  ? styles.badgeFailedText
                  : styles.badgePendingText,
              ]}
            >
              {item.paymentStatus || 'Success'}
            </Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Amount & Payment Mode Row */}
        <View style={styles.amountRow}>
          <View>
            <Text style={styles.amountLabel}>RECHARGE AMOUNT</Text>
            <Text style={styles.amountValue}>₹{formatAmount(item.pAmmount)}</Text>
          </View>

          <View style={styles.modeBadge}>
            <Ionicons name="card-outline" size={13} color="#2563EB" />
            <Text style={styles.modeText}>{item.pMode || 'Online'}</Text>
          </View>
        </View>

        <View style={styles.divider} />

        {/* Details Grid */}
        <View style={styles.detailsGrid}>
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>TRANSACTION NO.</Text>
            <Text style={styles.detailValue} numberOfLines={1}>
              {item.transactionId || 'NA'}
            </Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>REFERENCE NO.</Text>
            <Text style={[styles.detailValue, styles.highlightText]} numberOfLines={1}>
              {item.id ? `WLT-${item.id}` : 'NA'}
            </Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>PAYMENT ID</Text>
            <Text style={styles.detailValue} numberOfLines={1}>
              {paymentId}
            </Text>
          </View>

          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>TYPE</Text>
            <Text style={styles.detailValue} numberOfLines={1}>
              {item.transactionType || 'Credit'}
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
        <Text style={styles.navTitle}>View Recharge History</Text>
        <View style={styles.navPlaceholder} />
      </View>

      <FlatList
        data={filteredList}
        keyExtractor={(item, index) => String(item.id || index)}
        renderItem={renderTransactionCard}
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
              <Text style={styles.bannerTitle}>View Recharge History</Text>
              <Text style={styles.bannerSubtitle}>
                Review all recent transactions.
              </Text>
            </View>

            {/* Search Bar & Total Count */}
            <View style={styles.searchBox}>
              <Feather name="search" size={16} color="#94A3B8" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search by Transaction ID, Ref, Payment ID..."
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
                Total Records: <Text style={styles.summaryHighlight}>{filteredList.length}</Text>
              </Text>
            </View>
          </>
        }
        ListEmptyComponent={
          isTransactionsLoading && !refreshing ? (
            <View style={styles.emptyBox}>
              <ActivityIndicator size="large" color="#EA580C" />
              <Text style={styles.loadingText}>Loading transactions...</Text>
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="receipt-outline" size={38} color="#CBD5E1" />
              </View>
              <Text style={styles.emptyTitle}>No Transactions Available</Text>
              <Text style={styles.emptySubtitle}>
                {search ? 'No records match your search filter.' : 'Your wallet recharge records will appear here.'}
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
    fontSize: 16.5,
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
    marginBottom: 16,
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
    borderColor: '#F1F5F9',
    ...shadow,
    elevation: 2,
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
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeSuccess: {
    backgroundColor: '#ECFDF5',
  },
  badgeSuccessText: {
    color: '#059669',
    fontSize: 11,
    fontWeight: '700',
  },
  badgeFailed: {
    backgroundColor: '#FEF2F2',
  },
  badgeFailedText: {
    color: '#DC2626',
    fontSize: 11,
    fontWeight: '700',
  },
  badgePending: {
    backgroundColor: '#FEF3C7',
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
    color: '#EA580C',
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 5,
  },
  modeText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#2563EB',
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
    fontSize: 12.5,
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
    backgroundColor: '#F8FAFC',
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
