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
  fetchCustomerProposals,
  updateProposalStatusB2B,
} from '../../slice/paymentSlice';
import { shadow } from '../tour/components/theme';
import { ProposalPreviewView } from './ProposalPreviewView';

interface ProposalsViewProps {
  onBack: () => void;
  navigation: any;
}

const FILTERS = ['All', 'Pending', 'Accepted', 'Rejected'];

const parsePax = (paxString: any) => {
  try {
    if (!paxString) return { adultCount: 0, kidCount: 0, infantCount: 0 };
    return typeof paxString === 'string' ? JSON.parse(paxString) : paxString;
  } catch {
    return { adultCount: 0, kidCount: 0, infantCount: 0 };
  }
};

const formatCurrency = (val: any) => {
  if (val === null || val === undefined) return 'NA';
  const num = parseFloat(val);
  if (isNaN(num)) return 'NA';
  return `₹${num.toLocaleString('en-IN')}`;
};

export const ProposalsView: React.FC<ProposalsViewProps> = ({ onBack, navigation }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state: any) => state.auth);
  const {
    proposalList,
    proposalStats,
    proposalPagination,
    isProposalsLoading,
    isStatusUpdating,
  } = useSelector((state: any) => state.payment);

  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;
  const [searchStr, setSearchStr] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedProposalId, setSelectedProposalId] = useState<any | null>(null);

  // Confirm Modal state
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [actionData, setActionData] = useState<{
    proposalId: any;
    statusValue: 'A' | 'NA' | null;
  }>({ proposalId: null, statusValue: null });

  const loadData = useCallback(() => {
    let params: any = { page: currentPage, limit: rowsPerPage };
    if (searchStr) params.q = searchStr;
    if (selectedFilter === 'Pending') params.status = 'P';
    if (selectedFilter === 'Accepted') params.status = 'A';
    if (selectedFilter === 'Rejected') params.status = 'NA';

    dispatch(fetchCustomerProposals(params) as any);
  }, [currentPage, rowsPerPage, searchStr, selectedFilter, dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleActionClick = (proposalId: any, statusValue: 'A' | 'NA') => {
    setActionData({ proposalId, statusValue });
    setConfirmModalOpen(true);
  };

  const confirmAndSubmitStatus = async () => {
    const { proposalId, statusValue } = actionData;
    if (!proposalId || !statusValue) return;
    const actionText = statusValue === 'A' ? 'Approve' : 'Reject';

    try {
      const payload = {
        id: proposalId,
        isApproved: statusValue,
        approvedBy: user?.vUserName || user?.vName || 'Vendor',
      };

      const res = await dispatch(updateProposalStatusB2B(payload) as any).unwrap();
      setConfirmModalOpen(false);
      Alert.alert('Success', res?.msg || `Proposal ${actionText}d successfully!`);
      loadData();
    } catch (err: any) {
      setConfirmModalOpen(false);
      Alert.alert('Error', err || `Failed to ${actionText} proposal.`);
    }
  };

  // Stats badges matching web
  const stats = [
    {
      title: 'Total',
      value: proposalStats?.totalProposals || 0,
      color: '#3B82F6',
      bg: '#EFF6FF',
    },
    {
      title: 'Requested',
      value: proposalStats?.requested || 0,
      color: '#8B5CF6',
      bg: '#F5F3FF',
    },
    {
      title: 'Pending',
      value: proposalStats?.pending || 0,
      color: '#F59E0B',
      bg: '#FFFBEB',
    },
    {
      title: 'Sent',
      value: proposalStats?.sent || 0,
      color: '#EAB308',
      bg: '#FEFCE8',
    },
    {
      title: 'Accepted',
      value: proposalStats?.accepted || 0,
      color: '#10B981',
      bg: '#ECFDF5',
    },
    {
      title: 'Rejected',
      value: proposalStats?.rejected || 0,
      color: '#EF4444',
      bg: '#FEF2F2',
    },
  ];

  return (
    <View style={styles.container}>
      {/* Top Navigation */}
      <View style={styles.topNav}>
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          style={styles.backBtn}
        >
          <Feather name="arrow-left" size={20} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Proposals</Text>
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
          <Text style={styles.bannerTitle}>Proposals</Text>
          <Text style={styles.bannerSubtitle}>
            Track your fixed deposits and proposal statuses.
          </Text>
        </View>

        {/* Stats Carousel / Row */}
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
              <Text style={[styles.statValue, { color: s.color }]}>
                {s.value}
              </Text>
              <Text style={styles.statTitle}>{s.title}</Text>
            </View>
          ))}
        </ScrollView>

        {/* Search & Filter Row */}
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Feather name="search" size={16} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search Proposals..."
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

        {/* Proposal Cards List */}
        {isProposalsLoading && !refreshing ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#EA580C" />
            <Text style={styles.loadingText}>Loading proposals...</Text>
          </View>
        ) : !proposalList || proposalList.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.cardHeader}>
              <View style={styles.infoIconWrapper}>
                <Feather name="info" size={13} color="#EA580C" />
              </View>
              <Text style={styles.cardHeaderTitle}>PROPOSALS INFORMATION</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.emptyContainer}>
              <Ionicons name="documents-outline" size={46} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No proposals found.</Text>
              <Text style={styles.emptySubtitle}>
                There are no proposals matching your selected criteria.
              </Text>
            </View>
          </View>
        ) : (
          proposalList.map((row: any, idx: number) => {
            const pax = parsePax(row.pPax);
            const isApproved = row.isApproved === 'A';
            const isRejected = row.isApproved === 'NA';
            const isPending = !isApproved && !isRejected;

            const statusLabel = isApproved
              ? 'Accepted'
              : isRejected
              ? 'Rejected'
              : 'Pending';

            return (
              <View key={row.id || idx} style={styles.proposalCard}>
                {/* Card Top: Lead ID & Status Badge */}
                <View style={styles.cardTopRow}>
                  <View style={styles.leadIdBadge}>
                    <Text style={styles.leadIdText}>
                      Lead #{row.leadId || 'NA'}
                    </Text>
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

                {/* Service Name & Title */}
                <Text style={styles.serviceName}>
                  {row.serviceName || 'Custom Tour Proposal'}
                </Text>

                {(row.pTitle || row.pRemarks) && (
                  <Text style={styles.titleRemarks} numberOfLines={2}>
                    {row.pTitle || row.pRemarks}
                  </Text>
                )}

                <View style={styles.divider} />

                {/* Key Details Rows */}
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Travellers</Text>
                  <View style={styles.travellerBox}>
                    <Ionicons name="person-outline" size={13} color="#EA580C" />
                    <Text style={styles.detailValue}>
                      {pax.adultCount || 0} Adults
                    </Text>
                    {(pax.kidCount > 0 || pax.infantCount > 0) && (
                      <Text style={styles.detailSubValue}>
                        • {pax.kidCount || 0} Kids
                      </Text>
                    )}
                  </View>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Travel Dates</Text>
                  <Text style={styles.detailValue}>
                    {row.pTStartDate || 'NA'} → {row.pTEndDate || 'NA'}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Base Price</Text>
                  <Text style={styles.detailValue}>
                    {formatCurrency(row.pPrice)}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Taxes</Text>
                  <Text style={styles.detailValue}>
                    CGST: {row.pCGSTPer || 0}% | SGST: {row.pSGSTPer || 0}% (
                    {formatCurrency(row.pTaxAmt)})
                  </Text>
                </View>

                {parseFloat(row.pDiscount) > 0 && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Discount</Text>
                    <Text style={[styles.detailValue, { color: '#EF4444' }]}>
                      - {formatCurrency(row.pDiscount)}
                    </Text>
                  </View>
                )}

                <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                  <Text style={styles.detailLabel}>Est. Amount</Text>
                  <Text style={[styles.detailValue, styles.estAmountHighlight]}>
                    {formatCurrency(row.pEstAmt)}
                  </Text>
                </View>

                {row.createdAt && (
                  <Text style={styles.dateGenerated}>
                    Generated:{' '}
                    {new Date(row.createdAt).toLocaleDateString('en-GB')}
                  </Text>
                )}

                {/* Bottom Action Buttons */}
                <View style={styles.actionRow}>
                  {/* Download / View PDF */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.downloadBtn}
                    onPress={() => {
                      setSelectedProposalId(row.id);
                    }}
                  >
                    <Feather name="download" size={15} color="#475569" />
                    <Text style={styles.downloadBtnText}>PDF</Text>
                  </TouchableOpacity>

                  {/* Approve Button */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={isApproved}
                    onPress={() => handleActionClick(row.id, 'A')}
                    style={[
                      styles.approveBtn,
                      isApproved && styles.btnDisabled,
                    ]}
                  >
                    <Feather name="check" size={15} color="#FFFFFF" />
                    <Text style={styles.approveBtnText}>
                      {isApproved ? 'Approved' : 'Approve'}
                    </Text>
                  </TouchableOpacity>

                  {/* Reject Button */}
                  <TouchableOpacity
                    activeOpacity={0.8}
                    disabled={isRejected}
                    onPress={() => handleActionClick(row.id, 'NA')}
                    style={[
                      styles.rejectBtn,
                      isRejected && styles.btnDisabled,
                    ]}
                  >
                    <Feather name="x-circle" size={15} color="#FFFFFF" />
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
        <View style={styles.paginationRow}>
          <Text style={styles.pageInfoText}>
            Page {currentPage} of {proposalPagination?.totalPages || 1}
          </Text>

          <View style={styles.pageButtonsGroup}>
            <TouchableOpacity
              activeOpacity={0.7}
              disabled={currentPage <= 1}
              onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
              style={[
                styles.pageNavBtn,
                currentPage <= 1 && styles.pageNavDisabled,
              ]}
            >
              <Feather
                name="chevron-left"
                size={16}
                color={currentPage <= 1 ? '#CBD5E1' : '#1E293B'}
              />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              disabled={currentPage >= (proposalPagination?.totalPages || 1)}
              onPress={() =>
                setCurrentPage((p) =>
                  Math.min(proposalPagination?.totalPages || 1, p + 1)
                )
              }
              style={[
                styles.pageNavBtn,
                currentPage >= (proposalPagination?.totalPages || 1) &&
                  styles.pageNavDisabled,
              ]}
            >
              <Feather
                name="chevron-right"
                size={16}
                color={
                  currentPage >= (proposalPagination?.totalPages || 1)
                    ? '#CBD5E1'
                    : '#1E293B'
                }
              />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Confirmation Modal */}
      <Modal
        visible={confirmModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isStatusUpdating) setConfirmModalOpen(false);
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmBox}>
            <View style={styles.confirmHeader}>
              <Text style={styles.confirmTitle}>Confirm Action</Text>
              <TouchableOpacity
                onPress={() => !isStatusUpdating && setConfirmModalOpen(false)}
              >
                <Feather name="x" size={18} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            <Text style={styles.confirmDesc}>
              Are you sure you want to{' '}
              <Text
                style={{
                  fontWeight: '700',
                  color: actionData.statusValue === 'A' ? '#10B981' : '#EF4444',
                }}
              >
                {actionData.statusValue === 'A' ? 'Approve' : 'Reject'}
              </Text>{' '}
              this proposal? This action cannot be undone.
            </Text>

            <View style={styles.confirmActionRow}>
              <TouchableOpacity
                disabled={isStatusUpdating}
                onPress={() => setConfirmModalOpen(false)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                disabled={isStatusUpdating}
                onPress={confirmAndSubmitStatus}
                style={[
                  styles.confirmBtn,
                  actionData.statusValue === 'A'
                    ? styles.confirmApprove
                    : styles.confirmReject,
                ]}
              >
                {isStatusUpdating ? (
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

      {/* Full Screen Proposal Preview / PDF View Modal */}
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
  statsScroll: {
    paddingVertical: 14,
    gap: 8,
  },
  statCard: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    alignItems: 'center',
    minWidth: 85,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
  },
  statTitle: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#475569',
    marginTop: 2,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    color: '#0F172A',
    padding: 0,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#EA580C',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EA580C',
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
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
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
  proposalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...shadow,
    elevation: 2,
    marginBottom: 14,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  leadIdBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  leadIdText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeApproved: {
    backgroundColor: '#ECFDF5',
  },
  badgeRejected: {
    backgroundColor: '#FEF2F2',
  },
  badgePending: {
    backgroundColor: '#FFFBEB',
  },
  statusBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  badgeTextApproved: {
    color: '#059669',
  },
  badgeTextRejected: {
    color: '#DC2626',
  },
  badgeTextPending: {
    color: '#D97706',
  },
  serviceName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },
  titleRemarks: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontStyle: 'italic',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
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
    color: '#1E293B',
    fontWeight: '600',
  },
  detailSubValue: {
    fontSize: 11.5,
    color: '#94A3B8',
  },
  travellerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  estAmountHighlight: {
    color: '#EA580C',
    fontWeight: '800',
    fontSize: 13.5,
  },
  dateGenerated: {
    fontSize: 10.5,
    color: '#94A3B8',
    marginTop: 6,
    textAlign: 'right',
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
    gap: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#F8FAFC',
  },
  downloadBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#475569',
  },
  approveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: '#10B981',
    borderRadius: 12,
    paddingVertical: 8,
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
    gap: 4,
    backgroundColor: '#EF4444',
    borderRadius: 12,
    paddingVertical: 8,
  },
  rejectBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  btnDisabled: {
    opacity: 0.4,
  },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    marginTop: 4,
  },
  pageInfoText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  pageButtonsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pageNavBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageNavDisabled: {
    backgroundColor: '#F8FAFC',
    borderColor: '#F1F5F9',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  confirmBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    ...shadow,
    elevation: 6,
  },
  confirmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  confirmDesc: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
    marginBottom: 20,
  },
  confirmActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  confirmBtn: {
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderRadius: 10,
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
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    ...shadow,
    elevation: 5,
  },
  filterModalTitle: {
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
});

