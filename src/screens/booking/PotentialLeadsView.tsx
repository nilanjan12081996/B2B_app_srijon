// @ts-nocheck
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Share,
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
  fetchB2BPotentials,
  fetchLeadCounts,
  fetchMyLeads,
  updatePotentialStatus,
} from '../../slice/tourSlice';
import { RootState } from '../../store';
import { fmtDate, formatAmount } from '../tour/components/helpers';
import { C, shadow } from '../tour/components/theme';
import { AllLeadsView } from './AllLeadsView';

interface PotentialLeadsViewProps {
  onBack: () => void;
  navigation?: any;
}

// Backend Logic: Status must be ACT and assignStatus must be POT
const filterPotentialLeads = (lead: any) =>
  lead?.status === 'ACT' && lead?.assignStatus === 'POT';

const getApprovalBadge = (val: any) => {
  const num = Number(val);
  if (num === 1) {
    return { label: 'Approved', bg: '#DCFCE7', text: '#15803D', border: '#BBF7D0' };
  }
  if (num === 2) {
    return { label: 'Rejected', bg: '#FEE2E2', text: '#B91C1C', border: '#FECACA' };
  }
  return { label: 'Pending', bg: '#FFEDD5', text: '#C2410C', border: '#FED7AA' };
};

const formatDateSafe = (dateStr: any) => {
  if (!dateStr) return '-';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return fmtDate(d);
  } catch {
    return '-';
  }
};

const formatMoney = (val: any) => {
  const n = Number(val || 0);
  if (isNaN(n)) return '0.00';
  return formatAmount(n.toFixed(2));
};

export const PotentialLeadsView: React.FC<PotentialLeadsViewProps> = ({
  onBack,
  navigation,
}) => {
  const dispatch = useDispatch();
  const { b2bPotentials, isPotentialsLoading, isUpdatingPotentialStatus } = useSelector(
    (state: RootState) => state.tour
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<any | null>(null);

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [actionData, setActionData] = useState<{
    pId: number | string | null;
    statusValue: number | null;
  }>({ pId: null, statusValue: null });
  const [actionComment, setActionComment] = useState('');

  // Open Sent Potential History modal & fetch quotations for this lead
  const handleViewPotentials = (lead: any) => {
    setSelectedLead(lead);
    dispatch(fetchB2BPotentials(lead.id) as any);
    setIsModalOpen(true);
  };

  // Open Confirm Approval nested overlay
  const openConfirmModal = (potentialId: number | string, statusValue: number) => {
    setActionData({ pId: potentialId, statusValue });
    setActionComment('');
    setConfirmModalOpen(true);
  };

  // Execute status update API
  const confirmAndSubmitStatus = () => {
    const { pId, statusValue } = actionData;
    if (!pId || statusValue == null) return;

    const actionText = statusValue === 1 ? 'Accepted' : 'Rejected';
    const finalComment =
      actionComment.trim() ||
      `Customer manually ${actionText.toLowerCase()} the potential.`;

    const payload = {
      pId,
      status: statusValue,
      comment: finalComment,
      updatedBy: selectedLead?.customerName || 'Customer',
    };

    dispatch(updatePotentialStatus(payload) as any)
      .unwrap()
      .then(() => {
        setConfirmModalOpen(false);
        Alert.alert('Success', `Potential ${actionText} Successfully!`);
        if (selectedLead?.id) {
          dispatch(fetchB2BPotentials(selectedLead.id) as any);
        }
        dispatch(fetchMyLeads() as any);
        dispatch(fetchLeadCounts() as any);
      })
      .catch((err: any) => {
        Alert.alert(
          'Error',
          err?.message || (typeof err === 'string' ? err : 'Failed to update status')
        );
      });
  };

  // Share/Download quotation summary
  const handleShareQuotation = async (p: any, paxCount: number) => {
    try {
      const msg = [
        `Potential Quotation`,
        `Item Code: ${p.pId || '-'}`,
        `Customer: ${selectedLead?.customerName || 'Customer'}`,
        `Service: ${p.serviceName || '-'}`,
        `Subject: ${p.pTitle || p.pSubject || '-'}`,
        `Travel Dates: ${formatDateSafe(p.pTStartDate)} to ${formatDateSafe(p.pTEndDate)}`,
        `Travellers: ${paxCount} | Qty: ${p.pQty || '-'}`,
        `Price: ₹${formatMoney(p.pPrice)}`,
        `CGST (${p.pCGSTPer || 0}%): ₹${formatMoney(p.pCGSTAmt)}`,
        `SGST (${p.pSGSTPer || 0}%): ₹${formatMoney(p.pSGSTAmt)}`,
        `Total Tax (${p.pTaxPer || 0}%): ₹${formatMoney(p.pTaxAmt)}`,
        `Discount: ₹${formatMoney(p.pDiscount)}`,
        `Est. Amount: ₹${formatMoney(p.pEstAmt)}`,
      ].join('\n');

      await Share.share({
        title: `Quotation ${p.pId || ''}`,
        message: msg,
      });
    } catch (e) {
      console.log('Share error:', e);
    }
  };

  const potentialsList = Array.isArray(b2bPotentials) ? b2bPotentials : [];

  return (
    <View style={{ flex: 1 }}>
      <AllLeadsView
        onBack={onBack}
        navigation={navigation}
        title="Potential"
        emptyIcon="trending-up-outline"
        emptyDesc="No potential leads found at the moment."
        leadFilter={filterPotentialLeads}
        secondaryActionLabel="History"
        secondaryActionIcon="time-outline"
        secondaryActionTone="blue"
        onSecondaryActionPress={handleViewPotentials}
        hideApproveAction
      />

      {/* SENT POTENTIAL HISTORY MODAL */}
      <Modal
        visible={isModalOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (confirmModalOpen) {
            setConfirmModalOpen(false);
          } else {
            setIsModalOpen(false);
          }
        }}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalPanel}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <View style={styles.modalTitleRow}>
                  <Feather name="chevron-up" size={18} color="#EA580C" />
                  <Text style={styles.modalTitle}>Sent Potential History</Text>
                </View>
                <View style={styles.versionPill}>
                  <Text style={styles.versionPillText}>
                    Total Versions Sent: {potentialsList.length}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => setIsModalOpen(false)}
                style={styles.closeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close-circle-outline" size={26} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Modal Body */}
            <ScrollView
              style={styles.modalBody}
              contentContainerStyle={styles.modalBodyContent}
              showsVerticalScrollIndicator={false}
            >
              {isPotentialsLoading ? (
                <View style={styles.loadingBox}>
                  <ActivityIndicator size="large" color={C.primary} />
                  <Text style={styles.loadingText}>Loading Quotations...</Text>
                </View>
              ) : potentialsList.length === 0 ? (
                <View style={styles.emptyBox}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons name="document-text-outline" size={34} color="#EA580C" />
                  </View>
                  <Text style={styles.emptyTitle}>No Quotations Found</Text>
                  <Text style={styles.emptySub}>
                    No Quotations Found for this Lead.
                  </Text>
                </View>
              ) : (
                potentialsList.map((p: any, idx: number) => {
                  let paxCount = 0;
                  try {
                    const parsedPax =
                      typeof p.pPax === 'object'
                        ? p.pPax || {}
                        : JSON.parse(p.pPax || '{}');
                    paxCount =
                      (Number(parsedPax.adultCount) || 0) +
                      (Number(parsedPax.kidCount) || 0) +
                      (Number(parsedPax.infantCount) || 0);
                  } catch {}

                  const startDate = formatDateSafe(p.pTStartDate);
                  const endDate = formatDateSafe(p.pTEndDate);
                  const userStatus = getApprovalBadge(p.user_approve);
                  const adminStatus = getApprovalBadge(p.crm_approve);
                  const isUserApproved = Number(p.user_approve) === 1;
                  const isUserRejected = Number(p.user_approve) === 2;

                  return (
                    <View key={p.id || idx} style={styles.potentialCard}>
                      {/* Top Status Row: User + Admin Badges */}
                      <View style={styles.statusRow}>
                        <View
                          style={[
                            styles.badgePill,
                            {
                              backgroundColor: userStatus.bg,
                              borderColor: userStatus.border,
                            },
                          ]}
                        >
                          <Text style={[styles.badgeText, { color: userStatus.text }]}>
                            User: {userStatus.label}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.badgePill,
                            {
                              backgroundColor: adminStatus.bg,
                              borderColor: adminStatus.border,
                            },
                          ]}
                        >
                          <Text style={[styles.badgeText, { color: adminStatus.text }]}>
                            Admin: {adminStatus.label}
                          </Text>
                        </View>
                      </View>

                      {/* Customer & Item Code */}
                      <View style={styles.titleBlock}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.customerName} numberOfLines={1}>
                            {selectedLead?.customerName || 'Customer Name'}
                          </Text>
                          <Text style={styles.itemCode} numberOfLines={1}>
                            Item Code: {p.pId || '-'}
                          </Text>
                        </View>
                        <View style={styles.estAmountBox}>
                          <Text style={styles.estAmountLabel}>EST. AMOUNT</Text>
                          <Text style={styles.estAmountVal}>
                            ₹{formatMoney(p.pEstAmt)}
                          </Text>
                        </View>
                      </View>

                      {/* Service & Subject */}
                      <View style={styles.infoCardBox}>
                        <View style={styles.kvRow}>
                          <Text style={styles.kvKey}>Service Name</Text>
                          <Text style={styles.kvVal}>{p.serviceName || '-'}</Text>
                        </View>
                        <View style={styles.kvRow}>
                          <Text style={styles.kvKey}>Subject</Text>
                          <Text style={styles.kvVal}>
                            {p.pTitle || p.pSubject || '-'}
                          </Text>
                        </View>
                        <View style={styles.kvRow}>
                          <Text style={styles.kvKey}>Sender</Text>
                          <Text style={styles.kvVal}>{p.pSenderId || '-'}</Text>
                        </View>
                      </View>

                      {/* Dates, Travellers & Qty */}
                      <View style={styles.metaGrid}>
                        <View style={styles.metaItem}>
                          <Text style={styles.metaLabel}>START DATE</Text>
                          <Text style={styles.metaVal}>{startDate}</Text>
                        </View>
                        <View style={styles.metaItem}>
                          <Text style={styles.metaLabel}>END DATE</Text>
                          <Text style={styles.metaVal}>{endDate}</Text>
                        </View>
                        <View style={styles.metaItemSmall}>
                          <Text style={styles.metaLabel}>PAX</Text>
                          <Text style={styles.metaVal}>{paxCount}</Text>
                        </View>
                        <View style={styles.metaItemSmall}>
                          <Text style={styles.metaLabel}>QTY</Text>
                          <Text style={styles.metaVal}>{p.pQty || '-'}</Text>
                        </View>
                      </View>

                      {/* Pricing & Tax Breakdown */}
                      <View style={styles.pricingBox}>
                        <View style={styles.pricingRow}>
                          <Text style={styles.pricingKey}>Base Price</Text>
                          <Text style={styles.pricingVal}>₹{formatMoney(p.pPrice)}</Text>
                        </View>
                        <View style={styles.pricingRow}>
                          <Text style={styles.pricingKey}>
                            CGST ({p.pCGSTPer || 0}%)
                          </Text>
                          <Text style={styles.pricingVal}>₹{formatMoney(p.pCGSTAmt)}</Text>
                        </View>
                        <View style={styles.pricingRow}>
                          <Text style={styles.pricingKey}>
                            SGST ({p.pSGSTPer || 0}%)
                          </Text>
                          <Text style={styles.pricingVal}>₹{formatMoney(p.pSGSTAmt)}</Text>
                        </View>
                        <View style={styles.pricingRow}>
                          <Text style={styles.pricingKey}>
                            Total Tax ({p.pTaxPer || 0}%)
                          </Text>
                          <Text style={styles.pricingVal}>₹{formatMoney(p.pTaxAmt)}</Text>
                        </View>
                        <View style={[styles.pricingRow, { borderBottomWidth: 0 }]}>
                          <Text style={styles.pricingKey}>Discount</Text>
                          <Text style={[styles.pricingVal, { color: '#16A34A' }]}>
                            - ₹{formatMoney(p.pDiscount)}
                          </Text>
                        </View>
                      </View>

                      {/* Action Buttons Row: Accept, Reject, Download/Share */}
                      <View style={styles.actionsRow}>
                        <TouchableOpacity
                          activeOpacity={0.8}
                          disabled={isUserApproved}
                          onPress={() => openConfirmModal(p.id, 1)}
                          style={[
                            styles.acceptBtn,
                            isUserApproved && styles.disabledBtn,
                          ]}
                        >
                          <Feather
                            name="check"
                            size={15}
                            color={isUserApproved ? '#94A3B8' : '#FFFFFF'}
                          />
                          <Text
                            style={[
                              styles.acceptBtnText,
                              isUserApproved && styles.disabledBtnText,
                            ]}
                          >
                            {isUserApproved ? 'Accepted' : 'Accept'}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.8}
                          disabled={isUserRejected}
                          onPress={() => openConfirmModal(p.id, 2)}
                          style={[
                            styles.rejectBtn,
                            isUserRejected && styles.disabledBtn,
                          ]}
                        >
                          <Ionicons
                            name="close-circle-outline"
                            size={16}
                            color={isUserRejected ? '#94A3B8' : '#DC2626'}
                          />
                          <Text
                            style={[
                              styles.rejectBtnText,
                              isUserRejected && styles.disabledBtnText,
                            ]}
                          >
                            {isUserRejected ? 'Rejected' : 'Reject'}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          activeOpacity={0.75}
                          onPress={() => handleShareQuotation(p, paxCount)}
                          style={styles.downloadBtn}
                        >
                          <Feather name="download" size={16} color="#475569" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>

            {/* NESTED CONFIRM APPROVAL OVERLAY */}
            {confirmModalOpen && (
              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                style={styles.confirmOverlay}
              >
                <TouchableOpacity
                  activeOpacity={1}
                  style={styles.confirmBackdropTap}
                  onPress={() => {
                    if (!isUpdatingPotentialStatus) setConfirmModalOpen(false);
                  }}
                />
                <View style={styles.confirmCard}>
                  <View style={styles.confirmHeader}>
                    <Text style={styles.confirmTitle}>Confirm Approval</Text>
                  </View>

                  <View style={styles.confirmBody}>
                    <Text style={styles.confirmMessage}>
                      You are about to{' '}
                      <Text
                        style={{
                          fontWeight: '800',
                          color: actionData.statusValue === 1 ? '#16A34A' : '#DC2626',
                        }}
                      >
                        {actionData.statusValue === 1 ? 'Approve' : 'Reject'}
                      </Text>{' '}
                      the user approval status for this potential.
                    </Text>

                    <Text style={styles.commentLabel}>Comment (Optional)</Text>
                    <TextInput
                      style={styles.commentInput}
                      placeholder="E.g. Approved after reviewing discount..."
                      placeholderTextColor="#94A3B8"
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                      value={actionComment}
                      onChangeText={setActionComment}
                    />
                  </View>

                  <View style={styles.confirmFooter}>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      disabled={isUpdatingPotentialStatus}
                      onPress={() => setConfirmModalOpen(false)}
                      style={styles.cancelBtn}
                    >
                      <Text style={styles.cancelBtnText}>Cancel</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.85}
                      disabled={isUpdatingPotentialStatus}
                      onPress={confirmAndSubmitStatus}
                      style={[
                        styles.confirmSubmitBtn,
                        isUpdatingPotentialStatus && { opacity: 0.7 },
                      ]}
                    >
                      {isUpdatingPotentialStatus ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.confirmSubmitText}>Confirm & Toggle</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </KeyboardAvoidingView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalPanel: {
    backgroundColor: '#FAF7F2',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '92%',
    minHeight: '55%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: '#FFF7ED',
    borderBottomWidth: 1,
    borderBottomColor: '#FED7AA',
  },
  modalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#EA580C',
  },
  versionPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 6,
  },
  versionPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  closeBtn: {
    padding: 4,
  },
  modalBody: {
    flexGrow: 1,
  },
  modalBodyContent: {
    padding: 16,
    paddingBottom: 28,
  },

  loadingBox: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 13.5,
    color: '#EA580C',
    fontWeight: '700',
    marginTop: 10,
  },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyIconCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
  },

  // Potential Quotation Card
  potentialCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow,
    elevation: 2,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  badgePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  titleBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 10,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  itemCode: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  estAmountBox: {
    alignItems: 'flex-end',
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  estAmountLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#9A3412',
    letterSpacing: 0.4,
  },
  estAmountVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#EA580C',
    marginTop: 1,
  },

  infoCardBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    gap: 8,
  },
  kvKey: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500',
  },
  kvVal: {
    fontSize: 11.5,
    color: '#1E293B',
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },

  metaGrid: {
    flexDirection: 'row',
    backgroundColor: '#FFFBF7',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 8,
    marginBottom: 10,
    gap: 6,
  },
  metaItem: {
    flex: 1.4,
  },
  metaItemSmall: {
    flex: 0.7,
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.3,
  },
  metaVal: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },

  pricingBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 12,
  },
  pricingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F6',
  },
  pricingKey: {
    fontSize: 11.5,
    color: '#64748B',
  },
  pricingVal: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E293B',
  },

  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  acceptBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#16A34A',
    height: 38,
    borderRadius: 10,
  },
  acceptBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    height: 38,
    borderRadius: 10,
  },
  rejectBtnText: {
    color: '#DC2626',
    fontSize: 12.5,
    fontWeight: '700',
  },
  disabledBtn: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
    borderWidth: 1,
  },
  disabledBtnText: {
    color: '#94A3B8',
  },
  downloadBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Nested Confirm Approval Overlay
  confirmOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    zIndex: 50,
  },
  confirmBackdropTap: {
    ...StyleSheet.absoluteFillObject,
  },
  confirmCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    ...shadow,
    elevation: 6,
  },
  confirmHeader: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: '#F8FAFC',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  confirmTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  confirmBody: {
    padding: 18,
  },
  confirmMessage: {
    fontSize: 13.5,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 14,
  },
  commentLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  commentInput: {
    height: 88,
    borderWidth: 1,
    borderColor: '#FDBA74',
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#FFFDFB',
  },
  confirmFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: '#F8FAFC',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  confirmSubmitBtn: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: '#EA580C',
    minWidth: 125,
    alignItems: 'center',
  },
  confirmSubmitText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
