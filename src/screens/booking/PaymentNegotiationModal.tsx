// @ts-nocheck
import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../store';
import {
  fetchPaymentNegotiationList,
  updateNegotiationStatus,
  fetchNegotiationChat,
  sendNegotiationChat,
  fetchPaymentCaptures,
  createPaymentQr,
  checkPaymentQrStatus,
  closePaymentQr,
  fetchB2BWalletPaymentSources,
  payInstallmentFromWallet,
} from '../../slice/tourSlice';
import { fetchWalletBalance } from '../../slice/transactionTopupSlice';
import {
  PaySourceModal,
  PaySourceModalState,
  QrPaymentModal,
  QrSessionState,
  PaymentReceiptModal,
  EmiReceiptData,
  formatINR,
} from './PaymentExecutionModals';

const BRAND_BLUE = '#2563EB';
const BRAND_ORANGE = '#EA580C';
const BRAND_GREEN = '#15803D';

const formatDateTime = (dateStr: string) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return '';
  }
};

const parseTotalJson = (raw: any): any[] => {
  if (!raw) return [];
  let cur = raw;
  for (let i = 0; i < 3; i++) {
    if (typeof cur !== 'string') break;
    try {
      cur = JSON.parse(cur);
    } catch {
      return [];
    }
  }
  if (Array.isArray(cur)) return cur;
  if (cur && Array.isArray(cur.data)) return cur.data;
  return [];
};

const parseChatTime = (dateStr: string) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleString('en-IN', { timeStyle: 'short' });
  } catch {
    return '';
  }
};

interface PaymentNegotiationModalProps {
  visible: boolean;
  onClose: () => void;
  potential: any | null;
  selectedLead: any | null;
  onStatusUpdate?: () => void | Promise<void>;
}

export const PaymentNegotiationModal: React.FC<PaymentNegotiationModalProps> = ({
  visible,
  onClose,
  potential,
  selectedLead,
  onStatusUpdate,
}) => {
  const dispatch = useDispatch();
  const { isNegotiationListLoading } = useSelector(
    (state: RootState) => state.tour
  );

  // Timeline selection & loading states (mirroring CRM PaymentModal + PaymentMode)
  const [historyList, setHistoryList] = useState<any[]>([]);
  const [loadedRevision, setLoadedRevision] = useState<number | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Captures per revision id
  const [capturesByHistoryId, setCapturesByHistoryId] = useState<Record<number, any[]>>({});

  // Wallet & Payment source chooser states
  const [paySourceModal, setPaySourceModal] = useState<PaySourceModalState | null>(null);
  const [walletSourcesData, setWalletSourcesData] = useState<any>(null);
  const [walletSourcesLoading, setWalletSourcesLoading] = useState(false);
  const [walletSourcesError, setWalletSourcesError] = useState<string | null>(null);
  const [isPayingWallet, setIsPayingWallet] = useState(false);
  const [payingCreditId, setPayingCreditId] = useState<number | null>(null);

  // Razorpay QR states
  const [qrSession, setQrSession] = useState<QrSessionState | null>(null);
  const [qrSecondsLeft, setQrSecondsLeft] = useState<number>(0);
  const [isCheckingQr, setIsCheckingQr] = useState(false);

  // Full payment receipt modal state
  const [selectedReceiptModal, setSelectedReceiptModal] = useState<EmiReceiptData | null>(null);

  // Negotiation Chat ("Discuss Pricing") states
  const [chatNegotiation, setChatNegotiation] = useState<any | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const chatScrollRef = useRef<ScrollView | null>(null);

  const totalEstAmount = useMemo(
    () => Number(potential?.pEstAmt || potential?.pPrice || 0),
    [potential]
  );

  const resolvedLeadId =
    selectedLead?.id || potential?.pLId || potential?.crmLeadId || null;

  // Load captures for all CRM-approved revisions (matching PaymentMode.tsx loadAllCaptures)
  const loadCapturesForList = useCallback(
    async (list: any[]) => {
      if (!list || list.length === 0) {
        setCapturesByHistoryId({});
        return;
      }
      const capturesMap: Record<number, any[]> = {};
      await Promise.all(
        list.map(async (hist: any) => {
          if (Number(hist.crmAgreementStatus) === 1 && hist.id) {
            try {
              const data = await dispatch(fetchPaymentCaptures(hist.id) as any).unwrap();
              capturesMap[hist.id] = Array.isArray(data) ? data : [];
            } catch {
              capturesMap[hist.id] = [];
            }
          }
        })
      );
      setCapturesByHistoryId(capturesMap);
    },
    [dispatch]
  );

  const loadNegotiationHistory = useCallback(async () => {
    if (!potential?.id) return;
    try {
      const data = await dispatch(fetchPaymentNegotiationList(potential.id) as any).unwrap();
      const list = Array.isArray(data) ? data : [];
      setHistoryList(list);
      if (list.length > 0) {
        const approvedIndex = list.findIndex(
          (h: any) =>
            Number(h.userAgreementStatus) === 1 && Number(h.crmAgreementStatus) === 1
        );
        const revIdx = approvedIndex !== -1 ? approvedIndex : list.length - 1;
        setLoadedRevision(revIdx + 1);
      } else {
        setLoadedRevision(null);
      }
      await loadCapturesForList(list);
    } catch {
      setHistoryList([]);
    }
  }, [dispatch, potential?.id, loadCapturesForList]);

  useEffect(() => {
    if (visible && potential) {
      setHistoryList([]);
      setCapturesByHistoryId({});
      setLoadedRevision(null);
      loadNegotiationHistory();
    } else if (!visible) {
      setHistoryList([]);
      setLoadedRevision(null);
      setCapturesByHistoryId({});
      setPaySourceModal(null);
      setQrSession(null);
      setSelectedReceiptModal(null);
      setChatNegotiation(null);
    }
  }, [visible, potential, loadNegotiationHistory]);

  // Wallet sources loader
  const loadWalletSources = useCallback(async () => {
    setWalletSourcesLoading(true);
    setWalletSourcesError(null);
    try {
      const data = await dispatch(fetchB2BWalletPaymentSources() as any).unwrap();
      setWalletSourcesData(data);
    } catch (err: any) {
      setWalletSourcesError(String(err || 'Failed to load wallet balance details.'));
    } finally {
      setWalletSourcesLoading(false);
    }
  }, [dispatch]);

  const openPayMethodChoice = (nogatiationId: number, emi: any) => {
    setPaySourceModal({ nogatiationId, emi, step: 'choose' });
    loadWalletSources();
  };

  const handlePayFromWalletCredit = async (walletCreditId: number) => {
    if (!paySourceModal || isPayingWallet) return;
    setIsPayingWallet(true);
    setPayingCreditId(walletCreditId);
    try {
      await dispatch(
        payInstallmentFromWallet({
          nogatiationId: paySourceModal.nogatiationId,
          instalment_id: paySourceModal.emi.installmentNumber,
          wallet_credit_id: walletCreditId,
        }) as any
      ).unwrap();
      const paidEmiNum = paySourceModal.emi?.installmentNumber;
      const paidAmt = paySourceModal.emi?.amount;
      setPaySourceModal(null);
      await loadCapturesForList(historyList);
      if (onStatusUpdate) await onStatusUpdate();
      dispatch(fetchWalletBalance() as any);
      Alert.alert(
        'Payment Successful',
        `Installment #${paidEmiNum} (₹${formatINR(paidAmt)}) paid successfully from Wallet!`
      );
    } catch (err: any) {
      Alert.alert('Notice', String(err || 'Failed to pay from wallet.'));
    } finally {
      setIsPayingWallet(false);
      setPayingCreditId(null);
    }
  };

  // Razorpay QR Flow
  const handleInitiateRazorpayQr = async (nogatiationId: number, emi: any) => {
    const emiAmount = Number(emi?.amount || 0);
    if (emiAmount <= 0) {
      Alert.alert('Notice', 'Installment amount must be greater than ₹0.00 to pay.');
      return;
    }

    setQrSession({
      emi,
      nogatiationId,
      amount: emiAmount,
      status: 'creating',
    });

    try {
      const qrData = await dispatch(
        createPaymentQr({
          nogatiationId,
          instalment_id: emi.installmentNumber,
        }) as any
      ).unwrap();

      setQrSession({
        emi,
        nogatiationId,
        qrId: qrData.qrId,
        imageUrl: qrData.imageUrl,
        amount: Number(qrData.amount || emiAmount),
        closeBy: qrData.closeBy,
        status: 'active',
      });
    } catch (err: any) {
      setQrSession({
        emi,
        nogatiationId,
        amount: emiAmount,
        status: 'error',
        errorMessage: String(err || 'Failed to generate Razorpay QR code.'),
      });
    }
  };

  const verifyQrStatusOnce = useCallback(
    async (qrIdToCheck: string) => {
      if (!qrIdToCheck || isCheckingQr) return;
      setIsCheckingQr(true);
      try {
        const res = await dispatch(checkPaymentQrStatus(qrIdToCheck) as any).unwrap();
        if (res?.paid) {
          setQrSession((prev) =>
            prev && prev.qrId === qrIdToCheck
              ? {
                  ...prev,
                  status: 'paid',
                  paymentId: res.paymentId || res.capture?.rezorpay_id,
                }
              : prev
          );
          await loadCapturesForList(historyList);
          if (onStatusUpdate) await onStatusUpdate();
          dispatch(fetchWalletBalance() as any);
        } else if (res?.status === 'closed') {
          setQrSession((prev) =>
            prev && prev.qrId === qrIdToCheck ? { ...prev, status: 'closed' } : prev
          );
        }
      } catch {
        // silent poll failure
      } finally {
        setIsCheckingQr(false);
      }
    },
    [dispatch, isCheckingQr, loadCapturesForList, historyList, onStatusUpdate]
  );

  const handleCloseQrModal = async () => {
    const activeQrId = qrSession?.qrId;
    const currentStatus = qrSession?.status;

    if (activeQrId && currentStatus === 'active') {
      setIsCheckingQr(true);
      try {
        const res = await dispatch(closePaymentQr(activeQrId) as any).unwrap();
        if (res?.paid) {
          setQrSession((prev) =>
            prev
              ? {
                  ...prev,
                  status: 'paid',
                  paymentId: res.paymentId || res.capture?.rezorpay_id,
                }
              : prev
          );
          await loadCapturesForList(historyList);
          if (onStatusUpdate) await onStatusUpdate();
          return;
        }
      } catch {
        // ignore close error
      } finally {
        setIsCheckingQr(false);
      }
    }
    setQrSession(null);
  };

  // Poll Razorpay QR payment status every 3s while active
  useEffect(() => {
    if (!qrSession || qrSession.status !== 'active' || !qrSession.qrId) return;
    const targetQrId = qrSession.qrId;
    const pollInterval = setInterval(() => {
      verifyQrStatusOnce(targetQrId);
    }, 3000);
    return () => clearInterval(pollInterval);
  }, [qrSession?.qrId, qrSession?.status, verifyQrStatusOnce]);

  // Countdown timer for QR expiry
  useEffect(() => {
    if (!qrSession || qrSession.status !== 'active' || !qrSession.closeBy) {
      setQrSecondsLeft(0);
      return;
    }
    const updateTimer = () => {
      const diff = Math.max(0, Math.floor(Number(qrSession.closeBy) - Date.now() / 1000));
      setQrSecondsLeft(diff);
    };
    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [qrSession?.qrId, qrSession?.status, qrSession?.closeBy]);

  // Auto-close QR modal shortly after payment success
  useEffect(() => {
    if (qrSession?.status !== 'paid') return;
    const t = setTimeout(() => {
      setQrSession(null);
    }, 2000);
    return () => clearTimeout(t);
  }, [qrSession?.status]);

  // Front-facing User Approve action (exact parity with CRM PaymentMode.tsx line 368)
  const handleUserApprove = async (id: number) => {
    setIsUpdatingStatus(true);
    try {
      await dispatch(
        updateNegotiationStatus({ id, payload: { type: 'user', status: 1 } }) as any
      ).unwrap();
      await loadNegotiationHistory();
      if (onStatusUpdate) await onStatusUpdate();
    } catch (error: any) {
      Alert.alert('Notice', String(error || 'Failed to approve negotiation.'));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Negotiation Chat ("Discuss Pricing")
  const loadChat = useCallback(
    async (negotiationId: number) => {
      setIsChatLoading(true);
      try {
        const data = await dispatch(fetchNegotiationChat(negotiationId) as any).unwrap();
        setChatMessages(Array.isArray(data) ? data : []);
      } catch {
        setChatMessages([]);
      } finally {
        setIsChatLoading(false);
      }
    },
    [dispatch]
  );

  const openNegotiationChat = async (historyItem: any, revNumber: number) => {
    setChatNegotiation({ ...historyItem, revNumber });
    setChatMessages([]);
    setChatInput('');
    await loadChat(historyItem.id);
  };

  const handleSendMessage = async () => {
    if (!chatNegotiation?.id || !chatInput.trim() || isSendingChat) return;
    setIsSendingChat(true);
    try {
      await dispatch(
        sendNegotiationChat({
          crmLeadPaymentNegotiationsId: chatNegotiation.id,
          chatJson: { chat: 'user', comment: chatInput.trim() },
          status: 1,
        }) as any
      ).unwrap();
      setChatInput('');
      await loadChat(chatNegotiation.id);
    } catch (err: any) {
      Alert.alert('Error', String(err || 'Failed to send message'));
    } finally {
      setIsSendingChat(false);
    }
  };

  const isAnyApproved = useMemo(
    () =>
      historyList.some(
        (h: any) =>
          Number(h.userAgreementStatus) === 1 && Number(h.crmAgreementStatus) === 1
      ),
    [historyList]
  );
  const reversedHistory = useMemo(() => [...historyList].reverse(), [historyList]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header matching CRM PaymentModal */}
          <View style={styles.header}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={styles.headerTitleRow}>
                <Feather name="credit-card" size={18} color={BRAND_BLUE} />
                <Text style={styles.headerTitle}>Manage Payment Negotiations</Text>
              </View>
              {potential ? (
                <Text style={styles.headerSub} numberOfLines={1}>
                  Potential ID: #{potential.pId || '-'}  |  Est. Amount: ₹
                  {formatINR(totalEstAmount)}
                </Text>
              ) : null}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close-circle-outline" size={26} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Timeline Sticky Bar matching CRM PaymentMode */}
          <View style={styles.timelineTopBar}>
            <View style={styles.timelineHeadingWrap}>
              <View style={styles.blueAccentBar} />
              <Text style={styles.timelineHeading}>PAYMENT NEGOTIATION TIMELINE</Text>
            </View>
            <TouchableOpacity
              onPress={loadNegotiationHistory}
              disabled={isNegotiationListLoading}
              style={styles.reloadBtn}
            >
              <Feather name="refresh-cw" size={12} color={BRAND_BLUE} />
              <Text style={styles.reloadBtnText}>Reload</Text>
            </TouchableOpacity>
          </View>

          {/* Direct Timeline Body (No tabs burying Approve/Pay buttons!) */}
          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            showsVerticalScrollIndicator={false}
          >
            {isNegotiationListLoading && historyList.length === 0 ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="large" color={BRAND_BLUE} />
                <Text style={styles.centerText}>Loading negotiation timeline...</Text>
              </View>
            ) : historyList.length === 0 ? (
              <View style={styles.emptyBox}>
                <View style={styles.emptyIconCircle}>
                  <Feather name="clock" size={28} color={BRAND_BLUE} />
                </View>
                <Text style={styles.emptyTitle}>No Negotiation Revisions Yet</Text>
                <Text style={styles.emptySub}>
                  Payment negotiation schedules proposed by Admin will appear here for
                  your approval and payment.
                </Text>
              </View>
            ) : (
              reversedHistory.map((historyItem: any, rIdx: number) => {
                const idx = historyList.length - 1 - rIdx;
                const revNumber = idx + 1;
                const parsedSchedule = parseTotalJson(historyItem.totalJson);
                const isFull = Number(historyItem.paymentType) === 1;
                const isActive = Number(loadedRevision) === revNumber;
                const bothApproved =
                  Number(historyItem.userAgreementStatus) === 1 &&
                  Number(historyItem.crmAgreementStatus) === 1;
                const histCaptures = capturesByHistoryId[historyItem.id] || [];

                return (
                  <TouchableOpacity
                    key={historyItem.id || idx}
                    activeOpacity={0.95}
                    onPress={() => setLoadedRevision(revNumber)}
                    style={[
                      styles.revCard,
                      isActive && styles.revCardLoaded,
                      bothApproved && styles.revCardApproved,
                    ]}
                  >
                    {/* Card Header Row */}
                    <View style={styles.revHeaderRow}>
                      <View style={styles.revTitleBadges}>
                        <Text style={styles.revTitle}>Revision {revNumber}</Text>
                        {isActive ? (
                          <View style={styles.loadedPill}>
                            <Text style={styles.loadedPillText}>LOADED</Text>
                          </View>
                        ) : null}
                        <View style={styles.typePill}>
                          <Text style={styles.typePillText}>
                            {isFull ? 'FULL PAYMENT' : 'INSTALLMENT'}
                          </Text>
                        </View>
                      </View>
                      {historyItem.createdAt || historyItem.created_at ? (
                        <Text style={styles.revTimestamp}>
                          {formatDateTime(historyItem.createdAt || historyItem.created_at)}
                        </Text>
                      ) : null}
                    </View>

                    {/* Total Value Row */}
                    <View style={styles.totalValRow}>
                      <Text style={styles.totalValLabel}>TOTAL VALUE:</Text>
                      <Text style={styles.totalValAmount}>
                        ₹{formatINR(historyItem.totalAmount)}
                      </Text>
                    </View>

                    {/* Installment / Schedule List with Pay + Receipt actions */}
                    {parsedSchedule.length > 0 ? (
                      <View style={styles.emiList}>
                        {parsedSchedule.map((emi: any, eIdx: number, arr: any[]) => {
                          const emiNum = Number(emi.installmentNumber || eIdx + 1);
                          const paidCapture = histCaptures.find(
                            (c: any) => Number(c.instalment_id) === emiNum
                          );
                          const isPaid = Boolean(paidCapture);
                          const isAdvancePaid =
                            isPaid &&
                            (Number(paidCapture?.total_ammount || 0) === 0 ||
                              Number(emi.amount || 0) === 0);
                          const hasPaidAmount = Boolean(
                            isPaid && Number(paidCapture?.total_ammount || 0) > 0
                          );
                          const isReceiptApproved = Boolean(
                            hasPaidAmount && Number(paidCapture?.receipt_approve || 0) === 1
                          );
                          const isPreviousPaid =
                            eIdx === 0 ||
                            histCaptures.some(
                              (c: any) =>
                                Number(c.instalment_id) ===
                                Number(arr[eIdx - 1].installmentNumber || eIdx)
                            );
                          const receiptData: EmiReceiptData | null = isPaid
                            ? {
                                capture: paidCapture,
                                emi,
                                historyItem,
                                leadId: resolvedLeadId,
                                leadDetails: selectedLead,
                                potentialDetails: potential,
                                revisionNumber: revNumber,
                              }
                            : null;

                          const handlePayPress = () => {
                            if (isPaid) return;
                            if (!bothApproved) {
                              Alert.alert(
                                'Approval Required',
                                'Both User and Admin must approve this negotiation before making a payment.'
                              );
                              return;
                            }
                            if (!isPreviousPaid) {
                              const prevNum =
                                arr[eIdx - 1]?.installmentNumber || eIdx;
                              Alert.alert(
                                'Sequential Payment',
                                `Please pay Installment ${prevNum} first.`
                              );
                              return;
                            }
                            openPayMethodChoice(historyItem.id, {
                              ...emi,
                              installmentNumber: emiNum,
                            });
                          };

                          return (
                            <View
                              key={eIdx}
                              style={[
                                styles.emiChip,
                                isPaid
                                  ? isAdvancePaid
                                    ? styles.emiChipCredit
                                    : styles.emiChipPaid
                                  : styles.emiChipDefault,
                              ]}
                            >
                              <View style={styles.emiTopRow}>
                                <View
                                  style={[
                                    styles.emiNumCircle,
                                    isPaid
                                      ? isAdvancePaid
                                        ? styles.emiCircleCredit
                                        : styles.emiCirclePaid
                                      : styles.emiCircleDefault,
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.emiNumText,
                                      isPaid && { color: '#FFFFFF' },
                                    ]}
                                  >
                                    {isPaid ? '✓' : emiNum}
                                  </Text>
                                </View>

                                <View style={{ flex: 1 }}>
                                  <Text
                                    style={[
                                      styles.emiDateText,
                                      isAdvancePaid
                                        ? { color: '#B45309' }
                                        : isPaid
                                          ? { color: '#059669' }
                                          : null,
                                    ]}
                                  >
                                    {isPaid
                                      ? `${
                                          isAdvancePaid ? 'CREDIT PROCESS' : 'PAID'
                                        } (${emi.tentativeDate || '-'})`
                                      : emi.tentativeDate || '-'}
                                  </Text>
                                  <Text
                                    style={[
                                      styles.emiAmountText,
                                      isPaid && { color: '#047857' },
                                    ]}
                                  >
                                    ₹{formatINR(emi.amount)}
                                  </Text>
                                  {emi.extrapay ? (
                                    <Text style={styles.extraPayText}>
                                      + ₹{formatINR(emi.extrapay)} ({emi.cause || 'Extra'})
                                    </Text>
                                  ) : null}
                                </View>

                                {bothApproved ? (
                                  isPaid ? (
                                    <View
                                      style={[
                                        styles.paidStatusPill,
                                        isAdvancePaid
                                          ? styles.creditPillBg
                                          : styles.paidPillBg,
                                      ]}
                                    >
                                      <Text
                                        style={[
                                          styles.paidStatusPillText,
                                          isAdvancePaid
                                            ? { color: '#92400E' }
                                            : { color: '#047857' },
                                        ]}
                                      >
                                        {isAdvancePaid ? 'Credit Process' : 'Paid'}
                                      </Text>
                                    </View>
                                  ) : (
                                    <TouchableOpacity
                                      onPress={handlePayPress}
                                      style={[
                                        styles.payBtn,
                                        !isPreviousPaid && styles.payBtnMuted,
                                      ]}
                                    >
                                      <Text
                                        style={[
                                          styles.payBtnText,
                                          !isPreviousPaid && { color: '#64748B' },
                                        ]}
                                      >
                                        Pay
                                      </Text>
                                    </TouchableOpacity>
                                  )
                                ) : null}
                              </View>

                              {/* Paid receipt button OR pending approval label */}
                              {isPaid && hasPaidAmount && isReceiptApproved && receiptData ? (
                                <TouchableOpacity
                                  onPress={() => setSelectedReceiptModal(receiptData)}
                                  style={styles.viewReceiptRow}
                                >
                                  <Feather name="file-text" size={12} color={BRAND_ORANGE} />
                                  <Text style={styles.viewReceiptText}>View Receipt</Text>
                                </TouchableOpacity>
                              ) : isPaid && hasPaidAmount && !isReceiptApproved ? (
                                <View style={styles.awaitingReceiptRow}>
                                  <Text style={styles.awaitingReceiptText}>
                                    Awaiting Admin Receipt Approval
                                  </Text>
                                </View>
                              ) : null}
                            </View>
                          );
                        })}
                      </View>
                    ) : null}

                    {/* Footer Status & Front-facing Approve + Discuss Buttons */}
                    <View style={styles.cardFooter}>
                      <View style={styles.badgesWrap}>
                        <View style={styles.badgePair}>
                          <Text style={styles.badgePrefix}>USER:</Text>
                          {Number(historyItem.userAgreementStatus) === 1 ? (
                            <View style={[styles.badgeChip, styles.badgeApprovedGreen]}>
                              <Text style={styles.badgeApprovedGreenText}>Approved</Text>
                            </View>
                          ) : Number(historyItem.userAgreementStatus) === 2 ? (
                            <View style={[styles.badgeChip, styles.badgeRejected]}>
                              <Text style={styles.badgeRejectedText}>Rejected</Text>
                            </View>
                          ) : (
                            <View style={[styles.badgeChip, styles.badgePending]}>
                              <Text style={styles.badgePendingText}>Pending</Text>
                            </View>
                          )}
                        </View>

                        <View style={styles.badgePair}>
                          <Text style={styles.badgePrefix}>ADMIN:</Text>
                          {Number(historyItem.crmAgreementStatus) === 1 ? (
                            <View style={[styles.badgeChip, styles.badgeApprovedBlue]}>
                              <Text style={styles.badgeApprovedBlueText}>Approved</Text>
                            </View>
                          ) : (
                            <View style={[styles.badgeChip, styles.badgePending]}>
                              <Text style={styles.badgePendingText}>Pending</Text>
                            </View>
                          )}
                        </View>
                      </View>

                      <View style={styles.footerActions}>
                        {/* Front-facing User Approve button matching CRM PaymentMode.tsx */}
                        {!isAnyApproved && Number(historyItem.userAgreementStatus) === 0 ? (
                          <TouchableOpacity
                            disabled={isUpdatingStatus}
                            onPress={() => handleUserApprove(historyItem.id)}
                            style={[
                              styles.approveBtn,
                              isUpdatingStatus && { opacity: 0.55 },
                            ]}
                          >
                            {isUpdatingStatus ? (
                              <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                              <Feather name="check" size={13} color="#FFFFFF" />
                            )}
                            <Text style={styles.approveBtnText}>Approve</Text>
                          </TouchableOpacity>
                        ) : null}

                        <TouchableOpacity
                          onPress={() => openNegotiationChat(historyItem, revNumber)}
                          style={styles.discussBtn}
                        >
                          <Ionicons
                            name="chatbubble-ellipses-outline"
                            size={14}
                            color={BRAND_BLUE}
                          />
                          <Text style={styles.discussBtnText}>Discuss</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Captured Payments Section */}
                    {histCaptures.length > 0 ? (
                      <View style={styles.capturesSection}>
                        <Text style={styles.capturesTitle}>CAPTURED PAYMENTS</Text>
                        <View style={{ gap: 8 }}>
                          {histCaptures.map((capture: any, cIdx: number) => {
                            const matchedEmi = parsedSchedule.find(
                              (e: any) =>
                                Number(e.installmentNumber) === Number(capture.instalment_id)
                            );
                            const tentativeDate = matchedEmi?.tentativeDate || 'N/A';
                            const capAmt = Number(capture.total_ammount || 0);
                            const capReceiptApproved = Number(capture.receipt_approve || 0) === 1;

                            return (
                              <View key={capture.id || cIdx} style={styles.captureRow}>
                                <View style={styles.captureLeft}>
                                  <View style={styles.captureInstCircle}>
                                    <Text style={styles.captureInstText}>
                                      {capture.instalment_id}
                                    </Text>
                                  </View>
                                  <View style={{ flex: 1 }}>
                                    <Text style={styles.captureDateText}>
                                      Captured:{' '}
                                      {formatDateTime(
                                        capture.created_at ||
                                          capture.createdAt ||
                                          capture.payment_date
                                      )}
                                    </Text>
                                    <Text style={styles.captureRefText}>
                                      Tentative Date: {tentativeDate}
                                      {capture.rezorpay_id ? ` • Ref: ${capture.rezorpay_id}` : ''}
                                    </Text>
                                  </View>
                                </View>

                                <View style={styles.captureBadgesRow}>
                                  {capAmt > 0 && capReceiptApproved ? (
                                    <TouchableOpacity
                                      onPress={() =>
                                        setSelectedReceiptModal({
                                          capture,
                                          emi: matchedEmi || {
                                            installmentNumber: capture.instalment_id,
                                            tentativeDate,
                                            amount: capture.total_ammount,
                                          },
                                          historyItem,
                                          leadId: resolvedLeadId,
                                          leadDetails: selectedLead,
                                          potentialDetails: potential,
                                          revisionNumber: revNumber,
                                        })
                                      }
                                      style={styles.captureReceiptBtn}
                                    >
                                      <Text style={styles.captureReceiptBtnText}>Receipt</Text>
                                    </TouchableOpacity>
                                  ) : null}

                                  {capAmt === 0 ? (
                                    <View style={styles.capBadgeAmber}>
                                      <Text style={styles.capBadgeAmberText}>CREDIT PROCESS</Text>
                                    </View>
                                  ) : null}

                                  <Text style={styles.captureAmtText}>
                                    ₹{formatINR(capture.total_ammount)}
                                  </Text>

                                  {capAmt > 0 ? (
                                    capReceiptApproved ? (
                                      <View style={styles.capBadgeGreen}>
                                        <Text style={styles.capBadgeGreenText}>
                                          RECEIPT APPROVED
                                        </Text>
                                      </View>
                                    ) : (
                                      <View style={styles.capBadgeAmber}>
                                        <Text style={styles.capBadgeAmberText}>
                                          RECEIPT PENDING
                                        </Text>
                                      </View>
                                    )
                                  ) : null}

                                  {Number(capture.confirm_by_admin) === 1 ? (
                                    <View style={styles.capBadgeGreen}>
                                      <Text style={styles.capBadgeGreenText}>ACCEPTED</Text>
                                    </View>
                                  ) : (
                                    <View style={styles.capBadgeSlate}>
                                      <Text style={styles.capBadgeSlateText}>PENDING APPROVAL</Text>
                                    </View>
                                  )}
                                </View>
                              </View>
                            );
                          })}
                        </View>
                      </View>
                    ) : null}
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>

      {/* Wallet & Payment Source Choice Modal */}
      <PaySourceModal
        paySourceModal={paySourceModal}
        setPaySourceModal={setPaySourceModal}
        walletSourcesData={walletSourcesData}
        walletSourcesLoading={walletSourcesLoading}
        walletSourcesError={walletSourcesError}
        isPayingWallet={isPayingWallet}
        payingCreditId={payingCreditId}
        leadDetails={selectedLead}
        onPayFromWalletCredit={handlePayFromWalletCredit}
        onInitiateRazorpayQr={handleInitiateRazorpayQr}
      />

      {/* Razorpay QR Payment Modal */}
      <QrPaymentModal
        qrSession={qrSession}
        qrSecondsLeft={qrSecondsLeft}
        isCheckingQr={isCheckingQr}
        onCloseQr={handleCloseQrModal}
        onDismissQr={() => setQrSession(null)}
        onRetryQr={handleInitiateRazorpayQr}
        onVerifyQr={verifyQrStatusOnce}
      />

      {/* Customer Payment Receipt Modal */}
      <PaymentReceiptModal
        data={selectedReceiptModal}
        onClose={() => setSelectedReceiptModal(null)}
      />

      {/* Discuss Pricing Chat Modal (exact CRM payload: { chat: 'user', comment }) */}
      <Modal
        visible={!!chatNegotiation}
        transparent
        animationType="slide"
        onRequestClose={() => setChatNegotiation(null)}
      >
        <View style={styles.overlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.chatSheet}
          >
            <View style={styles.header}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={styles.chatIconCircle}>
                  <Ionicons name="chatbubble-ellipses" size={16} color={BRAND_BLUE} />
                </View>
                <View>
                  <Text style={styles.headerTitle}>Discuss Pricing</Text>
                  <Text style={styles.headerSub}>
                    With SST Admin · Revision #{chatNegotiation?.revNumber}
                  </Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <TouchableOpacity
                  onPress={() =>
                    chatNegotiation?.id && loadChat(chatNegotiation.id)
                  }
                  style={styles.closeBtn}
                >
                  <Feather name="refresh-cw" size={16} color="#64748B" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setChatNegotiation(null)}
                  style={styles.closeBtn}
                >
                  <Ionicons name="close-circle-outline" size={26} color="#64748B" />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView
              ref={chatScrollRef}
              style={styles.chatScroll}
              contentContainerStyle={{ padding: 14, gap: 10 }}
              onContentSizeChange={() =>
                chatScrollRef.current?.scrollToEnd({ animated: true })
              }
              showsVerticalScrollIndicator={false}
            >
              {isChatLoading ? (
                <ActivityIndicator
                  size="small"
                  color={BRAND_BLUE}
                  style={{ marginTop: 30 }}
                />
              ) : chatMessages.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={28}
                    color="#94A3B8"
                  />
                  <Text style={styles.emptySub}>No discussion yet</Text>
                </View>
              ) : (
                chatMessages.map((msg: any, mIdx: number) => {
                  const senderRole = String(msg.chat || msg.sender || '').toLowerCase();
                  const isMine = senderRole === 'user' || senderRole === 'partner';
                  const textBody = msg.comment || msg.message || msg.text || '';
                  const msgTime = msg.createdAt || msg.created_at;

                  return (
                    <View
                      key={mIdx}
                      style={[
                        styles.chatBubbleWrap,
                        isMine ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' },
                      ]}
                    >
                      <View
                        style={[
                          styles.chatBubble,
                          isMine ? styles.chatBubbleMine : styles.chatBubbleOther,
                        ]}
                      >
                        <Text
                          style={[
                            styles.chatMsgText,
                            isMine && { color: '#FFFFFF' },
                          ]}
                        >
                          {textBody}
                        </Text>
                      </View>
                      {msgTime ? (
                        <Text style={styles.chatTime}>{parseChatTime(msgTime)}</Text>
                      ) : null}
                    </View>
                  );
                })
              )}
            </ScrollView>

            <View style={styles.chatInputBar}>
              <TextInput
                style={styles.chatInput}
                placeholder="Write a message..."
                placeholderTextColor="#94A3B8"
                value={chatInput}
                onChangeText={setChatInput}
                onSubmitEditing={handleSendMessage}
                returnKeyType="send"
              />
              <TouchableOpacity
                disabled={isSendingChat || !chatInput.trim()}
                onPress={handleSendMessage}
                style={[
                  styles.chatSendBtn,
                  (!chatInput.trim() || isSendingChat) && { opacity: 0.5 },
                ]}
              >
                {isSendingChat ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="send" size={16} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '92%',
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  timelineTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  timelineHeadingWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  blueAccentBar: {
    width: 3,
    height: 16,
    backgroundColor: BRAND_BLUE,
    borderRadius: 2,
  },
  timelineHeading: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
    letterSpacing: 0.4,
  },
  reloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },
  reloadBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: BRAND_BLUE,
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    padding: 14,
    paddingBottom: 32,
    gap: 14,
  },
  centerBox: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 10,
  },
  centerText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  emptyIconCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  emptySub: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  revCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  revCardLoaded: {
    borderColor: BRAND_BLUE,
    shadowColor: BRAND_BLUE,
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  revCardApproved: {
    borderColor: BRAND_BLUE,
  },
  revHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  revTitleBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  revTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  loadedPill: {
    backgroundColor: BRAND_BLUE,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  loadedPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  typePill: {
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 5,
  },
  typePillText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#7E22CE',
    letterSpacing: 0.3,
  },
  revTimestamp: {
    fontSize: 10,
    color: '#94A3B8',
    fontWeight: '600',
  },
  totalValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  totalValLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  totalValAmount: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
  },
  emiList: {
    gap: 8,
  },
  emiChip: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    gap: 6,
  },
  emiChipDefault: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  emiChipPaid: {
    backgroundColor: '#ECFDF5',
    borderColor: '#6EE7B7',
  },
  emiChipCredit: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  emiTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  emiNumCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emiCircleDefault: {
    backgroundColor: '#FFFFFF',
    borderColor: '#CBD5E1',
  },
  emiCirclePaid: {
    backgroundColor: '#10B981',
    borderColor: '#059669',
  },
  emiCircleCredit: {
    backgroundColor: '#F59E0B',
    borderColor: '#D97706',
  },
  emiNumText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
  },
  emiDateText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  emiAmountText: {
    fontSize: 13,
    fontWeight: '800',
    color: BRAND_BLUE,
    marginTop: 1,
  },
  extraPayText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#D97706',
    marginTop: 2,
  },
  payBtn: {
    backgroundColor: BRAND_BLUE,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 7,
  },
  payBtnMuted: {
    backgroundColor: '#E2E8F0',
  },
  payBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  paidStatusPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  paidPillBg: {
    backgroundColor: '#D1FAE5',
  },
  creditPillBg: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  paidStatusPillText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  viewReceiptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 2,
  },
  viewReceiptText: {
    fontSize: 10,
    fontWeight: '800',
    color: BRAND_ORANGE,
  },
  awaitingReceiptRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(16,185,129,0.2)',
    paddingTop: 5,
  },
  awaitingReceiptText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#B45309',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  badgesWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  badgePair: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  badgePrefix: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A3B8',
  },
  badgeChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  badgeApprovedGreen: {
    backgroundColor: '#DCFCE7',
  },
  badgeApprovedGreenText: {
    fontSize: 10,
    fontWeight: '800',
    color: BRAND_GREEN,
  },
  badgeApprovedBlue: {
    backgroundColor: '#DBEAFE',
  },
  badgeApprovedBlueText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  badgeRejected: {
    backgroundColor: '#FEE2E2',
  },
  badgeRejectedText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B91C1C',
  },
  badgePending: {
    backgroundColor: '#FEF3C7',
  },
  badgePendingText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  approveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 7,
  },
  approveBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  discussBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 7,
  },
  discussBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: BRAND_BLUE,
  },
  capturesSection: {
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 8,
  },
  capturesTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.6,
  },
  captureRow: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#D1FAE5',
    borderRadius: 10,
    padding: 10,
    gap: 8,
  },
  captureLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  captureInstCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureInstText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
  },
  captureDateText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  captureRefText: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  captureBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  captureReceiptBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  captureReceiptBtnText: {
    fontSize: 10,
    fontWeight: '800',
    color: BRAND_ORANGE,
  },
  captureAmtText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#047857',
  },
  capBadgeGreen: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  capBadgeGreenText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#047857',
  },
  capBadgeAmber: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  capBadgeAmberText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#B45309',
  },
  capBadgeSlate: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  capBadgeSlateText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#475569',
  },
  chatSheet: {
    height: '78%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  chatIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatScroll: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  chatBubbleWrap: {
    width: '100%',
  },
  chatBubble: {
    maxWidth: '82%',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 14,
  },
  chatBubbleMine: {
    backgroundColor: BRAND_BLUE,
    borderTopRightRadius: 3,
  },
  chatBubbleOther: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderTopLeftRadius: 3,
  },
  chatMsgText: {
    fontSize: 13,
    color: '#1E293B',
    lineHeight: 19,
  },
  chatTime: {
    fontSize: 9,
    fontWeight: '600',
    color: '#94A3B8',
    marginTop: 3,
    paddingHorizontal: 4,
  },
  chatInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  chatInput: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
  },
  chatSendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: BRAND_BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
