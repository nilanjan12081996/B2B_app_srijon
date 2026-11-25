// @ts-nocheck
import React, { useCallback, useEffect, useState } from 'react';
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
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import { getCustomerRefundTransactions } from '../../slice/paymentSlice';
import { shadow } from '../tour/components/theme';

interface RefundsViewProps {
  onBack: () => void;
  navigation?: any;
}

const STATUS_OPTIONS = ['All', 'Refunded', 'Success'];

const formatCurrency = (val: any) => {
  if (val === null || val === undefined) return 'NA';
  const num = parseFloat(val);
  if (isNaN(num)) return 'NA';
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const RefundsView: React.FC<RefundsViewProps> = ({ onBack }) => {
  const dispatch = useDispatch();
  const { refundList, isRefundLoading, loading } = useSelector(
    (state: any) => state.payment
  );

  const [selectedStatus, setSelectedStatus] = useState('All');
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchRefunds = useCallback(async () => {
    try {
      await dispatch(getCustomerRefundTransactions() as any);
    } catch (e) {
      console.log('Error fetching refunds:', e);
    }
  }, [dispatch]);

  useEffect(() => {
    fetchRefunds();
  }, [fetchRefunds]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchRefunds();
    setRefreshing(false);
  };

  // Safely extract refund items from refundList response
  const rawData: any[] = Array.isArray(refundList)
    ? refundList
    : Array.isArray(refundList?.data)
    ? refundList.data
    : [];

  // Filter based on selectedStatus
  const filteredRefunds = rawData.filter((item: any) => {
    if (selectedStatus === 'All') return true;
    const itemStatus = (item.status || 'Refunded').toLowerCase();
    return itemStatus.includes(selectedStatus.toLowerCase());
  });

  const isLoading = (isRefundLoading || loading) && !refreshing;

  return (
    <View style={styles.container}>
      {/* Top Header with Back Button (Notch Safe) */}
      <View style={styles.topNav}>
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          style={styles.backBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Feather name="arrow-left" size={20} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Refunds</Text>
        <View style={styles.navPlaceholder} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#EA580C']}
          />
        }
      >
        {/* Orange Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Refunds</Text>
          <Text style={styles.bannerSubtitle}>
            Access your Refunds information.
          </Text>
        </View>

        {/* Action & Filter Row */}
        <View style={styles.actionsRow}>
          {/* Status Dropdown Pill */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setFilterModalOpen(true)}
            style={styles.statusPill}
          >
            <Text style={styles.statusPillText}>Status: {selectedStatus}</Text>
            <Feather name="chevron-down" size={14} color="#EA580C" />
          </TouchableOpacity>

          {/* + New Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.newBtn}
            onPress={() => {
              Alert.alert('New Refund', 'Create new refund request.');
            }}
          >
            <Feather name="plus" size={16} color="#FFFFFF" />
            <Text style={styles.newBtnText}>New</Text>
          </TouchableOpacity>
        </View>

        {/* Content Section: Cards for Mobile */}
        {isLoading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#EA580C" />
            <Text style={styles.loadingText}>Loading refunds...</Text>
          </View>
        ) : filteredRefunds.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.cardHeader}>
              <View style={styles.infoIconWrapper}>
                <Feather name="info" size={13} color="#EA580C" />
              </View>
              <Text style={styles.cardHeaderTitle}>REFUNDS INFORMATION</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.emptyContainer}>
              <Ionicons name="cash-outline" size={48} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No Refunds Found</Text>
              <Text style={styles.emptySubtitle}>
                Currently there are no refund transactions registered under your account.
              </Text>
            </View>
          </View>
        ) : (
          filteredRefunds.map((tx: any, idx: number) => {
            const formattedDate = tx.transactionDate
              ? new Date(tx.transactionDate).toLocaleDateString('en-GB')
              : 'NA';

            // Extract totalJson safely
            let totalJson = tx.totalJson;
            if (typeof totalJson === 'string') {
              try {
                totalJson = JSON.parse(totalJson);
              } catch (e) {
                totalJson = {};
              }
            }
            totalJson = totalJson || {};

            const referenceNo = totalJson.referenceNo || tx.referenceNo || 'NA';

            // Extract Refunded Payment Numbers
            let refundedPayments = 'NA';
            if (
              totalJson?.refundedPaymentNumbers &&
              Array.isArray(totalJson.refundedPaymentNumbers) &&
              totalJson.refundedPaymentNumbers.length > 0
            ) {
              refundedPayments = totalJson.refundedPaymentNumbers.join(', ');
            } else if (tx.refundedPayments) {
              refundedPayments = tx.refundedPayments;
            }

            const paymentMode = tx.paidViaName || 'NA';
            const status = tx.status || 'Refunded';

            return (
              <View key={tx.id || idx} style={styles.refundCard}>
                {/* Card Top Bar with Icon & Status Badge */}
                <View style={styles.cardTopBar}>
                  <View style={styles.cardHeaderLeft}>
                    <View style={styles.infoIconWrapper}>
                      <MaterialCommunityIcons
                        name="cash-refund"
                        size={14}
                        color="#EA580C"
                      />
                    </View>
                    <Text style={styles.cardHeaderTitle}>
                      REFUND #{tx.invoiceNo || idx + 1}
                    </Text>
                  </View>
                  <View style={styles.statusBadge}>
                    <Ionicons
                      name="checkmark-circle"
                      size={12}
                      color="#16A34A"
                      style={{ marginRight: 4 }}
                    />
                    <Text style={styles.statusBadgeText}>{status}</Text>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Key-Value Rows matching Web Table */}
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Date</Text>
                  <Text style={styles.rowValue}>{formattedDate}</Text>
                </View>

                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Refund Number</Text>
                  <Text style={styles.rowValue}>{tx.invoiceNo || 'NA'}</Text>
                </View>

                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Reference Number</Text>
                  <Text style={styles.rowValue}>{referenceNo}</Text>
                </View>

                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Payment Mode</Text>
                  <Text style={[styles.rowValue, { textTransform: 'capitalize' }]}>
                    {paymentMode}
                  </Text>
                </View>

                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Amount</Text>
                  <Text style={[styles.rowValue, styles.amountHighlight]}>
                    {formatCurrency(tx.transactionAmount)}
                  </Text>
                </View>

                <View style={[styles.row, { borderBottomWidth: 0 }]}>
                  <Text style={styles.rowLabel}>Refunded Payments</Text>
                  <Text style={styles.rowValue} numberOfLines={2}>
                    {refundedPayments}
                  </Text>
                </View>
              </View>
            );
          })
        )}

        {/* Bottom Pagination / Count Footer */}
        <View style={styles.footerRow}>
          <View style={styles.countInfo}>
            <Text style={styles.countText}>
              Total Count:{' '}
              <Text style={styles.countHighlight}>
                {filteredRefunds.length}
              </Text>
            </Text>
            <Text style={styles.countDivider}> | </Text>
            <TouchableOpacity activeOpacity={0.7}>
              <Text style={styles.viewLink}>View</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.paginationBox}>
            <TouchableOpacity
              activeOpacity={0.6}
              style={styles.pageArrow}
              disabled={filteredRefunds.length === 0}
            >
              <Feather
                name="chevron-left"
                size={15}
                color={filteredRefunds.length > 0 ? '#1E293B' : '#94A3B8'}
              />
            </TouchableOpacity>
            <Text style={styles.pageRangeText}>
              {filteredRefunds.length > 0 ? '1 - 1' : '0 - 0'}
            </Text>
            <TouchableOpacity
              activeOpacity={0.6}
              style={styles.pageArrow}
              disabled={filteredRefunds.length === 0}
            >
              <Feather
                name="chevron-right"
                size={15}
                color={filteredRefunds.length > 0 ? '#1E293B' : '#94A3B8'}
              />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Filter Modal */}
      <Modal
        visible={filterModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterModalOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setFilterModalOpen(false)}
        >
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Filter by Status</Text>
            {STATUS_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt}
                activeOpacity={0.7}
                style={[
                  styles.filterOption,
                  selectedStatus === opt && styles.filterOptionActive,
                ]}
                onPress={() => {
                  setSelectedStatus(opt);
                  setFilterModalOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    selectedStatus === opt && styles.filterOptionTextActive,
                  ]}
                >
                  {opt}
                </Text>
                {selectedStatus === opt && (
                  <Feather name="check" size={16} color="#EA580C" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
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
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  navTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  navPlaceholder: {
    width: 38,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 28,
  },
  banner: {
    backgroundColor: '#EA580C',
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 20,
    ...shadow,
    elevation: 3,
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  bannerSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 14,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#FDBA74',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 6,
    ...shadow,
    elevation: 1,
  },
  statusPillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#C2410C',
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EA580C',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 4,
    ...shadow,
    elevation: 2,
  },
  newBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 10,
    fontWeight: '500',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 16,
    marginBottom: 16,
    ...shadow,
    elevation: 2,
  },
  refundCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 16,
    marginBottom: 14,
    ...shadow,
    elevation: 2,
  },
  cardTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 10,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  infoIconWrapper: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  cardHeaderTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: 0.4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16A34A',
  },
  divider: {
    height: 1,
    backgroundColor: '#F8FAFC',
    marginHorizontal: -16,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  rowLabel: {
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
  },
  rowValue: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '600',
    maxWidth: '65%',
    textAlign: 'right',
  },
  amountHighlight: {
    color: '#EA580C',
    fontWeight: '800',
    fontSize: 13.5,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 12,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 20,
    paddingHorizontal: 4,
  },
  countInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countText: {
    fontSize: 12.5,
    color: '#64748B',
  },
  countHighlight: {
    fontWeight: '700',
    color: '#1E293B',
  },
  countDivider: {
    color: '#94A3B8',
    fontSize: 12,
  },
  viewLink: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#EA580C',
  },
  paginationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEDD5',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 8,
  },
  pageArrow: {
    padding: 2,
  },
  pageRangeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E293B',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '80%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    ...shadow,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 12,
  },
  filterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  filterOptionActive: {
    backgroundColor: '#FFF7ED',
  },
  filterOptionText: {
    fontSize: 13.5,
    color: '#334155',
    fontWeight: '500',
  },
  filterOptionTextActive: {
    color: '#EA580C',
    fontWeight: '700',
  },
});
