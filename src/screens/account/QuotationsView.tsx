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
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchB2BQuotations,
  updateB2BQuotationStatus,
} from '../../slice/paymentSlice';
import { shadow } from '../tour/components/theme';
import { ProposalPreviewView } from './ProposalPreviewView';

interface QuotationsViewProps {
  onBack: () => void;
  navigation?: any;
}

const FILTERS = ['All', 'Pending', 'Approved', 'Rejected'];

const parsePax = (paxString: any) => {
  try {
    if (!paxString) return { adultCount: 0, kidCount: 0, infantCount: 0, total: 0 };
    const parsed = typeof paxString === 'string' ? JSON.parse(paxString) : paxString;
    const adult = parseInt(parsed.adultCount) || 0;
    const kid = parseInt(parsed.kidCount) || 0;
    const infant = parseInt(parsed.infantCount) || 0;
    return {
      adultCount: adult,
      kidCount: kid,
      infantCount: infant,
      total: adult + kid + infant,
    };
  } catch {
    return { adultCount: 0, kidCount: 0, infantCount: 0, total: 0 };
  }
};

const formatDate = (dateString: any) => {
  if (!dateString) return 'NA';
  const date = new Date(dateString);
  return isNaN(date.getTime()) ? String(dateString) : date.toLocaleDateString('en-GB');
};

const formatCurrency = (val: any) => {
  if (val === null || val === undefined) return 'NA';
  const num = parseFloat(val);
  if (isNaN(num)) return 'NA';
  return `₹${num.toLocaleString('en-IN')}`;
};

export const QuotationsView: React.FC<QuotationsViewProps> = ({ onBack, navigation }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state: any) => state.auth);
  const {
    quotationList,
    quotationStats,
    isQuotationLoading,
    isQuotationUpdating,
  } = useSelector((state: any) => state.payment);

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const [searchStr, setSearchStr] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Proposal PDF preview if quotation has a proposal_id
  const [selectedProposalId, setSelectedProposalId] = useState<any | null>(null);

  // Confirm Modal state for Approve / Reject
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [actionData, setActionData] = useState<{
    quotationId: any;
    quotationCode: any;
    statusValue: 'A' | 'NA' | null;
  }>({ quotationId: null, quotationCode: null, statusValue: null });

  const loadData = useCallback(() => {
    dispatch(fetchB2BQuotations() as any);
  }, [dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await dispatch(fetchB2BQuotations() as any);
    setRefreshing(false);
  };

  const handleActionClick = (quotationId: any, quotationCode: any, statusValue: 'A' | 'NA') => {
    setActionData({ quotationId, quotationCode, statusValue });
    setConfirmModalOpen(true);
  };

  const confirmAndSubmitStatus = async () => {
    const { quotationId, statusValue } = actionData;
    if (!quotationId || !statusValue) return;

    try {
      const res = await dispatch(
        updateB2BQuotationStatus({
          id: quotationId,
          isApproved: statusValue,
          approvedBy: user?.vUserName || user?.vName || 'Vendor',
        }) as any
      ).unwrap();

      const actionText = statusValue === 'A' ? 'Approved' : 'Rejected';
      Alert.alert('Success', res?.msg || `Quotation ${actionText} successfully!`);
      setConfirmModalOpen(false);
      setActionData({ quotationId: null, quotationCode: null, statusValue: null });
      loadData();
    } catch (err: any) {
      Alert.alert('Error', typeof err === 'string' ? err : 'Failed to update quotation status.');
    }
  };

  // Client-side filtering & search
  const filteredList = (quotationList || []).filter((item: any) => {
    // Filter by status
    if (selectedFilter === 'Pending') {
      if (item.isApproved === 'A' || item.isApproved === 'NA') return false;
    } else if (selectedFilter === 'Approved') {
      if (item.isApproved !== 'A') return false;
    } else if (selectedFilter === 'Rejected') {
      if (item.isApproved !== 'NA') return false;
    }

    // Search query
    if (searchStr.trim().length > 0) {
      const q = searchStr.toLowerCase().trim();
      const matchId = String(item.pId || item.id || '').toLowerCase().includes(q);
      const matchLead = String(item.leadId || '').toLowerCase().includes(q);
      const matchService = String(item.serviceName || '').toLowerCase().includes(q);
      const matchSubject = String(item.pSubject || item.pTitle || '').toLowerCase().includes(q);
      return matchId || matchLead || matchService || matchSubject;
    }

    return true;
  });

  // Pagination calculation
  const totalCount = filteredList.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const paginatedList = filteredList.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const stats = [
    {
      title: 'Total Quotations',
      value: quotationStats?.total ?? quotationList.length,
      color: '#EA580C',
      bg: '#FFF7ED',
      icon: 'reader-outline',
    },
    {
      title: 'Pending',
      value:
        quotationStats?.pending ??
        quotationList.filter((q: any) => q.isApproved !== 'A' && q.isApproved !== 'NA').length,
      color: '#D97706',
      bg: '#FEF3C7',
      icon: 'time-outline',
    },
    {
      title: 'Approved',
      value:
        quotationStats?.approved ??
        quotationList.filter((q: any) => q.isApproved === 'A').length,
      color: '#16A34A',
      bg: '#F0FDF4',
      icon: 'checkmark-circle-outline',
    },
    {
      title: 'Rejected',
      value:
        quotationStats?.rejected ??
        quotationList.filter((q: any) => q.isApproved === 'NA').length,
      color: '#DC2626',
      bg: '#FEF2F2',
      icon: 'close-circle-outline',
    },
  ];

  return (
    <View style={styles.container}>
      {/* Top Navigation Bar with generous safe padding */}
      <View style={styles.topNav}>
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          style={styles.backBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Feather name="arrow-left" size={20} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Quotations</Text>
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
          <Text style={styles.bannerTitle}>Quotations</Text>
          <Text style={styles.bannerSubtitle}>
            Access and manage your quotation requests and approvals.
          </Text>
        </View>

        {/* Stats Row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.statsScroll}
        >
          {stats.map((s, i) => (
            <View
              key={i}
              style={[
                styles.statCard,
                { backgroundColor: s.bg, borderColor: s.color + '33' },
              ]}
            >
              <View style={styles.statHeader}>
                <Ionicons name={s.icon as any} size={18} color={s.color} />
                <Text style={[styles.statValue, { color: s.color }]}>
                  {s.value}
                </Text>
              </View>
              <Text style={styles.statTitle}>{s.title}</Text>
            </View>
          ))}
        </ScrollView>

        {/* Search & Filter Controls */}
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search Quotations..."
              placeholderTextColor="#94A3B8"
              value={searchStr}
              onChangeText={(text) => {
                setSearchStr(text);
                setCurrentPage(1);
              }}
            />
            {searchStr.length > 0 && (
              <TouchableOpacity onPress={() => setSearchStr('')}>
                <Feather name="x" size={15} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>

          {/* Filter Dropdown Pill */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setFilterModalOpen(true)}
            style={styles.filterPill}
          >
            <Text style={styles.filterPillText}>{selectedFilter}</Text>
            <Feather name="chevron-down" size={13} color="#EA580C" />
          </TouchableOpacity>
        </View>

        {/* Quotation Cards List */}
        {isQuotationLoading && !refreshing ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#EA580C" />
            <Text style={styles.loadingText}>Loading quotations...</Text>
          </View>
        ) : paginatedList.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.cardHeader}>
              <View style={styles.infoIconWrapper}>
                <Feather name="info" size={13} color="#EA580C" />
              </View>
              <Text style={styles.cardHeaderTitle}>QUOTATIONS INFORMATION</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={48} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No quotations found</Text>
              <Text style={styles.emptySubtitle}>
                There are no quotations available matching your filter criteria.
              </Text>
            </View>
          </View>
        ) : (
          paginatedList.map((row: any, idx: number) => {
            const pax = parsePax(row.pPax);
            const isApproved = row.isApproved === 'A';
            const isRejected = row.isApproved === 'NA';
            const isPending = !isApproved && !isRejected;

            const statusLabel = isApproved
              ? 'Approved'
              : isRejected
              ? 'Rejected'
              : 'Pending';

            return (
              <View key={row.id || idx} style={styles.card}>
                {/* Top Row: Lead ID / Item Code & Status Badge */}
                <View style={styles.cardTopRow}>
                  <View style={styles.badgeGroup}>
                    {row.leadId ? (
                      <View style={styles.leadIdBadge}>
                        <Text style={styles.leadIdText}>
                          Lead #{row.leadId}
                        </Text>
                      </View>
                    ) : null}
                    <View style={styles.itemCodeBadge}>
                      <Text style={styles.itemCodeText}>
                        {row.pId || `ID #${row.id}`}
                      </Text>
                    </View>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      isApproved
                        ? styles.badgeApproved
                        : isRejected
                        ? styles.badgeRejected
                        : styles.badgePending,
                    ]}
                  >
                    <Ionicons
                      name={
                        isApproved
                          ? 'checkmark-circle'
                          : isRejected
                          ? 'close-circle'
                          : 'time'
                      }
                      size={12}
                      color={
                        isApproved
                          ? '#16A34A'
                          : isRejected
                          ? '#DC2626'
                          : '#D97706'
                      }
                    />
                    <Text
                      style={[
                        styles.statusBadgeText,
                        isApproved
                          ? styles.badgeTextApproved
                          : isRejected
                          ? styles.badgeTextRejected
                          : styles.badgeTextPending,
                      ]}
                    >
                      {statusLabel}
                    </Text>
                  </View>
                </View>

                {/* Service Name & Subject */}
                <Text style={styles.serviceName}>
                  {row.serviceName || 'Custom Tour Quotation'}
                </Text>

                {(row.pSubject || row.pTitle || row.pRemarks) && (
                  <Text style={styles.subjectRemarks} numberOfLines={2}>
                    {row.pSubject || row.pTitle || row.pRemarks}
                  </Text>
                )}

                <View style={styles.divider} />

                {/* Key Details Rows */}
                {/* Customer / Partner */}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Customer</Text>
                  <Text style={styles.detailValue}>
                    {user?.vName || user?.vOwnerName || 'B2B Partner'}
                  </Text>
                </View>

                {/* Travellers */}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Travellers</Text>
                  <View style={styles.travellerBox}>
                    <Ionicons name="person-outline" size={13} color="#EA580C" />
                    <Text style={styles.detailValue}>
                      {pax.adultCount} Adult{pax.adultCount !== 1 ? 's' : ''}
                    </Text>
                    {pax.kidCount > 0 && (
                      <Text style={styles.detailSubValue}>
                        • {pax.kidCount} Child
                      </Text>
                    )}
                    {pax.infantCount > 0 && (
                      <Text style={styles.detailSubValue}>
                        • {pax.infantCount} Infant
                      </Text>
                    )}
                  </View>
                </View>

                {/* Travel Dates */}
                {(row.start_date || row.pTStartDate) && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Travel Dates</Text>
                    <Text style={styles.detailValue}>
                      {formatDate(row.start_date || row.pTStartDate)} →{' '}
                      {formatDate(row.end_date || row.pTEndDate)}
                    </Text>
                  </View>
                )}

                {/* Base Price & Qty */}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Price & Qty</Text>
                  <Text style={styles.detailValue}>
                    {formatCurrency(row.pPrice)}{' '}
                    <Text style={styles.qtyText}>
                      (Qty: {row.pQty || 1})
                    </Text>
                  </Text>
                </View>

                {/* Taxes Breakdown */}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Taxes</Text>
                  <Text style={styles.detailValue}>
                    CGST: {row.pCGSTPer || 0}% | SGST: {row.pSGSTPer || 0}% (
                    {formatCurrency(row.pTaxAmt)})
                  </Text>
                </View>

                {/* Discount */}
                {parseFloat(row.pDiscount) > 0 && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Discount</Text>
                    <Text style={[styles.detailValue, { color: '#EF4444' }]}>
                      - {formatCurrency(row.pDiscount)}
                    </Text>
                  </View>
                )}

                {/* Total Estimated Amount */}
                <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                  <Text style={styles.detailLabel}>Est. Amount</Text>
                  <Text style={[styles.detailValue, styles.estAmountHighlight]}>
                    {formatCurrency(row.pEstAmt)}
                  </Text>
                </View>

                {/* Sender ID / Generated Date */}
                <View style={styles.footerInfoRow}>
                  {row.pSenderId ? (
                    <Text style={styles.footerInfoText}>
                      Sender: {row.pSenderId}
                    </Text>
                  ) : <View />}
                  {row.createdAt ? (
                    <Text style={styles.footerInfoText}>
                      Generated: {formatDate(row.createdAt)}
                    </Text>
                  ) : null}
                </View>

                {/* Action Buttons Row */}
                <View style={styles.actionRow}>
                  {/* PDF / Preview Button */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.downloadBtn}
                    onPress={() => {
                      if (row.proposal_id) {
                        setSelectedProposalId(row.proposal_id);
                      } else {
                        Alert.alert(
                          'Quotation Document',
                          `Quotation #${row.pId || row.id}\nLead #${row.leadId || 'NA'}\nService: ${row.serviceName || 'Tour Package'}\nAmount: ${formatCurrency(row.pEstAmt)}`
                        );
                      }
                    }}
                  >
                    <Feather name="download" size={14} color="#475569" />
                    <Text style={styles.downloadBtnText}>PDF</Text>
                  </TouchableOpacity>

                  {/* Approve Button */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={isApproved}
                    onPress={() => handleActionClick(row.id, row.pId || row.id, 'A')}
                    style={[
                      styles.approveBtn,
                      isApproved && styles.btnDisabled,
                    ]}
                  >
                    <Feather name="check" size={14} color="#FFFFFF" />
                    <Text style={styles.approveBtnText}>
                      {isApproved ? 'Approved' : 'Approve'}
                    </Text>
                  </TouchableOpacity>

                  {/* Reject Button */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={isRejected}
                    onPress={() => handleActionClick(row.id, row.pId || row.id, 'NA')}
                    style={[
                      styles.rejectBtn,
                      isRejected && styles.btnDisabled,
                    ]}
                  >
                    <Feather name="x-circle" size={14} color="#FFFFFF" />
                    <Text style={styles.rejectBtnText}>
                      {isRejected ? 'Rejected' : 'Reject'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

        {/* Pagination Controls */}
        {totalCount > 0 && (
          <View style={styles.paginationRow}>
            <Text style={styles.paginationText}>
              Showing{' '}
              <Text style={{ fontWeight: '700', color: '#0F172A' }}>
                {Math.min((currentPage - 1) * pageSize + 1, totalCount)} -{' '}
                {Math.min(currentPage * pageSize, totalCount)}
              </Text>{' '}
              of {totalCount}
            </Text>

            <View style={styles.paginationControls}>
              <TouchableOpacity
                disabled={currentPage === 1}
                onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
                style={[
                  styles.pageBtn,
                  currentPage === 1 && styles.pageBtnDisabled,
                ]}
              >
                <Feather
                  name="chevron-left"
                  size={16}
                  color={currentPage === 1 ? '#CBD5E1' : '#EA580C'}
                />
              </TouchableOpacity>

              <Text style={styles.pageNumberText}>
                Page {currentPage} of {totalPages}
              </Text>

              <TouchableOpacity
                disabled={currentPage === totalPages}
                onPress={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                style={[
                  styles.pageBtn,
                  currentPage === totalPages && styles.pageBtnDisabled,
                ]}
              >
                <Feather
                  name="chevron-right"
                  size={16}
                  color={currentPage === totalPages ? '#CBD5E1' : '#EA580C'}
                />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Confirmation Modal for Approve / Reject */}
      <Modal
        visible={confirmModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmBox}>
            <View
              style={[
                styles.confirmIconCircle,
                actionData.statusValue === 'A'
                  ? styles.confirmIconApprove
                  : styles.confirmIconReject,
              ]}
            >
              <Feather
                name={actionData.statusValue === 'A' ? 'check' : 'alert-triangle'}
                size={26}
                color={actionData.statusValue === 'A' ? '#16A34A' : '#DC2626'}
              />
            </View>

            <Text style={styles.confirmTitle}>
              {actionData.statusValue === 'A'
                ? 'Approve Quotation?'
                : 'Reject Quotation?'}
            </Text>

            <Text style={styles.confirmMessage}>
              Are you sure you want to{' '}
              <Text style={{ fontWeight: '700' }}>
                {actionData.statusValue === 'A' ? 'APPROVE' : 'REJECT'}
              </Text>{' '}
              Quotation #{actionData.quotationCode || actionData.quotationId}?
            </Text>

            <View style={styles.confirmBtnRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setConfirmModalOpen(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                disabled={isQuotationUpdating}
                onPress={confirmAndSubmitStatus}
                style={[
                  styles.confirmBtn,
                  actionData.statusValue === 'A'
                    ? styles.confirmApprove
                    : styles.confirmReject,
                ]}
              >
                {isQuotationUpdating ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.confirmBtnText}>Confirm</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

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
          <View style={styles.filterModalBox}>
            <Text style={styles.filterModalTitle}>Filter by Status</Text>
            {FILTERS.map((f) => (
              <TouchableOpacity
                key={f}
                activeOpacity={0.7}
                style={[
                  styles.filterOption,
                  selectedFilter === f && styles.filterOptionActive,
                ]}
                onPress={() => {
                  setSelectedFilter(f);
                  setCurrentPage(1);
                  setFilterModalOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    selectedFilter === f && styles.filterOptionTextActive,
                  ]}
                >
                  {f}
                </Text>
                {selectedFilter === f && (
                  <Feather name="check" size={16} color="#EA580C" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Proposal PDF View Modal if linked */}
      <Modal
        visible={!!selectedProposalId}
        animationType="slide"
        onRequestClose={() => setSelectedProposalId(null)}
      >
        {selectedProposalId && (
          <ProposalPreviewView
            id={selectedProposalId}
            onBack={() => setSelectedProposalId(null)}
            navigation={navigation}
          />
        )}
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
    fontSize: 16.5,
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
    paddingVertical: 18,
    paddingHorizontal: 18,
    ...shadow,
    elevation: 3,
    marginBottom: 16,
  },
  bannerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#FED7AA',
    marginTop: 4,
    fontWeight: '500',
  },
  statsScroll: {
    paddingBottom: 14,
    gap: 10,
  },
  statCard: {
    width: 130,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    justifyContent: 'space-between',
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
  },
  statTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    marginLeft: 8,
    paddingVertical: 0,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FDBA74',
    borderRadius: 12,
    height: 42,
    paddingHorizontal: 14,
    gap: 6,
  },
  filterPillText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#EA580C',
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#EA580C',
    fontWeight: '600',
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
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  leadIdBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  leadIdText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  itemCodeBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  itemCodeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  badgeApproved: {
    backgroundColor: '#DCFCE7',
  },
  badgeRejected: {
    backgroundColor: '#FEE2E2',
  },
  badgePending: {
    backgroundColor: '#FEF3C7',
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextApproved: {
    color: '#16A34A',
  },
  badgeTextRejected: {
    color: '#DC2626',
  },
  badgeTextPending: {
    color: '#D97706',
  },
  serviceName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  subjectRemarks: {
    fontSize: 12,
    color: '#64748B',
    fontStyle: 'italic',
    marginBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  detailLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 12.5,
    color: '#0F172A',
    fontWeight: '600',
  },
  qtyText: {
    fontSize: 11.5,
    color: '#2563EB',
    fontWeight: '700',
  },
  detailSubValue: {
    fontSize: 11.5,
    color: '#64748B',
    marginLeft: 4,
  },
  travellerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  estAmountHighlight: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#EA580C',
  },
  footerInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 4,
  },
  footerInfoText: {
    fontSize: 10.5,
    color: '#94A3B8',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
    gap: 5,
  },
  downloadBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
    gap: 5,
  },
  approveBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 12,
    gap: 5,
  },
  rejectBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  btnDisabled: {
    opacity: 0.45,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    marginTop: 6,
  },
  paginationText: {
    fontSize: 12,
    color: '#64748B',
  },
  paginationControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pageBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageBtnDisabled: {
    opacity: 0.4,
  },
  pageNumberText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoIconWrapper: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: 0.5,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 20,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  confirmBox: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    ...shadow,
    elevation: 5,
  },
  confirmIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  confirmIconApprove: {
    backgroundColor: '#DCFCE7',
  },
  confirmIconReject: {
    backgroundColor: '#FEE2E2',
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
    textAlign: 'center',
  },
  confirmMessage: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  confirmBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  confirmBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmApprove: {
    backgroundColor: '#10B981',
  },
  confirmReject: {
    backgroundColor: '#EF4444',
  },
  confirmBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  filterModalBox: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    ...shadow,
    elevation: 4,
  },
  filterModalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  filterOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  filterOptionActive: {
    backgroundColor: '#FFF7ED',
  },
  filterOptionText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#334155',
  },
  filterOptionTextActive: {
    color: '#EA580C',
    fontWeight: '700',
  },
});
