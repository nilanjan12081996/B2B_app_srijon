// @ts-nocheck
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  customerApproveB2BConfirmItinerary,
  getB2BApprovedInvoiceItems,
  getB2BConfirmItinerary,
  getB2BInvoiceDetails,
  getB2BPaymentCaptures,
  getB2BPaymentNegotiationList,
  getB2BPaymentTypes,
  getB2BVoucherDetails,
} from '../../../services/b2bLeadDetailsApi';
import { FILE_PATH } from '../../../utils/axiosConfig';
import {
  buildSectionCityCards,
  computeDayPricesFromItiItems,
  extractPotItemsFromRecord,
  formatDecimalCurrency,
  getDayHeaderCities,
  getSectionDisplayCities,
  parseConfirmDayMeta,
  resolveConfirmDayDate,
  safeParse,
} from '../../../utils/leadDetailsHelpers';

/* ============================================================================
 * 1. CONFIRM PAX DETAILS (READ-ONLY)
 * ============================================================================ */
export const ConfirmPaxSection: React.FC<{
  leadData: any;
  bookingDetails?: any;
}> = ({ leadData, bookingDetails }) => {
  const paxArr = useMemo(() => {
    const raw =
      leadData?.paxDetails?.paxArr ||
      bookingDetails?.paxArr ||
      leadData?.paxArr ||
      [];
    return Array.isArray(raw) ? raw : [];
  }, [leadData, bookingDetails]);

  const [collapsedMap, setCollapsedMap] = useState<Record<number, boolean>>({});

  const openDoc = (fileName: string) => {
    const base = FILE_PATH || 'http://10.0.2.2:3001/images/';
    Linking.openURL(`${base}documents/crm-lead/${fileName}`).catch(() => {});
  };

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="id-card-outline" size={16} color="#EA580C" />
          <Text style={styles.sectionTitle}>Pax Details</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{paxArr.length}</Text>
          </View>
        </View>
      </View>

      <View style={styles.sectionBody}>
        {paxArr.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              No traveller identity details added yet.
            </Text>
          </View>
        ) : (
          paxArr.map((rawObj: any, index: number) => {
            const obj = rawObj || { documents: [] };
            const isCollapsed = Boolean(collapsedMap[index]);
            const fullName = [obj.firstName, obj.lastName]
              .filter(Boolean)
              .join(' ')
              .trim();
            const docs = Array.isArray(obj.documents) ? obj.documents : [];
            const showAnniversary = ['Wife', 'Husband', 'Partner'].includes(
              obj.relationship
            );

            return (
              <View key={index} style={styles.subCard}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() =>
                    setCollapsedMap((prev) => ({
                      ...prev,
                      [index]: !prev[index],
                    }))
                  }
                  style={styles.subCardHeader}
                >
                  <View style={styles.headerLeft}>
                    <Feather
                      name={isCollapsed ? 'chevron-down' : 'chevron-up'}
                      size={15}
                      color="#EA580C"
                    />
                    <Text style={styles.subCardTitle}>
                      Pax {index + 1}
                      {fullName ? ` - ${fullName}` : ''}
                    </Text>
                  </View>
                  {docs.length > 0 && (
                    <View style={styles.countPill}>
                      <Text style={styles.countPillText}>
                        {docs.length} doc{docs.length > 1 ? 's' : ''}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>

                {!isCollapsed && (
                  <View style={styles.subCardBody}>
                    <View style={styles.metaGrid}>
                      <View style={styles.metaCell}>
                        <Text style={styles.metaLabel}>First Name</Text>
                        <Text style={styles.metaValue}>
                          {obj.firstName || '-'}
                        </Text>
                      </View>
                      <View style={styles.metaCell}>
                        <Text style={styles.metaLabel}>Last Name</Text>
                        <Text style={styles.metaValue}>
                          {obj.lastName || '-'}
                        </Text>
                      </View>
                      <View style={styles.metaCell}>
                        <Text style={styles.metaLabel}>DOB</Text>
                        <Text style={styles.metaValue}>{obj.dob || '-'}</Text>
                      </View>
                      <View style={styles.metaCell}>
                        <Text style={styles.metaLabel}>Gender</Text>
                        <Text style={styles.metaValue}>
                          {obj.gender === 'M'
                            ? 'Male'
                            : obj.gender === 'F'
                            ? 'Female'
                            : obj.gender || '-'}
                        </Text>
                      </View>
                      <View style={styles.metaCell}>
                        <Text style={styles.metaLabel}>Email</Text>
                        <Text style={styles.metaValue}>
                          {obj.email || '-'}
                        </Text>
                      </View>
                      <View style={styles.metaCell}>
                        <Text style={styles.metaLabel}>Mobile</Text>
                        <Text style={styles.metaValue}>
                          {obj.mobile || '-'}
                        </Text>
                      </View>
                      <View style={styles.metaCell}>
                        <Text style={styles.metaLabel}>Relationship</Text>
                        <Text style={styles.metaValue}>
                          {obj.relationship || 'Self / Traveller'}
                        </Text>
                      </View>
                      {showAnniversary && (
                        <View style={styles.metaCell}>
                          <Text style={styles.metaLabel}>Anniversary</Text>
                          <Text style={styles.metaValue}>
                            {obj.anniversary || '-'}
                          </Text>
                        </View>
                      )}
                    </View>

                    {docs.length > 0 && (
                      <View style={styles.docsWrap}>
                        {docs.map((doc: any, docIdx: number) => (
                          <TouchableOpacity
                            key={docIdx}
                            activeOpacity={0.75}
                            disabled={!doc.file}
                            onPress={() => doc.file && openDoc(doc.file)}
                            style={styles.docBadge}
                          >
                            <Text style={styles.docBadgeText}>
                              {doc.type}: {doc.code || '-'}
                            </Text>
                            {doc.file && (
                              <Feather
                                name="external-link"
                                size={12}
                                color="#2563EB"
                              />
                            )}
                          </TouchableOpacity>
                        ))}
                      </View>
                    )}
                  </View>
                )}
              </View>
            );
          })
        )}
      </View>
    </View>
  );
};

/* ============================================================================
 * 2. CONFIRM PAYMENT DETAILS (READ-ONLY)
 * ============================================================================ */
export const ConfirmPaymentSection: React.FC<{
  negotiationHistory: any[];
  potentialPrice: number;
}> = ({ negotiationHistory = [], potentialPrice = 0 }) => {
  const [paymentModes, setPaymentModes] = useState<any[]>([]);
  const [capturesMap, setCapturesMap] = useState<Record<number, any[]>>({});

  const approvedRev = negotiationHistory?.find(
    (h: any) => h.userAgreementStatus === 1 && h.crmAgreementStatus === 1
  );

  useEffect(() => {
    getB2BPaymentTypes()
      .then((res) => {
        if (Array.isArray(res?.data)) setPaymentModes(res.data);
        else if (Array.isArray(res)) setPaymentModes(res);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!Array.isArray(negotiationHistory) || negotiationHistory.length === 0)
      return;
    let cancelled = false;
    async function loadCaptures() {
      const next: Record<number, any[]> = {};
      for (const hist of negotiationHistory) {
        if (hist?.id && hist.crmAgreementStatus === 1) {
          try {
            const res = await getB2BPaymentCaptures(hist.id);
            if (res?.data) next[hist.id] = res.data;
          } catch {}
        }
      }
      if (!cancelled) setCapturesMap(next);
    }
    loadCaptures();
    return () => {
      cancelled = true;
    };
  }, [negotiationHistory]);

  if (!approvedRev) return null;

  const parsedJson = safeParse(approvedRev.parsedJson, []);
  const items = Array.isArray(parsedJson) ? parsedJson : [];
  const paymentModeValue = Number(approvedRev.paymentType);
  const selectedModeObj = paymentModes.find(
    (m: any) => Number(m.id) === paymentModeValue
  );
  const modeLabel =
    selectedModeObj?.paymentTypeName ||
    selectedModeObj?.name ||
    (paymentModeValue === 1
      ? 'One Time Payment'
      : paymentModeValue === 2
      ? 'Installment Payment'
      : `Mode #${paymentModeValue}`);

  const captures = capturesMap[approvedRev.id] || [];
  const totalCaptured = captures.reduce(
    (acc, c) => acc + Number(c.capturedAmount || c.amount || 0),
    0
  );

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="shield-checkmark-outline" size={16} color="#EA580C" />
          <Text style={styles.sectionTitle}>Confirm Payment Details</Text>
        </View>
      </View>

      <View style={styles.sectionBody}>
        <View style={styles.modeBanner}>
          <View>
            <Text style={styles.metaLabel}>APPROVED PAYMENT MODE</Text>
            <Text style={styles.modeLabel}>{modeLabel}</Text>
          </View>
          <View style={styles.approvedPill}>
            <Text style={styles.approvedPillText}>Approved</Text>
          </View>
        </View>

        {paymentModeValue === 1 && (
          <View style={styles.metaGrid}>
            <View style={styles.metaCell}>
              <Text style={styles.metaLabel}>Potential Price</Text>
              <Text style={styles.metaValue}>
                ₹ {formatDecimalCurrency(potentialPrice)}
              </Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={styles.metaLabel}>Tentative Date</Text>
              <Text style={styles.metaValue}>
                {items[0]?.tentativeDate || '-'}
              </Text>
            </View>
          </View>
        )}

        {paymentModeValue === 2 && (
          <View style={{ gap: 6 }}>
            <View style={styles.metaGrid}>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Installments</Text>
                <Text style={styles.metaValue}>{items.length}</Text>
              </View>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>Total Price</Text>
                <Text style={[styles.metaValue, { color: '#059669' }]}>
                  ₹ {formatDecimalCurrency(potentialPrice)}
                </Text>
              </View>
            </View>
            {items.map((inst: any, i: number) => (
              <View key={i} style={styles.instRow}>
                <View style={styles.instNum}>
                  <Text style={styles.instNumText}>{i + 1}</Text>
                </View>
                <Text style={styles.instAmt}>
                  ₹ {formatDecimalCurrency(inst.amount)}
                </Text>
                <Text style={styles.instDate}>{inst.date || '-'}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.termsApprovedBox}>
          <Ionicons name="checkmark-circle" size={18} color="#059669" />
          <View>
            <Text style={styles.termsTitle}>Payment Terms Approved</Text>
            <Text style={styles.termsSub}>
              Total Captured: ₹ {formatDecimalCurrency(totalCaptured)}
            </Text>
          </View>
        </View>

        <Text style={styles.timelineHeading}>
          Negotiation & Payment Captures Timeline
        </Text>
        {negotiationHistory.map((hist: any, idx: number) => {
          const histCaptures = capturesMap[hist.id] || [];
          const isApproved =
            hist.userAgreementStatus === 1 && hist.crmAgreementStatus === 1;
          return (
            <View
              key={hist.id || idx}
              style={[
                styles.histCard,
                isApproved && {
                  borderColor: '#A7F3D0',
                  backgroundColor: '#ECFDF5',
                },
              ]}
            >
              <Text style={styles.histTitle}>
                Revision #{negotiationHistory.length - idx} (₹{' '}
                {formatDecimalCurrency(hist.totalAmount || potentialPrice)})
              </Text>
              <View style={styles.approvalBadgesRow}>
                <View style={styles.statusChip}>
                  <Text style={styles.statusChipText}>
                    User:{' '}
                    {hist.userAgreementStatus === 1
                      ? 'Approved'
                      : hist.userAgreementStatus === 2
                      ? 'Rejected'
                      : 'Pending'}
                  </Text>
                </View>
                <View style={styles.statusChip}>
                  <Text style={styles.statusChipText}>
                    CRM:{' '}
                    {hist.crmAgreementStatus === 1
                      ? 'Approved'
                      : hist.crmAgreementStatus === 2
                      ? 'Rejected'
                      : 'Pending'}
                  </Text>
                </View>
              </View>

              {histCaptures.length > 0 ? (
                histCaptures.map((cap: any, cIdx: number) => (
                  <View key={cap.id || cIdx} style={styles.captureRow}>
                    <Text style={styles.captureText}>
                      ₹ {formatDecimalCurrency(cap.capturedAmount || cap.amount)}{' '}
                      ·{' '}
                      {cap.paymentDate ||
                        (cap.created_at
                          ? String(cap.created_at).slice(0, 10)
                          : '')}
                      {cap.cause ? ` (${cap.cause})` : ''}
                    </Text>
                    <Text style={styles.captureStatus}>
                      {cap.status === 1 || cap.isConfirmed === 1
                        ? 'Confirmed'
                        : 'Recorded'}
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={styles.emptySmall}>
                  No captures recorded for this revision.
                </Text>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
};

/* ============================================================================
 * 3. CONFIRMED REQUIREMENTS (CRM PARITY + CUSTOMER APPROVAL + VOUCHER MODAL)
 * ============================================================================ */
const ReqBadge: React.FC<{
  status: number;
  role: string;
  blockedByCustomer?: boolean;
}> = ({ status, role, blockedByCustomer }) => {
  if (status === 1) {
    return (
      <View
        style={[
          styles.reqBadge,
          { backgroundColor: '#DCFCE7', borderColor: '#BBF7D0', borderWidth: 1 },
        ]}
      >
        <Text style={[styles.reqBadgeText, { color: '#15803D' }]}>
          {role} Approved
        </Text>
      </View>
    );
  }
  if (status === 2) {
    return (
      <View
        style={[
          styles.reqBadge,
          { backgroundColor: '#FEE2E2', borderColor: '#FECACA', borderWidth: 1 },
        ]}
      >
        <Text style={[styles.reqBadgeText, { color: '#B91C1C' }]}>
          {role} Rejected
        </Text>
      </View>
    );
  }
  if (status === 0 && blockedByCustomer) {
    return (
      <View
        style={[
          styles.reqBadge,
          { backgroundColor: '#F1F5F9', borderColor: '#CBD5E1', borderWidth: 1 },
        ]}
      >
        <Text style={[styles.reqBadgeText, { color: '#475569' }]}>
          {role} Locked (Wait Customer)
        </Text>
      </View>
    );
  }
  return (
    <View
      style={[
        styles.reqBadge,
        { backgroundColor: '#FEF3C7', borderColor: '#FDE68A', borderWidth: 1 },
      ]}
    >
      <Text style={[styles.reqBadgeText, { color: '#B45309' }]}>
        {role} Pending
      </Text>
    </View>
  );
};

const isB2BReplacementItem = (item: any, childObj?: any): boolean =>
  Number(item?.parent_id || 0) > 0 ||
  (item?.customer_approve !== null && item?.customer_approve !== undefined) ||
  (childObj?.customer_approve !== null &&
    childObj?.customer_approve !== undefined);

const getB2BEffectiveCustomerApprove = (
  item: any,
  childObj?: any
): number | null => {
  if (!isB2BReplacementItem(item, childObj)) return null;
  const raw =
    childObj &&
    childObj.customer_approve !== undefined &&
    childObj.customer_approve !== null
      ? childObj.customer_approve
      : item?.customer_approve;
  return raw !== undefined && raw !== null ? Number(raw) : 0;
};

const isB2BCustomerApprovedForUse = (item: any, childObj?: any): boolean => {
  if (!isB2BReplacementItem(item, childObj)) return true;
  return getB2BEffectiveCustomerApprove(item, childObj) === 1;
};

const renderB2BCustomerStatusBadge = (
  customerStatus: number | null,
  hasUserConcern?: boolean
) => {
  if (customerStatus === null || customerStatus === undefined) return null;
  if (customerStatus === 1) {
    return (
      <View
        style={[
          styles.reqBadge,
          { backgroundColor: '#CCFBF1', borderColor: '#99F6E4', borderWidth: 1 },
        ]}
      >
        <Text style={[styles.reqBadgeText, { color: '#115E59' }]}>
          {hasUserConcern ? 'Approved with User Concern' : 'Customer Approved'}
        </Text>
      </View>
    );
  }
  if (customerStatus === 2) {
    return (
      <View
        style={[
          styles.reqBadge,
          { backgroundColor: '#FEE2E2', borderColor: '#FECACA', borderWidth: 1 },
        ]}
      >
        <Text style={[styles.reqBadgeText, { color: '#B91C1C' }]}>
          Customer Rejected
        </Text>
      </View>
    );
  }
  return (
    <View
      style={[
        styles.reqBadge,
        { backgroundColor: '#F3E8FF', borderColor: '#E9D5FF', borderWidth: 1 },
      ]}
    >
      <Text style={[styles.reqBadgeText, { color: '#6B21A8' }]}>
        Customer Pending
      </Text>
    </View>
  );
};

type CustomerDecisionAction = {
  type:
    | 'hotel-level'
    | 'room-level'
    | 'transport-level'
    | 'seat-level'
    | 'activity-level';
  rowId: number | string;
  childId?: string | number | null;
  action: 'approve' | 'reject';
};

export const ConfirmRequirementsSection: React.FC<{
  potentialId: string | number;
  inModal?: boolean;
}> = ({ potentialId, inModal = false }) => {
  const [itinerary, setItinerary] = useState<any[]>([]);
  const [potentialMeta, setPotentialMeta] = useState<any>(null);
  const [potentialDayPrices, setPotentialDayPrices] = useState<
    Record<number, any>
  >({});
  const [confirmDayMeta, setConfirmDayMeta] = useState<{
    inactiveDays: number[];
    extraDays: Array<{ day: number; date?: string }>;
    shiftCount: number;
  }>({ inactiveDays: [], extraDays: [], shiftCount: 0 });
  const [loading, setLoading] = useState(true);
  const [actionLoadingKey, setActionLoadingKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string>('');
  const [openDays, setOpenDays] = useState<Record<number, boolean>>({});
  const [voucherModal, setVoucherModal] = useState<{
    open: boolean;
    title: string;
    loading: boolean;
    data: any;
    error: string;
  }>({ open: false, title: '', loading: false, data: null, error: '' });

  const loadItinerary = async (isCancelledCheck?: () => boolean) => {
    if (!potentialId) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setActionError('');
      const res = await getB2BConfirmItinerary(potentialId);
      const rows = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
        ? res
        : [];

      const potItems = extractPotItemsFromRecord({ totalJSON: res?.totalJSON });
      const dayPriceMap = computeDayPricesFromItiItems(potItems);
      const meta = parseConfirmDayMeta(res?.totalJSON);

      const dayKeySet = new Set<number>();
      rows.forEach((r: any) => {
        const parsed = safeParse(r.totaljson, {});
        const d = Number(r.day || parsed?.day || 0);
        if (d > 0) dayKeySet.add(d);
      });
      Object.keys(dayPriceMap).forEach((dStr) => {
        const d = Number(dStr);
        if (d > 0) dayKeySet.add(d);
      });
      (meta.extraDays || []).forEach((ed) => {
        const d = Number(ed?.day || 0);
        if (d > 0) dayKeySet.add(d);
      });

      if (isCancelledCheck && isCancelledCheck()) return;
      setPotentialMeta(res?.potential || null);
      setPotentialDayPrices(dayPriceMap);
      setConfirmDayMeta(meta);
      setItinerary(rows);
      setOpenDays((prev) => {
        const next: Record<number, boolean> = { ...prev };
        dayKeySet.forEach((d) => {
          if (next[d] === undefined) next[d] = true;
        });
        return next;
      });
    } catch (err) {
      console.log('Failed to load B2B confirm itinerary:', err);
    } finally {
      if (!isCancelledCheck || !isCancelledCheck()) setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    loadItinerary(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [potentialId]);

  const handleCustomerReplacementDecision = async (
    actions: CustomerDecisionAction[],
    groupKey: string,
    action: 'approve' | 'reject'
  ) => {
    const validActions = actions.filter((a) => Number(a.rowId) > 0);
    if (validActions.length === 0) return;
    const busyKey = `${groupKey}-${action}`;
    try {
      setActionLoadingKey(busyKey);
      setActionError('');
      await customerApproveB2BConfirmItinerary(validActions);
      await loadItinerary();
    } catch (err: any) {
      console.log('Failed to update B2B customer approval:', err);
      setActionError(
        err?.response?.data?.message ||
          err?.response?.data?.msg ||
          'Failed to update approval status.'
      );
    } finally {
      setActionLoadingKey(null);
    }
  };

  const renderCustomerDecisionButtons = (
    groupKey: string,
    buildActions: (action: 'approve' | 'reject') => CustomerDecisionAction[]
  ) => {
    const isApproving = actionLoadingKey === `${groupKey}-approve`;
    const isRejecting = actionLoadingKey === `${groupKey}-reject`;
    const isBusy = isApproving || isRejecting;
    return (
      <View style={styles.decisionRow}>
        <TouchableOpacity
          activeOpacity={0.8}
          disabled={isBusy}
          onPress={() =>
            handleCustomerReplacementDecision(
              buildActions('approve'),
              groupKey,
              'approve'
            )
          }
          style={[styles.approveBtn, isBusy && { opacity: 0.5 }]}
        >
          <Feather name="check-circle" size={11} color="#FFFFFF" />
          <Text style={styles.decisionBtnText}>
            {isApproving ? 'Approving...' : 'Approve'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.8}
          disabled={isBusy}
          onPress={() =>
            handleCustomerReplacementDecision(
              buildActions('reject'),
              groupKey,
              'reject'
            )
          }
          style={[styles.rejectBtn, isBusy && { opacity: 0.5 }]}
        >
          <Feather name="x" size={11} color="#FFFFFF" />
          <Text style={styles.decisionBtnText}>
            {isRejecting ? 'Rejecting...' : 'Reject'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  const openVoucher = async (
    category: 'hotel' | 'activity' | 'transport',
    kind: 'booking' | 'confirm',
    itemId: number | string,
    title: string
  ) => {
    setVoucherModal({
      open: true,
      title,
      loading: true,
      data: null,
      error: '',
    });
    try {
      const res = await getB2BVoucherDetails(category, kind, itemId);
      setVoucherModal({
        open: true,
        title,
        loading: false,
        data: res?.data || res,
        error: '',
      });
    } catch (err: any) {
      setVoucherModal({
        open: true,
        title,
        loading: false,
        data: null,
        error:
          err?.response?.data?.message ||
          err?.response?.data?.msg ||
          'Voucher details unavailable.',
      });
    }
  };

  const groupedByDay: Record<number, any[]> = {};
  itinerary.forEach((row) => {
    const parsed = safeParse(row.totaljson, {});
    const dayNum = Number(row.day || parsed?.day || 1);
    if (!groupedByDay[dayNum]) groupedByDay[dayNum] = [];
    groupedByDay[dayNum].push({ ...row, parsed });
  });

  const dayKeySet = new Set<number>([
    ...Object.keys(groupedByDay).map(Number),
    ...Object.keys(potentialDayPrices).map(Number),
    ...(confirmDayMeta.extraDays || []).map((ed) => Number(ed?.day || 0)),
  ]);
  const sortedDays = Array.from(dayKeySet)
    .filter((d) => Number.isFinite(d) && d > 0)
    .sort((a, b) => a - b);

  const classifyItem = (
    item: any
  ): 'hotel' | 'transport' | 'activity' | 'other' => {
    const typeNum = Number(item?.itinerary_type);
    if (typeNum === 2) return 'hotel';
    if (typeNum === 1) return 'transport';
    if (typeNum === 3 || typeNum === 4) return 'activity';

    const strType = String(
      item?.parsed?.type || item?.booking_type || item?.type || ''
    ).toLowerCase();
    if (strType.includes('hotel')) return 'hotel';
    if (
      strType.includes('transport') ||
      strType.includes('car') ||
      strType.includes('vehicle')
    ) {
      return 'transport';
    }
    if (strType.includes('activity')) return 'activity';
    return 'other';
  };

  const inactiveDaySet = new Set<number>(
    (confirmDayMeta.inactiveDays || []).map(Number)
  );
  sortedDays.forEach((d) => {
    const dItems = groupedByDay[d] || [];
    if (dItems.length > 0 && dItems.every((r) => Number(r.status ?? 1) === 0)) {
      inactiveDaySet.add(d);
    }
  });
  const activeDayCount = sortedDays.filter((d) => !inactiveDaySet.has(d)).length;

  const renderApprovalBadges = (row: any, blockedByCustomer?: boolean) => {
    const custStatus = getB2BEffectiveCustomerApprove(row);
    const isBlocked =
      blockedByCustomer !== undefined
        ? blockedByCustomer
        : !isB2BCustomerApprovedForUse(row);
    return (
      <View style={styles.approvalBadgesRow}>
        {renderB2BCustomerStatusBadge(
          custStatus,
          !!(row?.parsed?.userConcern?.cause || row?.parsed?.userConcern?.image)
        )}
        <ReqBadge
          status={Number(row.admin_approve || 0)}
          role="Admin"
          blockedByCustomer={isBlocked}
        />
        <ReqBadge
          status={Number(row.vendor_approve || 0)}
          role="Vendor"
          blockedByCustomer={isBlocked}
        />
      </View>
    );
  };

  const renderPriceComparison = (
    titleLabel: string,
    potVal: number,
    calcVal: number,
    extraPot?: { label: string; value: number },
    extraCalc?: { label: string; value: number }
  ) => {
    const diff =
      calcVal + (extraCalc?.value || 0) - (potVal + (extraPot?.value || 0));
    const diffBg =
      diff === 0 ? '#ECFDF5' : diff < 0 ? '#FFF1F2' : '#FFFBEB';
    const diffColor =
      diff === 0 ? '#047857' : diff < 0 ? '#BE123C' : '#B45309';
    const diffLabel =
      diff === 0
        ? '₹0'
        : diff < 0
        ? `-₹${Math.abs(Math.round(diff))} (Down)`
        : `+₹${Math.round(diff)} (Up)`;

    return (
      <View style={styles.cmpGrid}>
        <View style={styles.cmpBox}>
          <Text style={styles.cmpHeading}>POTENTIAL</Text>
          <View style={styles.cmpRow}>
            <Text style={styles.cmpLabel}>{titleLabel}:</Text>
            <Text style={styles.cmpVal}>₹{Math.round(potVal)}</Text>
          </View>
          {extraPot ? (
            <View style={styles.cmpRow}>
              <Text style={styles.cmpLabel}>{extraPot.label}:</Text>
              <Text style={styles.cmpVal}>₹{Math.round(extraPot.value)}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.cmpBox}>
          <Text style={styles.cmpHeading}>CALCULATION</Text>
          <View style={styles.cmpRow}>
            <Text style={styles.cmpLabel}>{titleLabel}:</Text>
            <Text style={styles.cmpVal}>₹{Math.round(calcVal)}</Text>
          </View>
          {extraCalc ? (
            <View style={styles.cmpRow}>
              <Text style={styles.cmpLabel}>{extraCalc.label}:</Text>
              <Text style={styles.cmpVal}>₹{Math.round(extraCalc.value)}</Text>
            </View>
          ) : null}
          <View style={[styles.cmpRow, styles.cmpDiffRow]}>
            <Text style={styles.cmpDiffLabel}>Diff</Text>
            <View style={[styles.diffPill, { backgroundColor: diffBg }]}>
              <Text style={[styles.diffPillText, { color: diffColor }]}>
                {diffLabel}
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const renderInnerBody = () => {
    if (loading) {
      return (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color="#EA580C" />
          <Text style={styles.loadingText}>
            Loading confirmed requirements...
          </Text>
        </View>
      );
    }

    if (sortedDays.length === 0) {
      return (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>
            No confirmed requirement items recorded yet.
          </Text>
        </View>
      );
    }

    return (
      <View style={{ gap: 10 }}>
        {/* Top Toolbar mirroring CRM */}
        <View style={styles.reqToolbar}>
          <Text style={styles.activeDaysText}>Active Days: {activeDayCount}</Text>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => loadItinerary()}
            style={styles.reloadBtn}
          >
            <Feather name="refresh-cw" size={12} color="#334155" />
            <Text style={styles.reloadBtnText}>Reload</Text>
          </TouchableOpacity>
        </View>

        {actionError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{actionError}</Text>
            <TouchableOpacity onPress={() => setActionError('')}>
              <Feather name="x" size={15} color="#BE123C" />
            </TouchableOpacity>
          </View>
        ) : null}

        {sortedDays.map((dayNum) => {
          const items = groupedByDay[dayNum] || [];
          const hotels = items.filter((i) => classifyItem(i) === 'hotel');
          const transports = items.filter((i) => classifyItem(i) === 'transport');
          const activities = items.filter((i) => classifyItem(i) === 'activity');
          const isDayOpen = Boolean(openDays[dayNum]);
          const isDayInactive = inactiveDaySet.has(dayNum);
          const potInfo = potentialDayPrices[dayNum] || {
            base: hotels.reduce((s, h) => s + Number(h.parsed?.price || 0), 0),
            meal: hotels.reduce((s, h) => s + Number(h.parsed?.mealPrice || 0), 0),
            transport: transports.reduce(
              (s, t) => s + Number(t.parsed?.price || 0),
              0
            ),
            activity: activities.reduce(
              (s, a) => s + Number(a.parsed?.price || 0),
              0
            ),
          };
          const dayDate = resolveConfirmDayDate(
            dayNum,
            items,
            itinerary,
            potentialDayPrices,
            potentialMeta,
            confirmDayMeta.extraDays
          );
          const dayCity = getDayHeaderCities(items, potInfo);

          const hasHotelSection =
            hotels.length > 0 ||
            !!(
              potInfo?.hasHotel ||
              potInfo?.hotelCity ||
              (potInfo?.hotelCities?.length || 0) > 0 ||
              Number(potInfo?.base || 0) > 0 ||
              Number(potInfo?.meal || 0) > 0
            );
          const hasTransportSection =
            transports.length > 0 ||
            !!(
              potInfo?.hasTransport ||
              potInfo?.transportCity ||
              (potInfo?.transportCities?.length || 0) > 0 ||
              Number(potInfo?.transport || 0) > 0
            );
          const hasActivitySection =
            activities.length > 0 ||
            !!(
              potInfo?.hasActivity ||
              potInfo?.activityCity ||
              (potInfo?.activityCities?.length || 0) > 0 ||
              Number(potInfo?.activity || 0) > 0
            );

          const hotelSectionCities = getSectionDisplayCities(
            hotels,
            potInfo,
            'hotel'
          );
          const transportSectionCities = getSectionDisplayCities(
            transports,
            potInfo,
            'transport'
          );
          const activitySectionCities = getSectionDisplayCities(
            activities,
            potInfo,
            'activity'
          );

          const calcHotelBase = hotels.reduce((sum, h) => {
            const matrices = Array.isArray(h.parsed?.savedRoomsMatrix)
              ? h.parsed.savedRoomsMatrix
              : [h.parsed];
            return (
              sum +
              matrices.reduce((s: number, rm: any) => {
                const adminApp = Number(rm?.admin_approve ?? h.admin_approve ?? 0);
                const vendorApp = Number(
                  rm?.vendor_approve ?? h.vendor_approve ?? 0
                );
                if (
                  adminApp === 1 &&
                  vendorApp === 1 &&
                  isB2BCustomerApprovedForUse(h, rm)
                ) {
                  const roomCost =
                    rm?.roomBasePrice !== undefined
                      ? Number(rm.roomBasePrice || 0) * Number(rm.quantity || 1) +
                        Number(rm.totalChildRoomPrice || 0) +
                        Number(rm.totalInfantRoomPrice || 0) +
                        Number(rm.totalExtraBedPrice || 0)
                      : Number(rm?.price || h.parsed?.price || 0);
                  return s + roomCost;
                }
                return s;
              }, 0)
            );
          }, 0);

          const calcHotelMeal = hotels.reduce((sum, h) => {
            const matrices = Array.isArray(h.parsed?.savedRoomsMatrix)
              ? h.parsed.savedRoomsMatrix
              : [h.parsed];
            return (
              sum +
              matrices.reduce((s: number, rm: any) => {
                const adminApp = Number(rm?.admin_approve ?? h.admin_approve ?? 0);
                const vendorApp = Number(
                  rm?.vendor_approve ?? h.vendor_approve ?? 0
                );
                if (
                  adminApp === 1 &&
                  vendorApp === 1 &&
                  isB2BCustomerApprovedForUse(h, rm)
                ) {
                  return s + Number(rm?.totalMealPrice ?? h.parsed?.mealPrice ?? 0);
                }
                return s;
              }, 0)
            );
          }, 0);

          const calcTransport = transports.reduce((sum, t) => {
            const fleet = Array.isArray(t.parsed?.savedVehiclesFleet)
              ? t.parsed.savedVehiclesFleet
              : [];
            if (fleet[0]) {
              const v = fleet[0];
              if (v.isFullCar) {
                const adminApp = Number(t.admin_approve || 0);
                const vendorApp = Number(t.vendor_approve || 0);
                if (
                  adminApp === 1 &&
                  vendorApp === 1 &&
                  isB2BCustomerApprovedForUse(t)
                ) {
                  return (
                    sum + Number(t.parsed?.transportPrice ?? t.parsed?.price ?? 0)
                  );
                }
                return sum;
              }
              if (Array.isArray(v.selectedSeats) && v.selectedSeats.length > 0) {
                return (
                  sum +
                  v.selectedSeats.reduce((s: number, seat: any) => {
                    const adminApp = Number(
                      seat?.admin_approve ?? t.admin_approve ?? 0
                    );
                    const vendorApp = Number(
                      seat?.vendor_approve ?? t.vendor_approve ?? 0
                    );
                    if (
                      adminApp === 1 &&
                      vendorApp === 1 &&
                      isB2BCustomerApprovedForUse(t, seat)
                    ) {
                      return s + Number(seat?.activeSeatPrice || 0);
                    }
                    return s;
                  }, 0)
                );
              }
            }
            const adminApp = Number(t.admin_approve || 0);
            const vendorApp = Number(t.vendor_approve || 0);
            if (
              adminApp === 1 &&
              vendorApp === 1 &&
              isB2BCustomerApprovedForUse(t)
            ) {
              return (
                sum + Number(t.parsed?.transportPrice ?? t.parsed?.price ?? 0)
              );
            }
            return sum;
          }, 0);

          const calcActivity = activities.reduce((sum, a) => {
            const adminApp = Number(a.admin_approve || 0);
            const vendorApp = Number(a.vendor_approve || 0);
            if (
              adminApp === 1 &&
              vendorApp === 1 &&
              isB2BCustomerApprovedForUse(a)
            ) {
              return (
                sum + Number(a.parsed?.activityPrice ?? a.parsed?.price ?? 0)
              );
            }
            return sum;
          }, 0);

          const potCardInfo = potInfo;

          return (
            <View
              key={dayNum}
              style={[
                styles.subCard,
                isDayInactive && { borderColor: '#FECDD3', opacity: 0.78 },
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  setOpenDays((prev) => ({ ...prev, [dayNum]: !prev[dayNum] }))
                }
                style={styles.subCardHeader}
              >
                <View style={[styles.headerLeft, { flex: 1, flexWrap: 'wrap' }]}>
                  <Feather
                    name={isDayOpen ? 'chevron-up' : 'chevron-down'}
                    size={15}
                    color="#EA580C"
                  />
                  <Text style={styles.subCardTitle}>Day {dayNum}</Text>
                  {dayDate ? (
                    <Text style={styles.dayMetaText}>• {dayDate}</Text>
                  ) : null}
                  {dayCity ? (
                    <Text style={styles.dayMetaText}>• {dayCity}</Text>
                  ) : null}
                  {isDayInactive ? (
                    <View style={styles.inactivePill}>
                      <Text style={styles.inactivePillText}>Inactive</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={styles.dayCounts}>
                  H:{hotels.length} | T:{transports.length} | A:
                  {activities.length}
                </Text>
              </TouchableOpacity>

              {isDayOpen && (
                <View style={styles.subCardBody}>
                  {!hasHotelSection &&
                  !hasTransportSection &&
                  !hasActivitySection ? (
                    <Text style={styles.emptySmall}>
                      No requirement items recorded for this day.
                    </Text>
                  ) : null}

                  {/* HOTELS */}
                  {hasHotelSection && (
                    <View
                      style={[
                        styles.reqCategoryBox,
                        { backgroundColor: '#EFF6FF', borderColor: '#DBEAFE' },
                      ]}
                    >
                      <View
                        style={[
                          styles.catHeaderRow,
                          { borderBottomColor: '#BFDBFE' },
                        ]}
                      >
                        <View style={styles.headerLeft}>
                          <Ionicons name="bed-outline" size={15} color="#2563EB" />
                          <Text style={[styles.reqCatHeading, { color: '#1E40AF' }]}>
                            Hotel
                          </Text>
                          {hotelSectionCities ? (
                            <Text style={[styles.catCityText, { color: '#2563EB' }]}>
                              ({hotelSectionCities})
                            </Text>
                          ) : null}
                        </View>
                      </View>

                      {(hotels.length > 0 ||
                        Number(potCardInfo.base || 0) > 0 ||
                        Number(potCardInfo.meal || 0) > 0) &&
                        renderPriceComparison(
                          'Room',
                          Number(potCardInfo.base || 0),
                          calcHotelBase,
                          { label: 'Meal', value: Number(potCardInfo.meal || 0) },
                          { label: 'Meal', value: calcHotelMeal }
                        )}

                      {hotels.length === 0 ? (
                        <Text style={styles.emptySmall}>
                          No confirmed hotel items yet.
                        </Text>
                      ) : (
                        (() => {
                          const cityCards = buildSectionCityCards(
                            hotels,
                            potCardInfo,
                            'hotel'
                          );
                          const cardsToRender =
                            cityCards.length > 0
                              ? cityCards
                              : [{ cityName: '', cardKey: 'default', items: hotels }];

                          const renderHotelsForCard = (
                            cardItems: any[],
                            cardPrefix: string
                          ) => {
                            const hotelGroups = Array.from(
                              cardItems
                                .reduce((acc: Map<string, any[]>, h: any) => {
                                  const name =
                                    h.parsed?.savedRoomsMatrix?.[0]?.hotelName ||
                                    h.parsed?.name ||
                                    h.booking_name ||
                                    'Hotel';
                                  const parentId = Number(h.parent_id || 0);
                                  const key = `${name}_${parentId}`;
                                  if (!acc.has(key)) acc.set(key, []);
                                  acc.get(key)!.push(h);
                                  return acc;
                                }, new Map<string, any[]>())
                                .values()
                            );

                            const baseGroups = hotelGroups.filter(
                              (g) => Number(g[0]?.parent_id || 0) === 0
                            );
                            const replacementGroups = hotelGroups.filter(
                              (g) => Number(g[0]?.parent_id || 0) > 0
                            );
                            const renderedReplSet = new Set<any>();

                            const renderHotelGroup = (
                              hotelRooms: any[],
                              idxKey: string,
                              isReplacementGroup = false,
                              hideHotelHeader = false
                            ): React.ReactNode => {
                              const firstRoom = hotelRooms[0];
                              const hotelName =
                                firstRoom?.parsed?.savedRoomsMatrix?.[0]
                                  ?.hotelName ||
                                firstRoom?.parsed?.name ||
                                firstRoom?.booking_name ||
                                'Hotel';
                              const city =
                                firstRoom?.city_name ||
                                firstRoom?.parsed?.city ||
                                '';
                              const totalHotelPrice = hotelRooms.reduce(
                                (sum, h) => {
                                  const matrix = Array.isArray(
                                    h?.parsed?.savedRoomsMatrix
                                  )
                                    ? h.parsed.savedRoomsMatrix
                                    : [];
                                  const matrixPrice = matrix.reduce(
                                    (s: number, rm: any) =>
                                      s +
                                      Number(
                                        rm?.totalCalculatedPrice ??
                                          (rm?.roomBasePrice !== undefined
                                            ? Number(rm.roomBasePrice || 0) *
                                                Number(rm.quantity || 1) +
                                              Number(rm.totalChildRoomPrice || 0) +
                                              Number(
                                                rm.totalInfantRoomPrice || 0
                                              ) +
                                              Number(rm.totalExtraBedPrice || 0) +
                                              Number(rm.totalMealPrice || 0)
                                            : 0)
                                      ),
                                    0
                                  );
                                  return (
                                    sum +
                                    Number(
                                      matrixPrice ||
                                        h?.parsed?.savedRoomsMatrix?.[0]
                                          ?.totalCalculatedPrice ||
                                        h?.parsed?.price ||
                                        0
                                    )
                                  );
                                },
                                0
                              );

                              const hotelLevelReplacements =
                                replacementGroups.filter((g) => {
                                  if (
                                    Number(g[0]?.parent_id || 0) !==
                                    Number(firstRoom.id)
                                  ) {
                                    return false;
                                  }
                                  if (g[0]?.parsed?.replacementType) {
                                    return (
                                      g[0].parsed.replacementType === 'hotel'
                                    );
                                  }
                                  const replHotelName =
                                    g[0]?.parsed?.savedRoomsMatrix?.[0]
                                      ?.hotelName ||
                                    g[0]?.parsed?.name ||
                                    'Hotel';
                                  return replHotelName !== hotelName;
                                });

                              const isReplacementHotel =
                                isReplacementGroup ||
                                isB2BReplacementItem(firstRoom);
                              const hotelCustStatus =
                                getB2BEffectiveCustomerApprove(firstRoom);
                              const hotelBlockedByCustomer =
                                !isB2BCustomerApprovedForUse(firstRoom);
                              const canDecideReplacementHotel =
                                isReplacementHotel &&
                                !hideHotelHeader &&
                                (hotelCustStatus ?? 0) === 0;
                              const hotelRowIds = hotelRooms.map((r) => r.id);
                              const groupActionKey = `hotel-repl-group-${dayNum}-${idxKey}-${hotelRowIds.join(
                                '_'
                              )}`;

                              return (
                                <View key={idxKey} style={{ gap: 8 }}>
                                  <View
                                    style={
                                      hideHotelHeader
                                        ? { gap: 6, marginTop: 2 }
                                        : [
                                            styles.reqItemCard,
                                            isReplacementHotel
                                              ? { borderColor: '#C084FC' }
                                              : { borderColor: '#DBEAFE' },
                                          ]
                                    }
                                  >
                                    {!hideHotelHeader && (
                                      <View style={{ gap: 6 }}>
                                        <View style={styles.itemTopRow}>
                                          <View
                                            style={{
                                              flex: 1,
                                              flexDirection: 'row',
                                              flexWrap: 'wrap',
                                              alignItems: 'center',
                                              gap: 6,
                                            }}
                                          >
                                            <Text style={styles.itemTitle}>
                                              {hotelName}
                                            </Text>
                                            {isReplacementHotel && (
                                              <View style={styles.replPill}>
                                                <Text style={styles.replPillText}>
                                                  Replacement
                                                </Text>
                                              </View>
                                            )}
                                          </View>
                                          {totalHotelPrice > 0 && (
                                            <View style={styles.itemPriceTag}>
                                              <Text style={styles.itemPriceTagText}>
                                                ₹{Math.round(totalHotelPrice)}
                                              </Text>
                                            </View>
                                          )}
                                        </View>

                                        {renderApprovalBadges(
                                          firstRoom,
                                          hotelBlockedByCustomer
                                        )}

                                        {firstRoom?.parsed?.userConcern
                                          ?.cause ? (
                                          <View style={styles.concernBox}>
                                            <Text style={styles.concernText}>
                                              <Text style={{ fontWeight: '800' }}>
                                                User Concern:{' '}
                                              </Text>
                                              {firstRoom.parsed.userConcern.cause}
                                            </Text>
                                          </View>
                                        ) : null}

                                        {(canDecideReplacementHotel ||
                                          Number(firstRoom.vendor_approve) ===
                                            1) && (
                                          <View style={styles.approvalBadgesRow}>
                                            {canDecideReplacementHotel &&
                                              renderCustomerDecisionButtons(
                                                groupActionKey,
                                                (action) =>
                                                  hotelRowIds.map((rowId) => ({
                                                    type: 'hotel-level',
                                                    rowId,
                                                    childId: null,
                                                    action,
                                                  }))
                                              )}
                                            {Number(firstRoom.vendor_approve) ===
                                              1 && (
                                              <TouchableOpacity
                                                onPress={() =>
                                                  openVoucher(
                                                    'hotel',
                                                    'confirm',
                                                    firstRoom.id,
                                                    `Hotel Confirm Voucher - ${hotelName}`
                                                  )
                                                }
                                                style={styles.confirmVoucherBtn}
                                              >
                                                <Feather
                                                  name="check-square"
                                                  size={11}
                                                  color="#047857"
                                                />
                                                <Text
                                                  style={
                                                    styles.confirmVoucherBtnText
                                                  }
                                                >
                                                  Confirm Voucher
                                                </Text>
                                              </TouchableOpacity>
                                            )}
                                          </View>
                                        )}

                                        {city ? (
                                          <Text style={styles.cityLabelUpper}>
                                            {city}
                                          </Text>
                                        ) : null}
                                      </View>
                                    )}

                                    {/* Room rows inside hotel */}
                                    <View style={{ gap: 6 }}>
                                      {hotelRooms.map((h: any, rIdx: number) => {
                                        const roomsMatrix =
                                          Array.isArray(
                                            h.parsed?.savedRoomsMatrix
                                          ) &&
                                          h.parsed.savedRoomsMatrix.length > 0
                                            ? h.parsed.savedRoomsMatrix
                                            : [h.parsed || {}];

                                        const roomLevelReplacements =
                                          replacementGroups.filter((g) => {
                                            if (
                                              Number(g[0]?.parent_id || 0) !==
                                              Number(h.id)
                                            ) {
                                              return false;
                                            }
                                            if (g[0]?.parsed?.replacementType) {
                                              return (
                                                g[0].parsed.replacementType ===
                                                'room'
                                              );
                                            }
                                            const replHotelName =
                                              g[0]?.parsed
                                                ?.savedRoomsMatrix?.[0]
                                                ?.hotelName ||
                                              g[0]?.parsed?.name ||
                                              'Hotel';
                                            return replHotelName === hotelName;
                                          });

                                        return (
                                          <View
                                            key={h.id || rIdx}
                                            style={{ gap: 6 }}
                                          >
                                            {roomsMatrix.map(
                                              (rm: any, mIdx: number) => {
                                                const roomName =
                                                  rm?.hRoomName ||
                                                  rm?.roomType ||
                                                  h.parsed?.name ||
                                                  hotelName;
                                                const qtyStr = rm?.quantity
                                                  ? ` (x${rm.quantity})`
                                                  : '';
                                                const roomPrice = Number(
                                                  rm?.totalCalculatedPrice ??
                                                    (rm?.roomBasePrice !==
                                                    undefined
                                                      ? Number(
                                                          rm.roomBasePrice || 0
                                                        ) *
                                                          Number(
                                                            rm.quantity || 1
                                                          ) +
                                                        Number(
                                                          rm.totalChildRoomPrice ||
                                                            0
                                                        ) +
                                                        Number(
                                                          rm.totalInfantRoomPrice ||
                                                            0
                                                        ) +
                                                        Number(
                                                          rm.totalExtraBedPrice ||
                                                            0
                                                        ) +
                                                        Number(
                                                          rm.totalMealPrice || 0
                                                        )
                                                      : h.parsed?.price || 0)
                                                );
                                                const isRoomReplacement =
                                                  isReplacementHotel ||
                                                  isB2BReplacementItem(h, rm);
                                                const roomCustStatus =
                                                  getB2BEffectiveCustomerApprove(
                                                    h,
                                                    rm
                                                  );
                                                const roomBlockedByCustomer =
                                                  !isB2BCustomerApprovedForUse(
                                                    h,
                                                    rm
                                                  );
                                                const paxStr =
                                                  rm?.adultsCount !== undefined
                                                    ? `${rm.adultsCount || 0}A, ${
                                                        rm.kidsCount || 0
                                                      }K, ${
                                                        rm.infantsCount || 0
                                                      }I`
                                                    : '';
                                                const planStr =
                                                  rm?.adultMealFormula || '';
                                                const roomChildId =
                                                  rm?.id ||
                                                  rm?.hRoomName ||
                                                  rm?.roomType ||
                                                  `room-${mIdx}`;
                                                const canDecideReplacementRoom =
                                                  isRoomReplacement &&
                                                  (roomCustStatus ?? 0) === 0;
                                                const roomActionKey = `room-repl-${dayNum}-${h.id}-${String(
                                                  roomChildId
                                                )}`;

                                                return (
                                                  <View
                                                    key={rm?.id || mIdx}
                                                    style={[
                                                      styles.roomSubCard,
                                                      isRoomReplacement && {
                                                        borderColor: '#D8B4FE',
                                                      },
                                                    ]}
                                                  >
                                                    <View style={styles.itemTopRow}>
                                                      <View
                                                        style={{
                                                          flex: 1,
                                                          flexDirection: 'row',
                                                          flexWrap: 'wrap',
                                                          alignItems: 'center',
                                                          gap: 5,
                                                        }}
                                                      >
                                                        <Text
                                                          style={
                                                            styles.roomTitleText
                                                          }
                                                        >
                                                          {roomName}
                                                          {qtyStr}
                                                        </Text>
                                                        {isRoomReplacement && (
                                                          <View
                                                            style={
                                                              styles.replPill
                                                            }
                                                          >
                                                            <Text
                                                              style={
                                                                styles.replPillText
                                                              }
                                                            >
                                                              Replacement
                                                            </Text>
                                                          </View>
                                                        )}
                                                      </View>
                                                      {roomPrice > 0 && (
                                                        <View
                                                          style={
                                                            styles.bluePricePill
                                                          }
                                                        >
                                                          <Text
                                                            style={
                                                              styles.bluePricePillText
                                                            }
                                                          >
                                                            ₹
                                                            {Math.round(
                                                              roomPrice
                                                            )}
                                                          </Text>
                                                        </View>
                                                      )}
                                                    </View>

                                                    <View
                                                      style={
                                                        styles.approvalBadgesRow
                                                      }
                                                    >
                                                      {isRoomReplacement &&
                                                        renderB2BCustomerStatusBadge(
                                                          roomCustStatus ?? 0,
                                                          !!(
                                                            rm?.userConcern
                                                              ?.cause ||
                                                            rm?.userConcern
                                                              ?.image
                                                          )
                                                        )}
                                                      <ReqBadge
                                                        status={Number(
                                                          rm?.admin_approve ??
                                                            h.admin_approve ??
                                                            0
                                                        )}
                                                        role="Admin"
                                                        blockedByCustomer={
                                                          roomBlockedByCustomer
                                                        }
                                                      />
                                                      <ReqBadge
                                                        status={Number(
                                                          rm?.vendor_approve ??
                                                            h.vendor_approve ??
                                                            0
                                                        )}
                                                        role="Vendor"
                                                        blockedByCustomer={
                                                          roomBlockedByCustomer
                                                        }
                                                      />
                                                    </View>

                                                    {canDecideReplacementRoom &&
                                                      renderCustomerDecisionButtons(
                                                        roomActionKey,
                                                        (action) => [
                                                          {
                                                            type: 'room-level',
                                                            rowId: h.id,
                                                            childId:
                                                              roomChildId,
                                                            action,
                                                          },
                                                        ]
                                                      )}

                                                    {(paxStr || planStr) ? (
                                                      <View
                                                        style={
                                                          styles.approvalBadgesRow
                                                        }
                                                      >
                                                        {paxStr ? (
                                                          <View
                                                            style={
                                                              styles.metaChip
                                                            }
                                                          >
                                                            <Text
                                                              style={
                                                                styles.metaChipText
                                                              }
                                                            >
                                                              Pax:{' '}
                                                              <Text
                                                                style={{
                                                                  fontWeight:
                                                                    '700',
                                                                }}
                                                              >
                                                                {paxStr}
                                                              </Text>
                                                            </Text>
                                                          </View>
                                                        ) : null}
                                                        {planStr ? (
                                                          <View
                                                            style={
                                                              styles.metaChip
                                                            }
                                                          >
                                                            <Text
                                                              style={
                                                                styles.metaChipText
                                                              }
                                                            >
                                                              Plan:{' '}
                                                              <Text
                                                                style={{
                                                                  fontWeight:
                                                                    '700',
                                                                }}
                                                              >
                                                                {planStr}
                                                              </Text>
                                                            </Text>
                                                          </View>
                                                        ) : null}
                                                      </View>
                                                    ) : null}
                                                  </View>
                                                );
                                              }
                                            )}

                                            {roomLevelReplacements.length >
                                              0 && (
                                              <View style={styles.replTreeWrap}>
                                                <Feather
                                                  name="arrow-down"
                                                  size={14}
                                                  color="#A855F7"
                                                  style={{
                                                    alignSelf: 'center',
                                                  }}
                                                />
                                                <View style={styles.replIndent}>
                                                  {roomLevelReplacements.map(
                                                    (replGroup, replIdx) => {
                                                      renderedReplSet.add(
                                                        replGroup
                                                      );
                                                      const replHotelName =
                                                        replGroup[0]?.parsed
                                                          ?.savedRoomsMatrix?.[0]
                                                          ?.hotelName ||
                                                        replGroup[0]?.parsed
                                                          ?.name ||
                                                        'Hotel';
                                                      const isSameHotel =
                                                        replHotelName ===
                                                        hotelName;
                                                      return renderHotelGroup(
                                                        replGroup,
                                                        `${idxKey}-room-repl-${rIdx}-${replIdx}`,
                                                        true,
                                                        isSameHotel
                                                      );
                                                    }
                                                  )}
                                                </View>
                                              </View>
                                            )}
                                          </View>
                                        );
                                      })}
                                    </View>
                                  </View>

                                  {hotelLevelReplacements.length > 0 && (
                                    <View style={styles.replTreeWrap}>
                                      <Feather
                                        name="arrow-down"
                                        size={14}
                                        color="#A855F7"
                                        style={{ alignSelf: 'center' }}
                                      />
                                      <View style={styles.replIndent}>
                                        {hotelLevelReplacements.map(
                                          (replGroup, replIdx) => {
                                            renderedReplSet.add(replGroup);
                                            return renderHotelGroup(
                                              replGroup,
                                              `${idxKey}-hotel-repl-${replIdx}`,
                                              true,
                                              false
                                            );
                                          }
                                        )}
                                      </View>
                                    </View>
                                  )}
                                </View>
                              );
                            };

                            const baseNodes = baseGroups.map((group, gIdx) =>
                              renderHotelGroup(
                                group,
                                `${cardPrefix}-base-${gIdx}`,
                                false,
                                false
                              )
                            );
                            const unrenderedReplNodes = replacementGroups
                              .filter((g) => !renderedReplSet.has(g))
                              .map((group, rIdx) =>
                                renderHotelGroup(
                                  group,
                                  `${cardPrefix}-orphan-${rIdx}`,
                                  true,
                                  false
                                )
                              );

                            return (
                              <View style={{ gap: 8 }}>
                                {baseNodes}
                                {unrenderedReplNodes}
                              </View>
                            );
                          };

                          return (
                            <View style={{ gap: 10 }}>
                              {cardsToRender.map((card: any, cIdx: number) => (
                                <View
                                  key={card.cardKey || cIdx}
                                  style={{ gap: 6 }}
                                >
                                  {cardsToRender.length > 1 && card.cityName ? (
                                    <Text
                                      style={[
                                        styles.catCitySubHeading,
                                        { color: '#1D4ED8' },
                                      ]}
                                    >
                                      {card.cityName}
                                    </Text>
                                  ) : null}
                                  {card.items.length === 0 ? (
                                    <Text style={styles.emptySmall}>
                                      No confirmed hotel items yet.
                                    </Text>
                                  ) : (
                                    renderHotelsForCard(card.items, `c${cIdx}`)
                                  )}
                                </View>
                              ))}
                            </View>
                          );
                        })()
                      )}
                    </View>
                  )}

                  {/* TRANSPORTS */}
                  {hasTransportSection && (
                    <View
                      style={[
                        styles.reqCategoryBox,
                        { backgroundColor: '#FFF7ED', borderColor: '#FFEDD5' },
                      ]}
                    >
                      <View
                        style={[
                          styles.catHeaderRow,
                          { borderBottomColor: '#FED7AA' },
                        ]}
                      >
                        <View style={styles.headerLeft}>
                          <Ionicons name="car-outline" size={15} color="#EA580C" />
                          <Text style={[styles.reqCatHeading, { color: '#9A3412' }]}>
                            Transport
                          </Text>
                          {transportSectionCities ? (
                            <Text style={[styles.catCityText, { color: '#EA580C' }]}>
                              ({transportSectionCities})
                            </Text>
                          ) : null}
                        </View>
                      </View>

                      {(transports.length > 0 ||
                        Number(potCardInfo.transport || 0) > 0) &&
                        renderPriceComparison(
                          'Transport',
                          Number(potCardInfo.transport || 0),
                          calcTransport
                        )}

                      {transports.length === 0 ? (
                        <Text style={styles.emptySmall}>
                          No confirmed transport items yet.
                        </Text>
                      ) : (
                        (() => {
                          const cityCards = buildSectionCityCards(
                            transports,
                            potCardInfo,
                            'transport'
                          );
                          const cardsToRender =
                            cityCards.length > 0
                              ? cityCards
                              : [
                                  {
                                    cityName: '',
                                    cardKey: 'default',
                                    items: transports,
                                  },
                                ];

                          const renderTransportsForCard = (
                            cardItems: any[],
                            cardPrefix: string
                          ) => {
                            const baseTransports = cardItems.filter(
                              (t) => Number(t.parent_id || 0) === 0
                            );
                            const renderedTransportSet = new Set<any>();

                            const renderTransport = (
                              t: any,
                              renderIdx: string,
                              isReplacement = false
                            ): React.ReactNode => {
                              renderedTransportSet.add(t);
                              const fleet = Array.isArray(
                                t.parsed?.savedVehiclesFleet
                              )
                                ? t.parsed.savedVehiclesFleet
                                : [];
                              const name =
                                fleet[0]?.name ||
                                t.parsed?.name ||
                                t.booking_name ||
                                'Transport';
                              const tPrice = Number(
                                t.parsed?.transportPrice ?? t.parsed?.price ?? 0
                              );
                              const replTransports = cardItems.filter(
                                (repl) =>
                                  Number(repl.parent_id || 0) === Number(t.id)
                              );
                              const vehicleLevelReplacements =
                                replTransports.filter(
                                  (repl) => !repl.parsed?.replacedSeatId
                                );
                              const seatLevelReplacements =
                                replTransports.filter(
                                  (repl) => !!repl.parsed?.replacedSeatId
                                );

                              const isReplacementTransport =
                                isReplacement || isB2BReplacementItem(t);
                              const custStatus =
                                getB2BEffectiveCustomerApprove(t);
                              const blockedByCustomer =
                                !isB2BCustomerApprovedForUse(t);
                              const canDecideReplacementTransport =
                                isReplacementTransport && (custStatus ?? 0) === 0;
                              const transportActionKey = `transport-repl-${dayNum}-${renderIdx}-${t.id}`;

                              return (
                                <View key={renderIdx} style={{ gap: 6 }}>
                                  <View
                                    style={[
                                      styles.reqItemCard,
                                      isReplacementTransport
                                        ? { borderColor: '#C084FC' }
                                        : { borderColor: '#FFEDD5' },
                                    ]}
                                  >
                                    <View style={styles.itemTopRow}>
                                      <View
                                        style={{
                                          flex: 1,
                                          flexDirection: 'row',
                                          flexWrap: 'wrap',
                                          alignItems: 'center',
                                          gap: 5,
                                        }}
                                      >
                                        <Text style={styles.itemTitle}>
                                          {name}
                                        </Text>
                                        {isReplacementTransport && (
                                          <View style={styles.replPill}>
                                            <Text style={styles.replPillText}>
                                              Replacement
                                            </Text>
                                          </View>
                                        )}
                                        {fleet[0]?.isFullCar && (
                                          <View
                                            style={[
                                              styles.reqBadge,
                                              { backgroundColor: '#FFEDD5' },
                                            ]}
                                          >
                                            <Text
                                              style={[
                                                styles.reqBadgeText,
                                                { color: '#9A3412' },
                                              ]}
                                            >
                                              Full Car
                                            </Text>
                                          </View>
                                        )}
                                      </View>
                                      {tPrice > 0 && (
                                        <View
                                          style={[
                                            styles.itemPriceTag,
                                            { backgroundColor: '#FFF7ED' },
                                          ]}
                                        >
                                          <Text
                                            style={[
                                              styles.itemPriceTagText,
                                              { color: '#C2410C' },
                                            ]}
                                          >
                                            ₹{Math.round(tPrice)}
                                          </Text>
                                        </View>
                                      )}
                                    </View>

                                    {renderApprovalBadges(t, blockedByCustomer)}

                                    {t?.parsed?.userConcern?.cause ? (
                                      <View style={styles.concernBox}>
                                        <Text style={styles.concernText}>
                                          <Text style={{ fontWeight: '800' }}>
                                            User Concern:{' '}
                                          </Text>
                                          {t.parsed.userConcern.cause}
                                        </Text>
                                      </View>
                                    ) : null}

                                    {(fleet[0]?.departure ||
                                      fleet[0]?.targetStartDest ||
                                      fleet[0]?.destination ||
                                      fleet[0]?.targetEndDest) && (
                                      <Text style={styles.routeText}>
                                        <Text style={{ fontWeight: '700' }}>
                                          Route:{' '}
                                        </Text>
                                        {fleet[0]?.departure ||
                                          fleet[0]?.targetStartDest ||
                                          t.city_name ||
                                          t.parsed?.city ||
                                          ''}{' '}
                                        →{' '}
                                        {fleet[0]?.destination ||
                                          fleet[0]?.targetEndDest ||
                                          ''}
                                      </Text>
                                    )}

                                    {(canDecideReplacementTransport ||
                                      Number(t.vendor_approve) === 1) && (
                                      <View style={styles.approvalBadgesRow}>
                                        {canDecideReplacementTransport &&
                                          renderCustomerDecisionButtons(
                                            transportActionKey,
                                            (action) => [
                                              {
                                                type: 'transport-level',
                                                rowId: t.id,
                                                childId: null,
                                                action,
                                              },
                                            ]
                                          )}
                                        {Number(t.vendor_approve) === 1 && (
                                          <TouchableOpacity
                                            onPress={() =>
                                              openVoucher(
                                                'transport',
                                                'confirm',
                                                t.id,
                                                `Transport Confirm Voucher - ${name}`
                                              )
                                            }
                                            style={styles.confirmVoucherBtn}
                                          >
                                            <Feather
                                              name="check-square"
                                              size={11}
                                              color="#047857"
                                            />
                                            <Text
                                              style={
                                                styles.confirmVoucherBtnText
                                              }
                                            >
                                              Confirm Voucher
                                            </Text>
                                          </TouchableOpacity>
                                        )}
                                      </View>
                                    )}

                                    {/* Individual Seats when not Full Car */}
                                    {fleet[0] &&
                                      !fleet[0].isFullCar &&
                                      Array.isArray(fleet[0].selectedSeats) &&
                                      fleet[0].selectedSeats.length > 0 && (
                                        <View style={{ gap: 6, paddingTop: 2 }}>
                                          {fleet[0].selectedSeats.map(
                                            (seat: any, sIdx: number) => {
                                              const currentSeatId =
                                                seat?.id ||
                                                seat?.tSeatName ||
                                                seat?.seatName ||
                                                `seat-${sIdx}`;
                                              const seatName =
                                                seat?.tSeatName ||
                                                seat?.seatName ||
                                                `Seat ${sIdx + 1}`;
                                              const isSeatReplacement =
                                                isReplacementTransport ||
                                                isB2BReplacementItem(t, seat);
                                              const seatCustStatus =
                                                getB2BEffectiveCustomerApprove(
                                                  t,
                                                  seat
                                                );
                                              const seatBlockedByCustomer =
                                                !isB2BCustomerApprovedForUse(
                                                  t,
                                                  seat
                                                );
                                              const canDecideReplacementSeat =
                                                isSeatReplacement &&
                                                (seatCustStatus ?? 0) === 0;
                                              const seatActionKey = `seat-repl-${dayNum}-${t.id}-${String(
                                                currentSeatId
                                              )}`;
                                              const thisSeatReplacements =
                                                seatLevelReplacements.filter(
                                                  (repl) =>
                                                    String(
                                                      repl.parsed
                                                        ?.replacedSeatId
                                                    ) === String(currentSeatId)
                                                );

                                              return (
                                                <View
                                                  key={sIdx}
                                                  style={{ gap: 6 }}
                                                >
                                                  <View
                                                    style={[
                                                      styles.seatSubCard,
                                                      isSeatReplacement && {
                                                        borderColor: '#D8B4FE',
                                                      },
                                                    ]}
                                                  >
                                                    <View
                                                      style={styles.itemTopRow}
                                                    >
                                                      <View
                                                        style={{
                                                          flex: 1,
                                                          flexDirection: 'row',
                                                          flexWrap: 'wrap',
                                                          alignItems: 'center',
                                                          gap: 5,
                                                        }}
                                                      >
                                                        <Text
                                                          style={
                                                            styles.seatTitleText
                                                          }
                                                        >
                                                          {seatName}
                                                        </Text>
                                                        <Text
                                                          style={
                                                            styles.seatMetaText
                                                          }
                                                        >
                                                          (
                                                          {seat?.tSeatView ||
                                                            'Standard'}{' '}
                                                          •{' '}
                                                          {seat?.tSeatFloor ||
                                                            'Lower Deck'}
                                                          )
                                                        </Text>
                                                        {isSeatReplacement && (
                                                          <View
                                                            style={
                                                              styles.replPill
                                                            }
                                                          >
                                                            <Text
                                                              style={
                                                                styles.replPillText
                                                              }
                                                            >
                                                              Replacement
                                                            </Text>
                                                          </View>
                                                        )}
                                                      </View>
                                                      {Number(
                                                        seat?.activeSeatPrice ||
                                                          0
                                                      ) > 0 && (
                                                        <View
                                                          style={[
                                                            styles.bluePricePill,
                                                            {
                                                              backgroundColor:
                                                                '#F97316',
                                                            },
                                                          ]}
                                                        >
                                                          <Text
                                                            style={
                                                              styles.bluePricePillText
                                                            }
                                                          >
                                                            ₹
                                                            {Math.round(
                                                              Number(
                                                                seat.activeSeatPrice
                                                              )
                                                            )}
                                                          </Text>
                                                        </View>
                                                      )}
                                                    </View>

                                                    <View
                                                      style={
                                                        styles.approvalBadgesRow
                                                      }
                                                    >
                                                      {isSeatReplacement &&
                                                        renderB2BCustomerStatusBadge(
                                                          seatCustStatus ?? 0,
                                                          !!(
                                                            seat?.userConcern
                                                              ?.cause ||
                                                            seat?.userConcern
                                                              ?.image
                                                          )
                                                        )}
                                                      <ReqBadge
                                                        status={Number(
                                                          seat?.admin_approve ??
                                                            t.admin_approve ??
                                                            0
                                                        )}
                                                        role="Admin"
                                                        blockedByCustomer={
                                                          seatBlockedByCustomer
                                                        }
                                                      />
                                                      <ReqBadge
                                                        status={Number(
                                                          seat?.vendor_approve ??
                                                            t.vendor_approve ??
                                                            0
                                                        )}
                                                        role="Vendor"
                                                        blockedByCustomer={
                                                          seatBlockedByCustomer
                                                        }
                                                      />
                                                    </View>

                                                    {canDecideReplacementSeat &&
                                                      renderCustomerDecisionButtons(
                                                        seatActionKey,
                                                        (action) => [
                                                          {
                                                            type: 'seat-level',
                                                            rowId: t.id,
                                                            childId:
                                                              currentSeatId,
                                                            action,
                                                          },
                                                        ]
                                                      )}
                                                  </View>

                                                  {thisSeatReplacements.length >
                                                    0 && (
                                                    <View
                                                      style={styles.replTreeWrap}
                                                    >
                                                      <Feather
                                                        name="arrow-down"
                                                        size={14}
                                                        color="#A855F7"
                                                        style={{
                                                          alignSelf: 'center',
                                                        }}
                                                      />
                                                      <View
                                                        style={styles.replIndent}
                                                      >
                                                        {thisSeatReplacements.map(
                                                          (repl, replIdx) =>
                                                            renderTransport(
                                                              repl,
                                                              `${renderIdx}-seat-repl-${sIdx}-${replIdx}`,
                                                              true
                                                            )
                                                        )}
                                                      </View>
                                                    </View>
                                                  )}
                                                </View>
                                              );
                                            }
                                          )}
                                        </View>
                                      )}
                                  </View>

                                  {vehicleLevelReplacements.length > 0 && (
                                    <View style={styles.replTreeWrap}>
                                      <Feather
                                        name="arrow-down"
                                        size={14}
                                        color="#A855F7"
                                        style={{ alignSelf: 'center' }}
                                      />
                                      <View style={styles.replIndent}>
                                        {vehicleLevelReplacements.map(
                                          (repl, replIdx) =>
                                            renderTransport(
                                              repl,
                                              `${renderIdx}-repl-${replIdx}`,
                                              true
                                            )
                                        )}
                                      </View>
                                    </View>
                                  )}
                                </View>
                              );
                            };

                            const baseNodes = baseTransports.map((t, idx) =>
                              renderTransport(t, `${cardPrefix}-t-${idx}`, false)
                            );
                            const orphanNodes = cardItems
                              .filter((t) => !renderedTransportSet.has(t))
                              .map((t, idx) =>
                                renderTransport(
                                  t,
                                  `${cardPrefix}-t-orphan-${idx}`,
                                  Number(t.parent_id || 0) > 0
                                )
                              );

                            return (
                              <View style={{ gap: 8 }}>
                                {baseNodes}
                                {orphanNodes}
                              </View>
                            );
                          };

                          return (
                            <View style={{ gap: 10 }}>
                              {cardsToRender.map((card: any, cIdx: number) => (
                                <View
                                  key={card.cardKey || cIdx}
                                  style={{ gap: 6 }}
                                >
                                  {cardsToRender.length > 1 && card.cityName ? (
                                    <Text
                                      style={[
                                        styles.catCitySubHeading,
                                        { color: '#C2410C' },
                                      ]}
                                    >
                                      {card.cityName}
                                    </Text>
                                  ) : null}
                                  {card.items.length === 0 ? (
                                    <Text style={styles.emptySmall}>
                                      No confirmed transport items yet.
                                    </Text>
                                  ) : (
                                    renderTransportsForCard(
                                      card.items,
                                      `tc${cIdx}`
                                    )
                                  )}
                                </View>
                              ))}
                            </View>
                          );
                        })()
                      )}
                    </View>
                  )}

                  {/* ACTIVITIES */}
                  {hasActivitySection && (
                    <View
                      style={[
                        styles.reqCategoryBox,
                        { backgroundColor: '#FAF5FF', borderColor: '#F3E8FF' },
                      ]}
                    >
                      <View
                        style={[
                          styles.catHeaderRow,
                          { borderBottomColor: '#E9D5FF' },
                        ]}
                      >
                        <View style={styles.headerLeft}>
                          <Feather name="star" size={15} color="#9333EA" />
                          <Text style={[styles.reqCatHeading, { color: '#6B21A8' }]}>
                            Activity
                          </Text>
                          {activitySectionCities ? (
                            <Text style={[styles.catCityText, { color: '#9333EA' }]}>
                              ({activitySectionCities})
                            </Text>
                          ) : null}
                        </View>
                      </View>

                      {(activities.length > 0 ||
                        Number(potCardInfo.activity || 0) > 0) &&
                        renderPriceComparison(
                          'Activity',
                          Number(potCardInfo.activity || 0),
                          calcActivity
                        )}

                      {activities.length === 0 ? (
                        <Text style={styles.emptySmall}>
                          No confirmed activity items yet.
                        </Text>
                      ) : (
                        (() => {
                          const cityCards = buildSectionCityCards(
                            activities,
                            potCardInfo,
                            'activity'
                          );
                          const cardsToRender =
                            cityCards.length > 0
                              ? cityCards
                              : [
                                  {
                                    cityName: '',
                                    cardKey: 'default',
                                    items: activities,
                                  },
                                ];

                          const renderActivitiesForCard = (
                            cardItems: any[],
                            cardPrefix: string
                          ) => {
                            const baseActivities = cardItems.filter(
                              (a) => Number(a.parent_id || 0) === 0
                            );
                            const renderedActivitySet = new Set<any>();

                            const renderActivityCard = (
                              a: any,
                              idxKey: string,
                              isReplacement = false
                            ): React.ReactNode => {
                              renderedActivitySet.add(a);
                              const name =
                                a.parsed?.savedActivity?.[0]?.activityName ||
                                a.parsed?.savedActivities?.[0]?.activityName ||
                                a.parsed?.name ||
                                a.booking_name ||
                                'Activity';
                              const aPrice = Number(
                                a.parsed?.activityPrice ?? a.parsed?.price ?? 0
                              );
                              const replActivities = cardItems.filter(
                                (repl) =>
                                  Number(repl.parent_id || 0) === Number(a.id)
                              );
                              const isReplacementAct =
                                isReplacement || isB2BReplacementItem(a);
                              const actCustStatus =
                                getB2BEffectiveCustomerApprove(a);
                              const actBlockedByCustomer =
                                !isB2BCustomerApprovedForUse(a);
                              const canDecideReplacementAct =
                                isReplacementAct && (actCustStatus ?? 0) === 0;
                              const actActionKey = `activity-repl-${dayNum}-${idxKey}-${a.id}`;

                              return (
                                <View key={idxKey} style={{ gap: 6 }}>
                                  <View
                                    style={[
                                      styles.reqItemCard,
                                      isReplacementAct
                                        ? { borderColor: '#C084FC' }
                                        : { borderColor: '#F3E8FF' },
                                    ]}
                                  >
                                    <View style={styles.itemTopRow}>
                                      <View
                                        style={{
                                          flex: 1,
                                          flexDirection: 'row',
                                          flexWrap: 'wrap',
                                          alignItems: 'center',
                                          gap: 5,
                                        }}
                                      >
                                        <Text style={styles.itemTitle}>
                                          {name}
                                        </Text>
                                        {isReplacementAct && (
                                          <View style={styles.replPill}>
                                            <Text style={styles.replPillText}>
                                              Replacement
                                            </Text>
                                          </View>
                                        )}
                                      </View>
                                      {aPrice > 0 && (
                                        <View
                                          style={[
                                            styles.itemPriceTag,
                                            { backgroundColor: '#FAF5FF' },
                                          ]}
                                        >
                                          <Text
                                            style={[
                                              styles.itemPriceTagText,
                                              { color: '#7E22CE' },
                                            ]}
                                          >
                                            ₹{Math.round(aPrice)}
                                          </Text>
                                        </View>
                                      )}
                                    </View>

                                    {renderApprovalBadges(a, actBlockedByCustomer)}

                                    {a?.parsed?.userConcern?.cause ? (
                                      <View style={styles.concernBox}>
                                        <Text style={styles.concernText}>
                                          <Text style={{ fontWeight: '800' }}>
                                            User Concern:{' '}
                                          </Text>
                                          {a.parsed.userConcern.cause}
                                        </Text>
                                      </View>
                                    ) : null}

                                    {Array.isArray(a.parsed?.activities) &&
                                      a.parsed.activities.length > 0 && (
                                        <View style={{ gap: 2 }}>
                                          {a.parsed.activities.map(
                                            (subAct: any, sIdx: number) => (
                                              <Text
                                                key={sIdx}
                                                style={styles.routeText}
                                              >
                                                • {subAct.name}{' '}
                                                {subAct.activity_time
                                                  ? `(${subAct.activity_time})`
                                                  : ''}
                                              </Text>
                                            )
                                          )}
                                        </View>
                                      )}

                                    {(canDecideReplacementAct ||
                                      Number(a.vendor_approve) === 1) && (
                                      <View style={styles.approvalBadgesRow}>
                                        {canDecideReplacementAct &&
                                          renderCustomerDecisionButtons(
                                            actActionKey,
                                            (action) => [
                                              {
                                                type: 'activity-level',
                                                rowId: a.id,
                                                childId: null,
                                                action,
                                              },
                                            ]
                                          )}
                                        {Number(a.vendor_approve) === 1 && (
                                          <TouchableOpacity
                                            onPress={() =>
                                              openVoucher(
                                                'activity',
                                                'confirm',
                                                a.id,
                                                `Activity Confirm Voucher - ${name}`
                                              )
                                            }
                                            style={styles.confirmVoucherBtn}
                                          >
                                            <Feather
                                              name="check-square"
                                              size={11}
                                              color="#047857"
                                            />
                                            <Text
                                              style={
                                                styles.confirmVoucherBtnText
                                              }
                                            >
                                              Confirm Voucher
                                            </Text>
                                          </TouchableOpacity>
                                        )}
                                      </View>
                                    )}
                                  </View>

                                  {replActivities.length > 0 && (
                                    <View style={styles.replTreeWrap}>
                                      <Feather
                                        name="arrow-down"
                                        size={14}
                                        color="#A855F7"
                                        style={{ alignSelf: 'center' }}
                                      />
                                      <View style={styles.replIndent}>
                                        {replActivities.map((repl, rIdx) =>
                                          renderActivityCard(
                                            repl,
                                            `${idxKey}-act-repl-${rIdx}`,
                                            true
                                          )
                                        )}
                                      </View>
                                    </View>
                                  )}
                                </View>
                              );
                            };

                            const baseNodes = baseActivities.map((a, idx) =>
                              renderActivityCard(
                                a,
                                `${cardPrefix}-a-${idx}`,
                                false
                              )
                            );
                            const orphanNodes = cardItems
                              .filter((a) => !renderedActivitySet.has(a))
                              .map((a, idx) =>
                                renderActivityCard(
                                  a,
                                  `${cardPrefix}-a-orphan-${idx}`,
                                  Number(a.parent_id || 0) > 0
                                )
                              );

                            return (
                              <View style={{ gap: 8 }}>
                                {baseNodes}
                                {orphanNodes}
                              </View>
                            );
                          };

                          return (
                            <View style={{ gap: 10 }}>
                              {cardsToRender.map((card: any, cIdx: number) => (
                                <View
                                  key={card.cardKey || cIdx}
                                  style={{ gap: 6 }}
                                >
                                  {cardsToRender.length > 1 && card.cityName ? (
                                    <Text
                                      style={[
                                        styles.catCitySubHeading,
                                        { color: '#7E22CE' },
                                      ]}
                                    >
                                      {card.cityName}
                                    </Text>
                                  ) : null}
                                  {card.items.length === 0 ? (
                                    <Text style={styles.emptySmall}>
                                      No confirmed activity items yet.
                                    </Text>
                                  ) : (
                                    renderActivitiesForCard(
                                      card.items,
                                      `ac${cIdx}`
                                    )
                                  )}
                                </View>
                              ))}
                            </View>
                          );
                        })()
                      )}
                    </View>
                  )}
                </View>
              )}
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <View style={inModal ? { gap: 10 } : styles.sectionCard}>
      {!inModal && (
        <View style={styles.sectionHeaderRow}>
          <View style={styles.headerLeft}>
            <Ionicons name="checkbox-outline" size={16} color="#EA580C" />
            <Text style={styles.sectionTitle}>Confirmed Requirements</Text>
          </View>
        </View>
      )}

      {inModal ? renderInnerBody() : <View style={styles.sectionBody}>{renderInnerBody()}</View>}

      {/* Voucher Details Modal */}
      <Modal
        visible={voucherModal.open}
        transparent
        animationType="slide"
        onRequestClose={() => setVoucherModal((p) => ({ ...p, open: false }))}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { flex: 1 }]} numberOfLines={2}>
                {voucherModal.title}
              </Text>
              <TouchableOpacity
                onPress={() =>
                  setVoucherModal((p) => ({ ...p, open: false }))
                }
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ marginVertical: 10 }}>
              {voucherModal.loading ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="small" color="#EA580C" />
                  <Text style={styles.loadingText}>
                    Loading voucher details...
                  </Text>
                </View>
              ) : voucherModal.error ? (
                <Text style={styles.errText}>{voucherModal.error}</Text>
              ) : voucherModal.data ? (
                <View style={styles.metaGrid}>
                  {Object.entries(voucherModal.data)
                    .filter(
                      ([, v]) =>
                        v !== null && v !== undefined && typeof v !== 'object'
                    )
                    .slice(0, 24)
                    .map(([k, v]) => (
                      <View key={k} style={styles.metaCell}>
                        <Text style={styles.metaLabel}>
                          {k.replace(/([A-Z_])/g, ' $1').trim()}
                        </Text>
                        <Text style={styles.metaValue}>{String(v) || '-'}</Text>
                      </View>
                    ))}
                </View>
              ) : (
                <Text style={styles.emptyText}>
                  No voucher details returned.
                </Text>
              )}
            </ScrollView>
            <TouchableOpacity
              onPress={() => setVoucherModal((p) => ({ ...p, open: false }))}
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

/* ============================================================================
 * 4. INVOICE DETAILS (READ-ONLY)
 * ============================================================================ */
export const InvoiceDetailsSection: React.FC<{
  bookingDetails: any;
  leadData: any;
  potentialId: string | number;
}> = ({ bookingDetails, leadData, potentialId }) => {
  const [invoiceMeta, setInvoiceMeta] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [approvedNeg, setApprovedNeg] = useState<any>(null);
  const [captures, setCaptures] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!potentialId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const totalPax =
          parseInt(bookingDetails?.adultCount || 2, 10) +
          parseInt(bookingDetails?.kidCount || 0, 10);

        const [invRes, itemsRes, negRes] = await Promise.all([
          getB2BInvoiceDetails(potentialId).catch(() => null),
          getB2BApprovedInvoiceItems(potentialId, totalPax).catch(() => null),
          getB2BPaymentNegotiationList(potentialId).catch(() => null),
        ]);

        if (cancelled) return;
        if (invRes?.data) setInvoiceMeta(invRes.data);
        if (itemsRes?.status && Array.isArray(itemsRes.data)) {
          setItems(itemsRes.data);
        }
        if (negRes?.data && Array.isArray(negRes.data)) {
          const found = negRes.data.find(
            (h: any) => h.userAgreementStatus === 1 && h.crmAgreementStatus === 1
          );
          if (found) {
            setApprovedNeg(found);
            const capRes = await getB2BPaymentCaptures(found.id).catch(
              () => null
            );
            if (!cancelled && capRes?.data) setCaptures(capRes.data);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [potentialId, bookingDetails?.adultCount, bookingDetails?.kidCount]);

  const parsedTotal = safeParse(invoiceMeta?.totaljson, {});
  const subTotal = items.reduce(
    (sum, r) => sum + (parseFloat(r.amount || r.price) || 0),
    0
  );
  const totalTax = subTotal * 0.05;
  const grandTotal = subTotal + totalTax;
  const capturedSum = captures.reduce(
    (s, c) => s + Number(c.capturedAmount || c.amount || 0),
    0
  );

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="receipt-outline" size={16} color="#EA580C" />
          <Text style={styles.sectionTitle}>Invoice Details</Text>
        </View>
      </View>

      <View style={styles.sectionBody}>
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color="#EA580C" />
            <Text style={styles.loadingText}>Loading invoice details...</Text>
          </View>
        ) : (
          <>
            <View style={styles.invSummaryBox}>
              <Text style={styles.itemTitle}>Invoice Summary</Text>
              <Text style={styles.itemCode}>
                Invoice No:{' '}
                {invoiceMeta?.invoice_no ||
                  parsedTotal?.invoiceNumber ||
                  'Pending'}{' '}
                | Date:{' '}
                {invoiceMeta?.invoice_date || parsedTotal?.invoiceDate || '-'}
              </Text>
              {approvedNeg && (
                <View style={styles.approvedBanner}>
                  <Text style={styles.approvedBannerText}>
                    Agreed: ₹{' '}
                    {formatDecimalCurrency(approvedNeg.totalAmount || grandTotal)}{' '}
                    | Captured: ₹ {formatDecimalCurrency(capturedSum)}
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.metaGrid}>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>CUSTOMER / AGENCY</Text>
                <Text style={styles.metaValue}>
                  {parsedTotal?.customerName ||
                    bookingDetails?.name ||
                    leadData?.customerName ||
                    '-'}
                </Text>
                <Text style={styles.subSmall}>
                  {parsedTotal?.customerEmail || bookingDetails?.email || ''}
                </Text>
              </View>
              <View style={styles.metaCell}>
                <Text style={styles.metaLabel}>GST & PLACE OF SUPPLY</Text>
                <Text style={styles.metaValue} numberOfLines={2}>
                  {parsedTotal?.gstTreatment || 'Registered Business'}
                </Text>
                <Text style={styles.subSmall}>
                  POS: {parsedTotal?.placeOfSupply || '-'}
                </Text>
              </View>
              <View style={[styles.metaCell, { width: '100%' }]}>
                <Text style={styles.metaLabel}>TRAVEL PERIOD</Text>
                <Text style={styles.metaValue}>
                  {parsedTotal?.travelStartDate ||
                    bookingDetails?.startDate ||
                    '-'}{' '}
                  to{' '}
                  {parsedTotal?.travelEndDate || bookingDetails?.endDate || '-'}
                </Text>
              </View>
            </View>

            {items.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyText}>
                  No invoice line items available yet.
                </Text>
              </View>
            ) : (
              <>
                {items.map((r: any, idx: number) => (
                  <View key={idx} style={styles.invLineCard}>
                    <View style={styles.itemTopRow}>
                      <Text style={styles.itemTitle}>
                        {idx + 1}. {r.product || r.name || 'Service'}
                      </Text>
                      <Text style={styles.amountHighlight}>
                        ₹ {formatDecimalCurrency(r.amount || r.price)}
                      </Text>
                    </View>
                    <Text style={styles.subSmall}>
                      {r.description || '-'} · Qty: {r.quantity || 1} · Rate: ₹
                      {formatDecimalCurrency(r.rate || r.price)}
                    </Text>
                  </View>
                ))}
                <View style={styles.totalsBox}>
                  <View style={styles.totalRow}>
                    <Text style={styles.metaLabel}>Sub Total</Text>
                    <Text style={styles.metaValue}>
                      ₹ {formatDecimalCurrency(subTotal)}
                    </Text>
                  </View>
                  <View style={styles.totalRow}>
                    <Text style={styles.metaLabel}>GST (5%)</Text>
                    <Text style={styles.metaValue}>
                      ₹ {formatDecimalCurrency(totalTax)}
                    </Text>
                  </View>
                  <View style={styles.grandRow}>
                    <Text style={styles.grandLabel}>Grand Total</Text>
                    <Text style={styles.grandVal}>
                      ₹ {formatDecimalCurrency(grandTotal)}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </>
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
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  sectionTitle: { fontSize: 13.5, fontWeight: '800', color: '#0F172A' },
  countPill: {
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderRadius: 10,
  },
  countPillText: { fontSize: 10.5, fontWeight: '700', color: '#EA580C' },
  sectionBody: { padding: 12, gap: 10 },
  emptyBox: {
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  emptySmall: { fontSize: 11, color: '#94A3B8', fontStyle: 'italic' },
  loadingBox: { padding: 16, alignItems: 'center', gap: 6 },
  loadingText: { fontSize: 12, color: '#64748B' },
  errText: {
    fontSize: 12,
    color: '#DC2626',
    textAlign: 'center',
    fontWeight: '600',
  },
  subCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  subCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FFF7F4',
    borderBottomWidth: 1,
    borderBottomColor: '#FFEDD5',
  },
  subCardTitle: { fontSize: 12.5, fontWeight: '800', color: '#EA580C' },
  subCardBody: { padding: 10, gap: 8 },
  metaGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  metaCell: {
    width: '48.5%',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  metaLabel: { fontSize: 10, color: '#64748B', fontWeight: '600' },
  metaValue: {
    fontSize: 11.5,
    color: '#0F172A',
    fontWeight: '700',
    marginTop: 1,
  },
  subSmall: { fontSize: 10.5, color: '#64748B', marginTop: 1 },
  docsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  docBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  docBadgeText: { fontSize: 11, fontWeight: '600', color: '#334155' },
  modeBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFF7F4',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 10,
    padding: 10,
  },
  modeLabel: { fontSize: 13.5, fontWeight: '800', color: '#EA580C' },
  approvedPill: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  approvedPillText: { fontSize: 11, fontWeight: '700', color: '#047857' },
  instRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 8,
  },
  instNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  instNumText: { fontSize: 11, fontWeight: '700', color: '#334155' },
  instAmt: { flex: 1, fontSize: 12, fontWeight: '700', color: '#0F172A' },
  instDate: { fontSize: 11.5, color: '#475569' },
  termsApprovedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 10,
    padding: 10,
  },
  termsTitle: { fontSize: 12, fontWeight: '700', color: '#065F46' },
  termsSub: { fontSize: 11, color: '#059669' },
  timelineHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 4,
  },
  histCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  histTitle: { fontSize: 12, fontWeight: '700', color: '#0F172A' },
  approvalBadgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  statusChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusChipText: { fontSize: 10.5, fontWeight: '700', color: '#334155' },
  captureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 7,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  captureText: { fontSize: 11, fontWeight: '600', color: '#0F172A' },
  captureStatus: { fontSize: 10.5, fontWeight: '700', color: '#15803D' },
  dayCounts: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  reqCategoryBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 8,
    gap: 6,
  },
  reqCatHeading: { fontSize: 12, fontWeight: '800', color: '#1E293B' },
  reqItemCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 8,
    gap: 6,
  },
  itemTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  itemTitle: { fontSize: 12.5, fontWeight: '700', color: '#0F172A' },
  itemCode: { fontSize: 11, color: '#64748B', marginTop: 2 },
  reqPriceText: { fontSize: 11.5, fontWeight: '800', color: '#2563EB' },
  reqBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5 },
  reqBadgeText: { fontSize: 10, fontWeight: '700' },
  voucherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  voucherBtnText: { fontSize: 10.5, fontWeight: '700', color: '#334155' },
  confirmVoucherBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  confirmVoucherBtnText: { fontSize: 10.5, fontWeight: '700', color: '#047857' },
  invSummaryBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
    gap: 4,
  },
  approvedBanner: {
    marginTop: 4,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 7,
    padding: 7,
  },
  approvedBannerText: { fontSize: 11, fontWeight: '700', color: '#065F46' },
  invLineCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 9,
    gap: 3,
  },
  amountHighlight: { fontSize: 13, fontWeight: '800', color: '#0F172A' },
  totalsBox: {
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  grandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 5,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#CBD5E1',
  },
  grandLabel: { fontSize: 13, fontWeight: '800', color: '#0F172A' },
  grandVal: { fontSize: 14, fontWeight: '800', color: '#EA580C' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16 },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 10,
  },
  modalTitle: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  modalCloseBtn: {
    backgroundColor: '#EA580C',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  modalCloseBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  reqToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  activeDaysText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  reloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  reloadBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '600',
    color: '#BE123C',
  },
  dayMetaText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  inactivePill: {
    backgroundColor: '#FFE4E6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  inactivePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#BE123C',
  },
  catHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
    marginBottom: 4,
    borderBottomWidth: 1,
  },
  catCityText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  catCitySubHeading: {
    fontSize: 11.5,
    fontWeight: '800',
    marginTop: 2,
  },
  cmpGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  cmpBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 8,
    gap: 3,
  },
  cmpHeading: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  cmpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cmpLabel: {
    fontSize: 10.5,
    color: '#475569',
  },
  cmpVal: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1E293B',
  },
  cmpDiffRow: {
    marginTop: 3,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cmpDiffLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
  },
  diffPill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  diffPillText: {
    fontSize: 10,
    fontWeight: '800',
  },
  replPill: {
    backgroundColor: '#F3E8FF',
    borderWidth: 1,
    borderColor: '#E9D5FF',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  replPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#7E22CE',
  },
  itemPriceTag: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 5,
  },
  itemPriceTagText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#1E293B',
  },
  concernBox: {
    backgroundColor: '#FAF5FF',
    borderWidth: 1,
    borderColor: '#E9D5FF',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  concernText: {
    fontSize: 10.5,
    color: '#6B21A8',
  },
  decisionRow: {
    flexDirection: 'row',
    gap: 6,
  },
  approveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#059669',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },
  rejectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E11D48',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 6,
  },
  decisionBtnText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cityLabelUpper: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  roomSubCard: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 8,
    padding: 8,
    gap: 5,
  },
  roomTitleText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#1E3A8A',
  },
  bluePricePill: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  bluePricePillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  metaChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  metaChipText: {
    fontSize: 10,
    color: '#1E40AF',
  },
  seatSubCard: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 7,
    padding: 8,
    gap: 5,
  },
  seatTitleText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#7C2D12',
  },
  seatMetaText: {
    fontSize: 10,
    color: '#C2410C',
  },
  routeText: {
    fontSize: 10.5,
    color: '#475569',
  },
  replTreeWrap: {
    gap: 4,
    marginTop: 2,
  },
  replIndent: {
    paddingLeft: 10,
    gap: 6,
  },
});
