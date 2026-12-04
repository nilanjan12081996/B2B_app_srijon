// @ts-nocheck
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  getB2BLastApprovedQuotation,
  getB2BLatestPotential,
  getB2BPotentialsByLead,
  getB2BProposalCalculations,
} from '../../../services/b2bLeadDetailsApi';
import {
  formatDecimalCurrency,
  formatRoundedCurrency,
  normalizeItiPaxItems,
  safeParse,
} from '../../../utils/leadDetailsHelpers';
import { LeadItineraryMatrixCard } from './LeadItineraryMatrixCard';

const parsePaxCounts = (rawPax: any, fallback?: any) => {
  const parsed = safeParse(rawPax, null);
  if (parsed && typeof parsed === 'object') {
    return {
      adults:
        parseInt(parsed.adultCount || parsed.adult || parsed.adults || 0, 10) ||
        0,
      kids:
        parseInt(
          parsed.kidCount || parsed.kid || parsed.child || parsed.children || 0,
          10
        ) || 0,
      infants:
        parseInt(
          parsed.infantCount || parsed.infant || parsed.infants || 0,
          10
        ) || 0,
    };
  }
  return {
    adults: fallback?.adultCount ?? 0,
    kids: fallback?.kidCount ?? 0,
    infants: fallback?.infantCount ?? 0,
  };
};

export const QuotationHistorySection: React.FC<{
  leadQuotations: any[];
  activeLeadDetails?: any;
  onOpenPdf: (id: string | number, type: 'quotation') => void;
}> = ({ leadQuotations = [], activeLeadDetails, onOpenPdf }) => {
  const [expanded, setExpanded] = useState(true);
  const safetyList = Array.isArray(leadQuotations) ? leadQuotations : [];

  const getClientName = (row: any) =>
    activeLeadDetails?.bookingDetails?.name ||
    row?.customerName ||
    row?.clientName ||
    'Client Quotation';

  return (
    <View style={styles.sectionCard}>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => setExpanded((p) => !p)}
        style={styles.sectionHeaderRow}
      >
        <View style={styles.headerLeft}>
          <Ionicons name="reader-outline" size={16} color="#EA580C" />
          <Text style={styles.sectionTitle}>Sent Quotation History</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{safetyList.length}</Text>
          </View>
        </View>
        <Feather
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color="#64748B"
        />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.sectionBody}>
          {safetyList.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                No matching quotation listings found for this lead instance.
              </Text>
            </View>
          ) : (
            safetyList.map((row: any, index: number) => {
              const pax = parsePaxCounts(row.pPax);
              const statusLabel =
                row.isApproved === 'A'
                  ? 'Accepted'
                  : row.isApproved === 'NA'
                  ? 'Rejected'
                  : 'Pending';
              const statusBg =
                row.isApproved === 'A'
                  ? '#DCFCE7'
                  : row.isApproved === 'NA'
                  ? '#FEE2E2'
                  : '#FFEDD5';
              const statusColor =
                row.isApproved === 'A'
                  ? '#15803D'
                  : row.isApproved === 'NA'
                  ? '#B91C1C'
                  : '#C2410C';

              return (
                <View key={row.id || index} style={styles.itemCard}>
                  <View style={styles.itemTopRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>
                        {getClientName(row)}
                      </Text>
                      <Text style={styles.itemCode}>
                        {row.pId || row.leadId || 'N/A'} ·{' '}
                        {row.serviceName || '-'}
                      </Text>
                    </View>
                    <View
                      style={[styles.statusBadge, { backgroundColor: statusBg }]}
                    >
                      <Text
                        style={[styles.statusBadgeText, { color: statusColor }]}
                      >
                        {statusLabel}
                      </Text>
                    </View>
                  </View>

                  {row.pTitle ? (
                    <Text style={styles.subText} numberOfLines={2}>
                      Subject: {row.pTitle}
                    </Text>
                  ) : null}

                  <View style={styles.metaGrid}>
                    <View style={styles.metaCell}>
                      <Text style={styles.metaLabel}>Est. Price</Text>
                      <Text style={styles.metaValue}>
                        ₹ {formatDecimalCurrency(row.pPrice)}
                      </Text>
                    </View>
                    <View style={styles.metaCell}>
                      <Text style={styles.metaLabel}>Qty / A-K-I</Text>
                      <Text style={styles.metaValue}>
                        {row.pQty || 1} · {pax.adults}/{pax.kids}/{pax.infants}
                      </Text>
                    </View>
                    <View style={styles.metaCell}>
                      <Text style={styles.metaLabel}>Dates</Text>
                      <Text style={styles.metaValue}>
                        {row.pTStartDate || row.start_date || '-'} →{' '}
                        {row.pTEndDate || row.end_date || '-'}
                      </Text>
                    </View>
                    <View style={styles.metaCell}>
                      <Text style={styles.metaLabel}>Tax / Discount</Text>
                      <Text style={styles.metaValue}>
                        ₹{formatDecimalCurrency(row.pTaxAmt)} / ₹
                        {formatDecimalCurrency(row.pDiscount)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.itemFooterRow}>
                    <View>
                      <Text style={styles.metaLabel}>
                        Price ({row.pSenderId || 'SYSTEM'})
                      </Text>
                      <Text style={styles.amountHighlight}>
                        ₹ {formatRoundedCurrency(row.pEstAmt)}
                      </Text>
                    </View>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => onOpenPdf(row.id, 'quotation')}
                      style={styles.pdfBtn}
                    >
                      <Ionicons
                        name="document-outline"
                        size={14}
                        color="#DC2626"
                      />
                      <Text style={styles.pdfBtnText}>View PDF</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>
      )}
    </View>
  );
};

export const QuotationDetailsSection: React.FC<{
  leadId: string | number;
  discount?: number;
  itineraryCloneId?: string | number;
  itiPaxItems?: any[];
  paxSummary?: { adultCount?: number; kidCount?: number; infantCount?: number };
  onOpenPdf: (id: string | number, type: 'itinerary') => void;
}> = ({
  leadId,
  discount = 0,
  itineraryCloneId,
  itiPaxItems = [],
  paxSummary,
  onOpenPdf,
}) => {
  const [editableItems, setEditableItems] = useState<any[]>([]);
  const [quotationData, setQuotationData] = useState<any>(null);
  const [calcFallback, setCalcFallback] = useState<any>(null);
  const [matrixSourceLabel, setMatrixSourceLabel] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!leadId) return;
    let cancelled = false;
    async function load() {
      try {
        setIsLoading(true);
        const res = await getB2BLastApprovedQuotation(leadId);
        if (cancelled) return;

        if (res?.data) {
          setQuotationData(res.data);
          const parsedItems = normalizeItiPaxItems(res.data.totalJSON);
          if (parsedItems.length > 0) {
            setEditableItems(parsedItems);
            setMatrixSourceLabel('Approved Quotation');
            return;
          }
        }

        if (Array.isArray(itiPaxItems) && itiPaxItems.length > 0) {
          setEditableItems(itiPaxItems);
          setMatrixSourceLabel('Approved Proposal');
          return;
        }

        const calcRes = await getB2BProposalCalculations(
          leadId,
          Number(discount) || 0,
          'SP'
        ).catch(() => null);
        if (cancelled) return;

        if (calcRes?.calculations) {
          setCalcFallback(calcRes.calculations);
          const calcItems = normalizeItiPaxItems(
            calcRes.calculations.itiPaxItems
          );
          if (calcItems.length > 0) {
            setEditableItems(calcItems);
            setMatrixSourceLabel('Package Rate Matrix');
          }
        }
      } catch (err) {
        console.log('Failed to fetch B2B quotation details:', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [leadId]);

  useEffect(() => {
    if (
      !quotationData &&
      Array.isArray(itiPaxItems) &&
      itiPaxItems.length > 0 &&
      editableItems.length === 0
    ) {
      setEditableItems(itiPaxItems);
      setMatrixSourceLabel('Approved Proposal');
    }
  }, [itiPaxItems, quotationData]);

  const pax = quotationData?.pPax
    ? parsePaxCounts(quotationData.pPax, paxSummary)
    : {
        adults:
          calcFallback?.paxCounts?.adultCount ?? paxSummary?.adultCount ?? 0,
        kids: calcFallback?.paxCounts?.kidCount ?? paxSummary?.kidCount ?? 0,
        infants:
          calcFallback?.paxCounts?.infantCount ?? paxSummary?.infantCount ?? 0,
      };

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeaderRow}>
        <View style={[styles.headerLeft, { flex: 1, flexWrap: 'wrap' }]}>
          <Ionicons name="list-outline" size={16} color="#EA580C" />
          <Text style={styles.sectionTitle}>Quotation Details</Text>
          {matrixSourceLabel ? (
            <View style={styles.countPill}>
              <Text style={styles.countPillText}>{matrixSourceLabel}</Text>
            </View>
          ) : null}
        </View>
        {itineraryCloneId ? (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onOpenPdf(itineraryCloneId, 'itinerary')}
            style={styles.pdfBtn}
          >
            <Feather name="eye" size={13} color="#DC2626" />
            <Text style={styles.pdfBtnText}>View PDF</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.paxBar}>
        <Text style={styles.paxBarText}>ADULTS: {pax.adults}</Text>
        <Text style={styles.paxBarText}>KIDS: {pax.kids}</Text>
        <Text style={styles.paxBarText}>INFANTS: {pax.infants}</Text>
      </View>

      <View style={styles.sectionBody}>
        {isLoading && !quotationData && editableItems.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color="#EA580C" />
            <Text style={styles.loadingText}>Loading quotation data...</Text>
          </View>
        ) : (
          <LeadItineraryMatrixCard
            items={editableItems}
            discount={quotationData?.pDiscount ?? discount}
            emptyText="No approved quotation matrix available yet."
          />
        )}
      </View>
    </View>
  );
};

export const PotentialHistorySection: React.FC<{
  leadId: string | number;
  activeLeadDetails?: any;
  onDataLoaded?: (list: any[]) => void;
  onOpenPdf: (id: string | number, type: 'potential') => void;
}> = ({ leadId, activeLeadDetails, onDataLoaded, onOpenPdf }) => {
  const [list, setList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [historyModal, setHistoryModal] = useState<{
    open: boolean;
    title: string;
    time: string;
    comment: string;
    statusLabel: string;
  }>({ open: false, title: '', time: '', comment: '', statusLabel: '' });

  useEffect(() => {
    if (!leadId) return;
    let cancelled = false;
    async function load() {
      try {
        setIsLoading(true);
        const res = await getB2BPotentialsByLead(leadId);
        const items = Array.isArray(res?.list) ? res.list : [];
        if (!cancelled) {
          setList(items);
          onDataLoaded?.(items);
        }
      } catch (err) {
        console.log('Failed to fetch B2B potentials:', err);
        if (!cancelled) {
          setList([]);
          onDataLoaded?.([]);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [leadId]);

  const getClientName = (row: any) =>
    activeLeadDetails?.bookingDetails?.name ||
    row?.customerName ||
    row?.clientName ||
    'Client Potential';

  return (
    <View style={styles.sectionCard}>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={() => setExpanded((p) => !p)}
        style={styles.sectionHeaderRow}
      >
        <View style={styles.headerLeft}>
          <Ionicons name="trending-up-outline" size={16} color="#EA580C" />
          <Text style={styles.sectionTitle}>Potential History</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{list.length}</Text>
          </View>
        </View>
        <Feather
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color="#64748B"
        />
      </TouchableOpacity>

      {expanded && (
        <View style={styles.sectionBody}>
          {isLoading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color="#EA580C" />
              <Text style={styles.loadingText}>Loading potentials...</Text>
            </View>
          ) : list.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyText}>
                No potential versions found for this lead.
              </Text>
            </View>
          ) : (
            list.map((row: any, idx: number) => {
              const pax = parsePaxCounts(row.pPax);
              const userStatus = !row.user_approve_time
                ? 'Pending'
                : Number(row.user_approve) === 1
                ? 'Accepted'
                : 'Rejected';
              const adminStatus = !row.crm_approve_time
                ? 'Pending'
                : Number(row.crm_approve) === 1
                ? 'Accepted'
                : Number(row.crm_approve) === 2
                ? 'Accepted (User)'
                : 'Rejected';

              return (
                <View key={row.id || idx} style={styles.itemCard}>
                  <View style={styles.itemTopRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle}>
                        {getClientName(row)}
                      </Text>
                      <Text style={styles.itemCode}>
                        {row.pId || row.leadId || 'N/A'} ·{' '}
                        {row.serviceName || '-'}
                      </Text>
                    </View>
                  </View>

                  {/* User & Admin Approval Badges (tap for history modal) */}
                  <View style={styles.approvalBadgesRow}>
                    <TouchableOpacity
                      onPress={() =>
                        setHistoryModal({
                          open: true,
                          title: 'User Approval History',
                          time: row.user_approve_time || '-',
                          comment:
                            row.user_approve_comment || 'No comment recorded',
                          statusLabel: userStatus,
                        })
                      }
                      style={[
                        styles.approvalBadge,
                        {
                          backgroundColor: !row.user_approve_time
                            ? '#FFEDD5'
                            : Number(row.user_approve) === 1
                            ? '#DCFCE7'
                            : '#FEE2E2',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.approvalBadgeText,
                          {
                            color: !row.user_approve_time
                              ? '#C2410C'
                              : Number(row.user_approve) === 1
                              ? '#15803D'
                              : '#B91C1C',
                          },
                        ]}
                      >
                        User: {userStatus}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() =>
                        setHistoryModal({
                          open: true,
                          title: 'Admin Approval History',
                          time: row.crm_approve_time || '-',
                          comment:
                            row.crm_approve_comment || 'No comment recorded',
                          statusLabel: adminStatus,
                        })
                      }
                      style={[
                        styles.approvalBadge,
                        {
                          backgroundColor: !row.crm_approve_time
                            ? '#FFEDD5'
                            : Number(row.crm_approve) === 1
                            ? '#DCFCE7'
                            : Number(row.crm_approve) === 2
                            ? '#CCFBF1'
                            : '#FEE2E2',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.approvalBadgeText,
                          {
                            color: !row.crm_approve_time
                              ? '#C2410C'
                              : Number(row.crm_approve) === 1
                              ? '#15803D'
                              : Number(row.crm_approve) === 2
                              ? '#0F766E'
                              : '#B91C1C',
                          },
                        ]}
                      >
                        Admin: {adminStatus}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.metaGrid}>
                    <View style={styles.metaCell}>
                      <Text style={styles.metaLabel}>Price</Text>
                      <Text style={styles.metaValue}>
                        ₹ {formatDecimalCurrency(row.pPrice)}
                      </Text>
                    </View>
                    <View style={styles.metaCell}>
                      <Text style={styles.metaLabel}>Qty / A-K-I</Text>
                      <Text style={styles.metaValue}>
                        {row.pQty || 1} · {pax.adults}/{pax.kids}/{pax.infants}
                      </Text>
                    </View>
                    <View style={styles.metaCell}>
                      <Text style={styles.metaLabel}>Dates</Text>
                      <Text style={styles.metaValue}>
                        {row.pTStartDate || row.start_date || '-'} →{' '}
                        {row.pTEndDate || row.end_date || '-'}
                      </Text>
                    </View>
                    <View style={styles.metaCell}>
                      <Text style={styles.metaLabel}>Tax / Discount</Text>
                      <Text style={styles.metaValue}>
                        ₹{formatDecimalCurrency(row.pTaxAmt)} / ₹
                        {formatDecimalCurrency(row.pDiscount)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.itemFooterRow}>
                    <View>
                      <Text style={styles.metaLabel}>
                        Est. Amount ({row.pSenderId || 'SYSTEM'})
                      </Text>
                      <Text style={styles.amountHighlight}>
                        ₹ {formatRoundedCurrency(row.pEstAmt)}
                      </Text>
                    </View>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => onOpenPdf(row.id, 'potential')}
                      style={styles.pdfBtn}
                    >
                      <Ionicons
                        name="document-outline"
                        size={14}
                        color="#DC2626"
                      />
                      <Text style={styles.pdfBtnText}>View PDF</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </View>
      )}

      {/* Approval History Modal */}
      <Modal
        visible={historyModal.open}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setHistoryModal((p) => ({ ...p, open: false }))
        }
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{historyModal.title}</Text>
              <TouchableOpacity
                onPress={() =>
                  setHistoryModal((p) => ({ ...p, open: false }))
                }
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalBody}>
              <Text style={styles.modalLine}>
                <Text style={styles.modalBold}>Status: </Text>
                {historyModal.statusLabel}
              </Text>
              <Text style={styles.modalLine}>
                <Text style={styles.modalBold}>Updated At: </Text>
                {historyModal.time}
              </Text>
              <Text style={[styles.modalBold, { marginTop: 4 }]}>Comment:</Text>
              <View style={styles.commentBox}>
                <Text style={styles.commentText}>{historyModal.comment}</Text>
              </View>
            </View>
            <TouchableOpacity
              onPress={() =>
                setHistoryModal((p) => ({ ...p, open: false }))
              }
              style={styles.modalCloseBtn}
            >
              <Text style={styles.modalCloseBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export const PotentialDetailsSection: React.FC<{
  leadId: string | number;
  latestPotential?: any;
  lastApprovedQuotation?: any;
  itineraryCloneId?: string | number;
  paxArr?: any[];
  discount?: number;
  onOpenPdf: (id: string | number, type: 'itinerary') => void;
}> = ({
  leadId,
  latestPotential,
  lastApprovedQuotation,
  itineraryCloneId,
  paxArr = [],
  discount = 0,
  onOpenPdf,
}) => {
  const [apiPotentialData, setApiPotentialData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!leadId) return;
    let cancelled = false;
    async function load() {
      try {
        setIsLoading(true);
        const res = await getB2BLatestPotential(leadId);
        if (!cancelled && res?.list) {
          setApiPotentialData(res.list);
        }
      } catch (err) {
        console.log('Failed to fetch B2B latest potential:', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [leadId, latestPotential?.id]);

  const quotation = apiPotentialData || latestPotential || lastApprovedQuotation;
  const itiPaxItems = quotation?.totalJSON
    ? normalizeItiPaxItems(quotation.totalJSON)
    : [];
  const activeDiscount = quotation?.pDiscount ?? discount ?? 0;

  const defaultPax =
    Array.isArray(paxArr) && paxArr.length > 0 ? paxArr[0] : null;
  const pax = quotation?.pPax
    ? parsePaxCounts(quotation.pPax)
    : {
        adults: defaultPax?.adults || 0,
        kids: defaultPax?.kids || 0,
        infants: defaultPax?.infants || 0,
      };

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="analytics-outline" size={16} color="#EA580C" />
          <Text style={styles.sectionTitle}>Potential Details</Text>
        </View>
        {itineraryCloneId ? (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onOpenPdf(itineraryCloneId, 'itinerary')}
            style={styles.pdfBtn}
          >
            <Feather name="eye" size={13} color="#DC2626" />
            <Text style={styles.pdfBtnText}>View PDF</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.paxBar}>
        <Text style={styles.paxBarText}>ADULTS: {pax.adults}</Text>
        <Text style={styles.paxBarText}>KIDS: {pax.kids}</Text>
        <Text style={styles.paxBarText}>INFANTS: {pax.infants}</Text>
      </View>

      <View style={styles.sectionBody}>
        {isLoading && !quotation ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color="#EA580C" />
            <Text style={styles.loadingText}>Loading potential details...</Text>
          </View>
        ) : (
          <LeadItineraryMatrixCard
            items={itiPaxItems}
            discount={activeDiscount}
            emptyText="No potential itinerary items available."
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FED7AA',
    marginBottom: 14,
    overflow: 'hidden',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FFF7F4',
    borderBottomWidth: 1,
    borderBottomColor: '#FFEDD5',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  countPill: {
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 10,
  },
  countPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#EA580C',
  },
  sectionBody: {
    padding: 12,
    gap: 10,
  },
  emptyBox: {
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  loadingBox: {
    padding: 16,
    alignItems: 'center',
    gap: 6,
  },
  loadingText: {
    fontSize: 12,
    color: '#64748B',
  },
  itemCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 11,
    gap: 8,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  itemCode: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  subText: {
    fontSize: 11.5,
    color: '#475569',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  approvalBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  approvalBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
  },
  approvalBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaCell: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  metaLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
  metaValue: {
    fontSize: 11.5,
    color: '#0F172A',
    fontWeight: '700',
    marginTop: 1,
  },
  itemFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  amountHighlight: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2563EB',
  },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pdfBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#DC2626',
  },
  paxBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 7,
    backgroundColor: '#FFFBEB',
    borderBottomWidth: 1,
    borderBottomColor: '#FDE68A',
  },
  paxBarText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 10,
  },
  modalTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalBody: {
    paddingVertical: 12,
    gap: 6,
  },
  modalLine: {
    fontSize: 12.5,
    color: '#334155',
  },
  modalBold: {
    fontWeight: '700',
    color: '#0F172A',
    fontSize: 12.5,
  },
  commentBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 10,
  },
  commentText: {
    fontSize: 12,
    color: '#334155',
  },
  modalCloseBtn: {
    backgroundColor: '#EA580C',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
