// @ts-nocheck
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Share,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../store';
import { fetchB2BPotentials, fetchMyLeads, fetchLeadCounts } from '../../slice/tourSlice';
import { AllLeadsView } from './AllLeadsView';
import { PaymentNegotiationModal } from './PaymentNegotiationModal';

const BRAND_BLUE = '#2563EB';
const BRAND_ORANGE = '#EA580C';

const safeParse = (val: any, fallback: any = {}) => {
  if (!val) return fallback;
  let current = val;
  for (let i = 0; i < 3; i++) {
    if (typeof current !== 'string') break;
    const trimmed = current.trim();
    if (!trimmed) return fallback;
    try {
      current = JSON.parse(trimmed);
    } catch {
      return i === 0 ? fallback : current;
    }
  }
  return current && typeof current === 'object' ? current : fallback;
};

const formatDateShort = (dateStr: string) => {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return `${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]}, ${d.getFullYear()}`;
  } catch {
    return dateStr;
  }
};

const formatINR = (val: any) => {
  const num = Number(val);
  if (isNaN(num)) return '0.00';
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

const getStatusStyle = (val: any) => {
  const n = Number(val);
  if (n === 1) return { label: 'Approved', bg: '#DCFCE7', text: '#15803D', border: '#BBF7D0' };
  if (n === 2) return { label: 'Rejected', bg: '#FEE2E2', text: '#B91C1C', border: '#FECACA' };
  return { label: 'Pending', bg: '#FFEDD5', text: '#C2410C', border: '#FED7AA' };
};

// Backend Logic: Status must be ACT and assignStatus must be CPY
const filterConfirmPaymentLeads = (lead: any) =>
  lead?.status === 'ACT' && lead?.assignStatus === 'CPY';

interface ConfirmPaymentLeadsViewProps {
  onBack: () => void;
  navigation?: any;
}

export const ConfirmPaymentLeadsView: React.FC<ConfirmPaymentLeadsViewProps> = ({
  onBack,
  navigation,
}) => {
  const dispatch = useDispatch();
  const { b2bPotentials, isPotentialsLoading } = useSelector(
    (state: RootState) => state.tour
  );

  const [isPotentialsModalOpen, setIsPotentialsModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<any | null>(null);
  const [selectedPotentialForPayment, setSelectedPotentialForPayment] = useState<any | null>(null);

  const handleOpenPotentialsModal = useCallback(
    (lead: any) => {
      setSelectedLead(lead);
      dispatch(fetchB2BPotentials(lead.id) as any);
      setIsPotentialsModalOpen(true);
    },
    [dispatch]
  );

  const handleOpenPaymentModal = useCallback((potential: any) => {
    setSelectedPotentialForPayment(potential);
    setIsPotentialsModalOpen(false);
    setIsPaymentModalOpen(true);
  }, []);

  const handleSharePotential = async (p: any) => {
    const parsedPax = safeParse(p.pPax, {});
    const paxCount =
      (Number(parsedPax.adultCount) || 0) +
      (Number(parsedPax.kidCount) || 0) +
      (Number(parsedPax.infantCount) || 0);

    const summary = [
      `Quotation / Potential: ${p.pId || '-'}`,
      `Customer: ${selectedLead?.customerName || 'Customer'}`,
      `Service: ${p.serviceName || '-'}`,
      `Subject: ${p.pTitle || p.pSubject || '-'}`,
      `Travellers: ${paxCount}`,
      `Travel Dates: ${formatDateShort(p.pTStartDate)} to ${formatDateShort(p.pTEndDate)}`,
      `Price: ₹${formatINR(p.pPrice)} (Qty: ${p.pQty || 1})`,
      `CGST (${p.pCGSTPer || 0}%): ₹${formatINR(p.pCGSTAmt)}`,
      `SGST (${p.pSGSTPer || 0}%): ₹${formatINR(p.pSGSTAmt)}`,
      `Total Tax (${p.pTaxPer || 0}%): ₹${formatINR(p.pTaxAmt)}`,
      `Discount: ₹${formatINR(p.pDiscount)}`,
      `Est. Amount: ₹${formatINR(p.pEstAmt)}`,
    ].join('\n');

    try {
      await Share.share({
        title: `Quotation ${p.pId || ''}`,
        message: summary,
      });
    } catch {
      // ignore cancel
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <AllLeadsView
        onBack={onBack}
        navigation={navigation}
        title="Confirm Payment"
        emptyIcon="card-outline"
        emptyDesc="No leads waiting for payment confirmation right now."
        leadFilter={filterConfirmPaymentLeads}
        secondaryActionLabel="Manage Payment"
        secondaryActionIcon="card-outline"
        secondaryActionTone="blue"
        onSecondaryActionPress={handleOpenPotentialsModal}
        hideApproveAction={true}
      />

      {/* SENT POTENTIAL HISTORY MODAL (matching web PotentialsModal) */}
      <Modal
        visible={isPotentialsModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsPotentialsModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            {/* Blue Header */}
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, paddingRight: 10 }}>
                <View style={styles.modalTitleRow}>
                  <Feather name="chevron-up" size={20} color={BRAND_BLUE} />
                  <Text style={styles.modalTitle}>Sent Potential History</Text>
                </View>
                <View style={styles.versionPill}>
                  <Text style={styles.versionPillText}>
                    Total Versions Sent: {b2bPotentials?.length || 0}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setIsPotentialsModalOpen(false)}
                style={styles.closeBtn}
              >
                <Ionicons name="close-circle-outline" size={26} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Body */}
            <ScrollView
              style={styles.modalBody}
              contentContainerStyle={styles.modalBodyContent}
              showsVerticalScrollIndicator={false}
            >
              {isPotentialsLoading ? (
                <View style={styles.centerBox}>
                  <ActivityIndicator size="large" color={BRAND_BLUE} />
                  <Text style={styles.loadingText}>Loading Quotations...</Text>
                </View>
              ) : !b2bPotentials || b2bPotentials.length === 0 ? (
                <View style={styles.emptyCard}>
                  <View style={styles.emptyIconWrap}>
                    <Feather name="file-text" size={28} color={BRAND_BLUE} />
                  </View>
                  <Text style={styles.emptyTitle}>No Potential Found</Text>
                  <Text style={styles.emptySub}>No Potential Found for this Lead.</Text>
                </View>
              ) : (
                b2bPotentials.map((p: any, idx: number) => {
                  const parsedPax = safeParse(p.pPax, {});
                  const paxCount =
                    (Number(parsedPax.adultCount) || 0) +
                    (Number(parsedPax.kidCount) || 0) +
                    (Number(parsedPax.infantCount) || 0);

                  const startDate = formatDateShort(p.pTStartDate);
                  const endDate = formatDateShort(p.pTEndDate);
                  const userStatus = getStatusStyle(p.user_approve);
                  const adminStatus = getStatusStyle(p.crm_approve);

                  return (
                    <View key={p.id || idx} style={styles.potCard}>
                      {/* Card Top */}
                      <View style={styles.potCardTop}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.potCustomer} numberOfLines={1}>
                            {selectedLead?.customerName || 'Customer Name'}
                          </Text>
                          <Text style={styles.potCode}>{p.pId || '-'}</Text>
                        </View>
                        <View style={styles.badgeStack}>
                          <View
                            style={[
                              styles.statusBadge,
                              {
                                backgroundColor: userStatus.bg,
                                borderColor: userStatus.border,
                              },
                            ]}
                          >
                            <Text style={[styles.statusBadgeText, { color: userStatus.text }]}>
                              User: {userStatus.label}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.statusBadge,
                              {
                                backgroundColor: adminStatus.bg,
                                borderColor: adminStatus.border,
                              },
                            ]}
                          >
                            <Text style={[styles.statusBadgeText, { color: adminStatus.text }]}>
                              Admin: {adminStatus.label}
                            </Text>
                          </View>
                        </View>
                      </View>

                      {/* Service & Subject */}
                      <View style={styles.potInfoBlock}>
                        <Text style={styles.potService}>{p.serviceName || '-'}</Text>
                        <Text style={styles.potSubject}>
                          {p.pTitle || p.pSubject || '-'}
                        </Text>
                      </View>

                      {/* Travel Dates & Travellers */}
                      <View style={styles.potMetaRow}>
                        <View style={styles.potMetaItem}>
                          <Feather name="users" size={13} color="#475569" />
                          <Text style={styles.potMetaText}>
                            {paxCount} {paxCount === 1 ? 'Traveller' : 'Travellers'}
                          </Text>
                        </View>
                        <View style={styles.potMetaItem}>
                          <Feather name="calendar" size={13} color="#475569" />
                          <Text style={styles.potMetaText}>
                            {startDate} → {endDate}
                          </Text>
                        </View>
                      </View>

                      {/* Cost Breakdown */}
                      <View style={styles.costBox}>
                        <View style={styles.costRow}>
                          <Text style={styles.costLabel}>
                            Price (Qty: {p.pQty || '-'})
                          </Text>
                          <Text style={styles.costVal}>₹ {formatINR(p.pPrice)}</Text>
                        </View>
                        <View style={styles.costRow}>
                          <Text style={styles.costLabel}>
                            CGST ({p.pCGSTPer || 0}%)
                          </Text>
                          <Text style={styles.costVal}>₹ {formatINR(p.pCGSTAmt)}</Text>
                        </View>
                        <View style={styles.costRow}>
                          <Text style={styles.costLabel}>
                            SGST ({p.pSGSTPer || 0}%)
                          </Text>
                          <Text style={styles.costVal}>₹ {formatINR(p.pSGSTAmt)}</Text>
                        </View>
                        <View style={styles.costRow}>
                          <Text style={styles.costLabel}>
                            Total Tax ({p.pTaxPer || 0}%)
                          </Text>
                          <Text style={styles.costVal}>₹ {formatINR(p.pTaxAmt)}</Text>
                        </View>
                        <View style={styles.costRow}>
                          <Text style={styles.costLabel}>Discount</Text>
                          <Text style={[styles.costVal, { color: '#16A34A' }]}>
                            - ₹ {formatINR(p.pDiscount)}
                          </Text>
                        </View>
                        <View style={styles.costDivider} />
                        <View style={styles.costRow}>
                          <Text style={styles.estLabel}>Est. Amount</Text>
                          <Text style={styles.estVal}>₹ {formatINR(p.pEstAmt)}</Text>
                        </View>
                        {p.pSenderId ? (
                          <Text style={styles.senderText}>Sender: {p.pSenderId}</Text>
                        ) : null}
                      </View>

                      {/* Actions */}
                      <View style={styles.potActionRow}>
                        <TouchableOpacity
                          activeOpacity={0.85}
                          style={styles.managePayBtn}
                          onPress={() => handleOpenPaymentModal(p)}
                        >
                          <Feather name="credit-card" size={15} color="#FFFFFF" />
                          <Text style={styles.managePayBtnText}>Manage Payment</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.8}
                          style={styles.downloadBtn}
                          onPress={() => handleSharePotential(p)}
                        >
                          <Feather name="download" size={15} color="#334155" />
                          <Text style={styles.downloadBtnText}>Share</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MANAGE PAYMENT NEGOTIATIONS MODAL */}
      <PaymentNegotiationModal
        visible={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        potential={selectedPotentialForPayment}
        selectedLead={selectedLead}
        onStatusUpdate={async () => {
          if (selectedLead?.id) {
            dispatch(fetchB2BPotentials(selectedLead.id) as any);
          }
          dispatch(fetchMyLeads() as any);
          dispatch(fetchLeadCounts() as any);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '90%',
    minHeight: '55%',
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#EFF6FF',
    borderBottomWidth: 1,
    borderBottomColor: '#DBEAFE',
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  versionPill: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  versionPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  closeBtn: {
    padding: 4,
  },
  modalBody: {
    flexGrow: 0,
  },
  modalBodyContent: {
    padding: 14,
    paddingBottom: 30,
    gap: 14,
  },
  centerBox: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '700',
    color: BRAND_BLUE,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },
  potCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  potCardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  potCustomer: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  potCode: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 2,
  },
  badgeStack: {
    alignItems: 'flex-end',
    gap: 4,
  },
  statusBadge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  potInfoBlock: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  potService: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  potSubject: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  potMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  potMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  potMetaText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  costBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 5,
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  costLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  costVal: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  costDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  estLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  estVal: {
    fontSize: 15,
    fontWeight: '800',
    color: BRAND_ORANGE,
  },
  senderText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },
  potActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  managePayBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: BRAND_BLUE,
    paddingVertical: 11,
    borderRadius: 10,
  },
  managePayBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 10,
  },
  downloadBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
});
