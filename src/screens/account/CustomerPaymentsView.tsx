// @ts-nocheck
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { useDispatch, useSelector } from 'react-redux';
import { getCustomerTransactionsList } from '../../slice/paymentSlice';
import { shadow } from '../tour/components/theme';

interface CustomerPaymentsViewProps {
  onBack: () => void;
  navigation: any;
}

const STATUS_OPTIONS = ['All', 'Paid', 'Open'];

const formatCurrency = (val: any) => {
  if (val === null || val === undefined) return 'NA';
  const num = parseFloat(val);
  if (isNaN(num)) return 'NA';
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const getUnusedAmount = (tx: any) =>
  tx?.remainingBalance !== undefined && tx?.remainingBalance !== null
    ? parseFloat(tx.remainingBalance) || 0
    : parseFloat(tx?.unappliedAmount) || 0;

export const CustomerPaymentsView: React.FC<CustomerPaymentsViewProps> = ({
  onBack,
}) => {
  const dispatch = useDispatch();
  const { transactionsList, loading } = useSelector(
    (state: any) => state.payment
  );

  const [selectedStatus, setSelectedStatus] = useState('All');
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPaymentForDebits, setSelectedPaymentForDebits] = useState<any | null>(null);

  useEffect(() => {
    dispatch(getCustomerTransactionsList() as any);
  }, [dispatch]);

  const onRefresh = async () => {
    setRefreshing(true);
    await dispatch(getCustomerTransactionsList() as any);
    setRefreshing(false);
  };

  // Filter out Payment Refund, identical to web logic
  const allPayments = (transactionsList?.data || []).filter(
    (tx: any) => tx.transactionType !== 'Payment Refund'
  );

  const filteredPayments = allPayments.filter((tx: any) => {
    if (selectedStatus === 'All') return true;
    const status = getUnusedAmount(tx) > 0 ? 'Open' : 'Paid';
    return status.toLowerCase() === selectedStatus.toLowerCase();
  });

  return (
    <View style={styles.container}>
      {/* Top Header with Back Button */}
      <View style={styles.topNav}>
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          style={styles.backBtn}
        >
          <Feather name="arrow-left" size={20} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Customer Payments</Text>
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
          <Text style={styles.bannerTitle}>Customer Payments</Text>
          <Text style={styles.bannerSubtitle}>
            Manage your Customer Payments Details.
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
            onPress={() => {}}
          >
            <Feather name="plus" size={16} color="#FFFFFF" />
            <Text style={styles.newBtnText}>New</Text>
          </TouchableOpacity>
        </View>

        {/* Content Section: Card View for Mobile */}
        {loading && !refreshing ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#EA580C" />
            <Text style={styles.loadingText}>Loading payments...</Text>
          </View>
        ) : filteredPayments.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.cardHeader}>
              <View style={styles.infoIconWrapper}>
                <Feather name="info" size={13} color="#EA580C" />
              </View>
              <Text style={styles.cardHeaderTitle}>
                CUSTOMER PAYMENTS INFORMATION
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.emptyContainer}>
              <Ionicons name="card-outline" size={46} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No Customer Payments Found</Text>
              <Text style={styles.emptySubtitle}>
                There are no customer payment transactions recorded under your
                account.
              </Text>
            </View>
          </View>
        ) : (
          filteredPayments.map((tx: any, idx: number) => {
            const formattedDate = tx.transactionDate
              ? new Date(tx.transactionDate).toLocaleDateString('en-GB')
              : 'NA';
            const unusedAmt = getUnusedAmount(tx);
            const status = unusedAmt > 0 ? 'Open' : 'Paid';
            const isPaid = status === 'Paid';

            return (
              <View key={tx.id || idx} style={styles.paymentCard}>
                {/* Card Header with Icon & Clickable Status Badge (opens Debit Details) */}
                <View style={styles.cardTopBar}>
                  <View style={styles.cardHeaderLeft}>
                    <View style={styles.infoIconWrapper}>
                      <Feather name="info" size={13} color="#EA580C" />
                    </View>
                    <Text style={styles.cardHeaderTitle}>
                      PAYMENT #{tx.paymentNumber || idx + 1}
                    </Text>
                  </View>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={() => setSelectedPaymentForDebits(tx)}
                    style={[
                      styles.statusBadge,
                      isPaid ? styles.badgePaid : styles.badgeOpen,
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        isPaid ? styles.badgeTextPaid : styles.badgeTextOpen,
                      ]}
                    >
                      {status}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.divider} />

                {/* Key-Value Rows matching Web Table */}
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Date</Text>
                  <Text style={styles.rowValue}>{formattedDate}</Text>
                </View>

                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Payment Number</Text>
                  <Text style={styles.rowValue}>
                    {tx.paymentNumber || 'NA'}
                  </Text>
                </View>

                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Reference Number</Text>
                  <Text style={styles.rowValue}>{tx.invoiceNo || 'NA'}</Text>
                </View>

                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Payment Mode</Text>
                  <Text style={[styles.rowValue, { textTransform: 'capitalize' }]}>
                    {tx.paidViaName || 'NA'}
                  </Text>
                </View>

                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Amount</Text>
                  <Text style={[styles.rowValue, styles.amountHighlight]}>
                    {formatCurrency(tx.transactionAmount)}
                  </Text>
                </View>

                <View style={[styles.row, { borderBottomWidth: 0 }]}>
                  <Text style={styles.rowLabel}>Unused Amount</Text>
                  <Text style={[styles.rowValue, styles.amountHighlight]}>
                    {formatCurrency(unusedAmt)}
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
                {filteredPayments.length}
              </Text>
            </Text>
          </View>

          <TouchableOpacity activeOpacity={0.85} style={styles.nextBtn}>
            <Text style={styles.nextBtnText}>Next</Text>
          </TouchableOpacity>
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

      {/* Customer Payment Debit Breakdown Modal (matching CRM UserAccount.tsx) */}
      <Modal
        visible={Boolean(selectedPaymentForDebits)}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedPaymentForDebits(null)}
      >
        <View style={styles.debitOverlay}>
          {selectedPaymentForDebits ? (() => {
            const tx = selectedPaymentForDebits;
            const totalAmt = parseFloat(tx.transactionAmount || 0) || 0;
            const walletSpent = parseFloat(tx.walletSpentAmount ?? 0) || 0;
            const directApplied = parseFloat(tx.directAppliedSpent ?? 0) || 0;
            const totalDebited =
              parseFloat(tx.spentAmount ?? walletSpent + directApplied) || 0;
            const unusedBal =
              tx.remainingBalance !== undefined && tx.remainingBalance !== null
                ? parseFloat(tx.remainingBalance) || 0
                : Math.max(0, totalAmt - totalDebited);
            const debits = Array.isArray(tx.walletDebits) ? tx.walletDebits : [];
            const recordCount = debits.length + (directApplied > 0 ? 1 : 0);

            return (
              <View style={styles.debitSheet}>
                {/* Orange Gradient-style Header */}
                <View style={styles.debitHeader}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={styles.debitTitle}>
                      Transaction Debit Details —{' '}
                      {tx.paymentNumber || tx.invoiceNo || `TX-${tx.id}`}
                    </Text>
                    <Text style={styles.debitSub}>
                      Ref: {tx.invoiceNo || 'NA'} | Date:{' '}
                      {tx.transactionDate
                        ? new Date(tx.transactionDate).toLocaleDateString('en-GB')
                        : 'NA'}{' '}
                      | Mode: {tx.paidViaName || 'NA'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setSelectedPaymentForDebits(null)}
                    style={styles.debitCloseIcon}
                  >
                    <Ionicons name="close" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                <ScrollView
                  contentContainerStyle={styles.debitBody}
                  showsVerticalScrollIndicator={false}
                >
                  {/* 3 Summary Cards */}
                  <View style={styles.summaryRow}>
                    <View style={[styles.summaryBox, styles.summaryBoxSlate]}>
                      <Text style={[styles.summaryLabel, { color: '#64748B' }]}>
                        TOTAL AMOUNT
                      </Text>
                      <Text style={[styles.summaryValue, { color: '#1E293B' }]}>
                        {formatCurrency(totalAmt)}
                      </Text>
                    </View>

                    <View style={[styles.summaryBox, styles.summaryBoxRose]}>
                      <Text style={[styles.summaryLabel, { color: '#E11D48' }]}>
                        TOTAL DEBITED
                      </Text>
                      <Text style={[styles.summaryValue, { color: '#BE123C' }]}>
                        {formatCurrency(totalDebited)}
                      </Text>
                    </View>

                    <View style={[styles.summaryBox, styles.summaryBoxGreen]}>
                      <Text style={[styles.summaryLabel, { color: '#059669' }]}>
                        REMAINING UNUSED
                      </Text>
                      <Text style={[styles.summaryValue, { color: '#047857' }]}>
                        {formatCurrency(unusedBal)}
                      </Text>
                    </View>
                  </View>

                  {/* Debits List Box */}
                  <View style={styles.debitListCard}>
                    <View style={styles.debitListHeader}>
                      <Text style={styles.debitListTitle}>
                        DEBITS FROM THIS TRANSACTION
                      </Text>
                      <Text style={styles.debitListCount}>
                        {recordCount} record(s)
                      </Text>
                    </View>

                    {debits.length === 0 && directApplied <= 0 ? (
                      <View style={styles.debitEmpty}>
                        <Text style={styles.debitEmptyText}>
                          No amount has been debited from this transaction yet.
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.debitItemsWrap}>
                        {debits.map((d: any, i: number) => (
                          <View
                            key={d.id || i}
                            style={[
                              styles.debitItemRow,
                              i > 0 && styles.debitItemBorder,
                            ]}
                          >
                            <View style={styles.debitItemTop}>
                              <View style={{ flex: 1 }}>
                                <Text style={styles.debitRefTitle}>
                                  WALLET-{d.id}
                                </Text>
                                {d.transactionId ? (
                                  <Text style={styles.debitTxnId}>
                                    {d.transactionId}
                                  </Text>
                                ) : null}
                              </View>
                              <Text style={styles.debitAmtText}>
                                - {formatCurrency(d.amount)}
                              </Text>
                            </View>

                            <View style={styles.debitMetaRow}>
                              <Text style={styles.debitBookingText}>
                                {d.leadId || d.installmentId !== null
                                  ? `${d.leadId ? `Lead #${d.leadId}` : ''}${
                                      d.leadId && d.installmentId !== null ? ' | ' : ''
                                    }${
                                      d.installmentId !== null
                                        ? `Installment #${d.installmentId}`
                                        : ''
                                    }`
                                  : 'Booking / Wallet Debit'}
                              </Text>
                              <Text style={styles.debitModeText}>
                                {d.pMode || 'Wallet'}
                              </Text>
                            </View>

                            <Text style={styles.debitDateText}>
                              {d.createdAt
                                ? new Date(d.createdAt).toLocaleString('en-GB', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '-'}
                            </Text>
                          </View>
                        ))}

                        {directApplied > 0 ? (
                          <View
                            style={[
                              styles.debitItemRow,
                              debits.length > 0 && styles.debitItemBorder,
                            ]}
                          >
                            <View style={styles.debitItemTop}>
                              <View style={{ flex: 1 }}>
                                <Text style={styles.debitRefTitle}>
                                  {tx.invoiceNo || tx.paymentNumber || '-'}
                                </Text>
                              </View>
                              <Text style={styles.debitAmtText}>
                                - {formatCurrency(directApplied)}
                              </Text>
                            </View>

                            <View style={styles.debitMetaRow}>
                              <Text style={styles.debitBookingText}>
                                {tx.description ||
                                  tx.notes ||
                                  'Direct Booking / Invoice Applied'}
                              </Text>
                              <Text style={styles.debitModeText}>
                                {tx.paidViaName || 'Online'}
                              </Text>
                            </View>

                            <Text style={styles.debitDateText}>
                              {tx.transactionDate
                                ? new Date(tx.transactionDate).toLocaleDateString(
                                    'en-GB'
                                  )
                                : '-'}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    )}
                  </View>
                </ScrollView>

                <View style={styles.debitFooter}>
                  <TouchableOpacity
                    onPress={() => setSelectedPaymentForDebits(null)}
                    style={styles.debitCloseBtn}
                  >
                    <Text style={styles.debitCloseBtnText}>Close</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })() : null}
        </View>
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
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
    lineHeight: 16,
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
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#EA580C',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  statusPillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#EA580C',
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EA580C',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 8,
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
    padding: 18,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...shadow,
    elevation: 2,
    marginBottom: 16,
  },
  paymentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...shadow,
    elevation: 2,
    marginBottom: 14,
  },
  cardTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIconWrapper: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  cardHeaderTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: 0.6,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgePaid: {
    backgroundColor: '#ECFDF5',
  },
  badgeOpen: {
    backgroundColor: '#EFF6FF',
  },
  statusBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  badgeTextPaid: {
    color: '#059669',
  },
  badgeTextOpen: {
    color: '#2563EB',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 36,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 20,
    lineHeight: 17,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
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
    color: '#0F172A',
    fontWeight: '700',
  },
  amountHighlight: {
    color: '#EA580C',
    fontWeight: '800',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  countInfo: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  countText: {
    fontSize: 12,
    color: '#64748B',
  },
  countHighlight: {
    color: '#EA580C',
    fontWeight: '700',
  },
  nextBtn: {
    backgroundColor: '#EA580C',
    borderRadius: 16,
    paddingHorizontal: 28,
    paddingVertical: 10,
    ...shadow,
    elevation: 2,
  },
  nextBtnText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    ...shadow,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  filterOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  filterOptionActive: {
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  filterOptionText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  filterOptionTextActive: {
    color: '#EA580C',
    fontWeight: '700',
  },
  debitOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 16,
  },
  debitSheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    maxHeight: '86%',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#FFEDD5',
  },
  debitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EA580C',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  debitTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  debitSub: {
    fontSize: 11,
    color: '#FFEDD5',
    marginTop: 3,
  },
  debitCloseIcon: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  debitBody: {
    padding: 14,
    gap: 14,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 8,
  },
  summaryBox: {
    flex: 1,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
  },
  summaryBoxSlate: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  summaryBoxRose: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
  },
  summaryBoxGreen: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  summaryLabel: {
    fontSize: 9,
    fontWeight: '800',
  },
  summaryValue: {
    fontSize: 12.5,
    fontWeight: '800',
    marginTop: 4,
  },
  debitListCard: {
    borderWidth: 1,
    borderColor: '#FFEDD5',
    borderRadius: 12,
    overflow: 'hidden',
  },
  debitListHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF7ED',
    borderBottomWidth: 1,
    borderBottomColor: '#FFEDD5',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  debitListTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#334155',
  },
  debitListCount: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  debitEmpty: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  debitEmptyText: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
  },
  debitItemsWrap: {
    backgroundColor: '#FFFFFF',
  },
  debitItemRow: {
    padding: 12,
    gap: 4,
  },
  debitItemBorder: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  debitItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  debitRefTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#1E293B',
  },
  debitTxnId: {
    fontSize: 10,
    color: '#94A3B8',
    fontFamily: 'monospace',
    marginTop: 1,
  },
  debitAmtText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#E11D48',
  },
  debitMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  debitBookingText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
    flex: 1,
  },
  debitModeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  debitDateText: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 2,
  },
  debitFooter: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    alignItems: 'flex-end',
  },
  debitCloseBtn: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  debitCloseBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
});

