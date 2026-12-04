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
  formatDecimalCurrency,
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
 * 3. CONFIRMED REQUIREMENTS (READ-ONLY + VOUCHER MODAL)
 * ============================================================================ */
const ReqBadge: React.FC<{ status: number; role: string }> = ({
  status,
  role,
}) => {
  const bg =
    status === 1 ? '#DCFCE7' : status === 2 ? '#FEE2E2' : '#FEF3C7';
  const color =
    status === 1 ? '#15803D' : status === 2 ? '#B91C1C' : '#B45309';
  const label =
    status === 1 ? 'Approved' : status === 2 ? 'Rejected' : 'Pending';
  return (
    <View style={[styles.reqBadge, { backgroundColor: bg }]}>
      <Text style={[styles.reqBadgeText, { color }]}>
        {role} {label}
      </Text>
    </View>
  );
};

export const ConfirmRequirementsSection: React.FC<{
  potentialId: string | number;
}> = ({ potentialId }) => {
  const [itinerary, setItinerary] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [openDays, setOpenDays] = useState<Record<number, boolean>>({});
  const [voucherModal, setVoucherModal] = useState<{
    open: boolean;
    title: string;
    loading: boolean;
    data: any;
    error: string;
  }>({ open: false, title: '', loading: false, data: null, error: '' });

  useEffect(() => {
    if (!potentialId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const res = await getB2BConfirmItinerary(potentialId);
        const rows = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
          ? res
          : [];
        if (!cancelled) {
          setItinerary(rows);
          const initialOpen: Record<number, boolean> = {};
          rows.forEach((r: any) => {
            initialOpen[Number(r.day || 1)] = true;
          });
          setOpenDays(initialOpen);
        }
      } catch (err) {
        console.log('Failed to load B2B confirm itinerary:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [potentialId]);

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
  const sortedDays = Object.keys(groupedByDay)
    .map(Number)
    .sort((a, b) => a - b);

  const renderCategoryItems = (
    items: any[],
    category: 'hotel' | 'transport' | 'activity',
    label: string
  ) => (
    <View style={styles.reqCategoryBox}>
      <Text style={styles.reqCatHeading}>{label}</Text>
      {items.length === 0 ? (
        <Text style={styles.emptySmall}>No {label.toLowerCase()} items</Text>
      ) : (
        items.map((item) => {
          const name =
            category === 'hotel'
              ? item.parsed?.savedRoomsMatrix?.[0]?.hotelName ||
                item.parsed?.name ||
                item.booking_name ||
                'Hotel'
              : item.parsed?.name || item.booking_name || label;
          return (
            <View key={item.id} style={styles.reqItemCard}>
              <View style={styles.itemTopRow}>
                <Text style={[styles.itemTitle, { flex: 1 }]}>{name}</Text>
                {item.parsed?.price > 0 && (
                  <Text style={styles.reqPriceText}>₹{item.parsed.price}</Text>
                )}
              </View>
              <View style={styles.approvalBadgesRow}>
                <ReqBadge status={Number(item.admin_approve || 0)} role="Admin" />
                <ReqBadge
                  status={Number(item.vendor_approve || 0)}
                  role="Vendor"
                />
              </View>
              <View style={styles.approvalBadgesRow}>
                <TouchableOpacity
                  onPress={() =>
                    openVoucher(
                      category,
                      'booking',
                      item.id,
                      `${label} Booking Voucher - ${name}`
                    )
                  }
                  style={styles.voucherBtn}
                >
                  <Feather name="file-text" size={11} color="#334155" />
                  <Text style={styles.voucherBtnText}>Booking Voucher</Text>
                </TouchableOpacity>
                {Number(item.vendor_approve) === 1 && (
                  <TouchableOpacity
                    onPress={() =>
                      openVoucher(
                        category,
                        'confirm',
                        item.id,
                        `${label} Confirm Voucher - ${name}`
                      )
                    }
                    style={styles.confirmVoucherBtn}
                  >
                    <Feather name="check-square" size={11} color="#047857" />
                    <Text style={styles.confirmVoucherBtnText}>
                      Confirm Voucher
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })
      )}
    </View>
  );

  return (
    <View style={styles.sectionCard}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="checkbox-outline" size={16} color="#EA580C" />
          <Text style={styles.sectionTitle}>Confirmed Requirements</Text>
        </View>
      </View>

      <View style={styles.sectionBody}>
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color="#EA580C" />
            <Text style={styles.loadingText}>
              Loading confirmed requirements...
            </Text>
          </View>
        ) : itinerary.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              No confirmed requirement items recorded yet.
            </Text>
          </View>
        ) : (
          sortedDays.map((dayNum) => {
            const items = groupedByDay[dayNum];
            const hotels = items.filter((i) =>
              String(i.booking_type || i.type || '')
                .toLowerCase()
                .includes('hotel')
            );
            const transports = items.filter((i) => {
              const t = String(i.booking_type || i.type || '').toLowerCase();
              return (
                t.includes('transport') ||
                t.includes('car') ||
                t.includes('vehicle')
              );
            });
            const activities = items.filter((i) =>
              String(i.booking_type || i.type || '')
                .toLowerCase()
                .includes('activity')
            );
            const isDayOpen = Boolean(openDays[dayNum]);

            return (
              <View key={dayNum} style={styles.subCard}>
                <TouchableOpacity
                  onPress={() =>
                    setOpenDays((prev) => ({ ...prev, [dayNum]: !prev[dayNum] }))
                  }
                  style={styles.subCardHeader}
                >
                  <View style={styles.headerLeft}>
                    <Feather
                      name={isDayOpen ? 'chevron-up' : 'chevron-down'}
                      size={15}
                      color="#EA580C"
                    />
                    <Text style={styles.subCardTitle}>
                      Day {dayNum}
                      {items[0]?.date ? ` (${items[0].date})` : ''}
                    </Text>
                  </View>
                  <Text style={styles.dayCounts}>
                    H:{hotels.length} | T:{transports.length} | A:
                    {activities.length}
                  </Text>
                </TouchableOpacity>

                {isDayOpen && (
                  <View style={styles.subCardBody}>
                    {renderCategoryItems(hotels, 'hotel', 'Hotels')}
                    {renderCategoryItems(transports, 'transport', 'Transports')}
                    {renderCategoryItems(activities, 'activity', 'Activities')}
                  </View>
                )}
              </View>
            );
          })
        )}
      </View>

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
});
