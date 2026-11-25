// @ts-nocheck
import React, { useEffect, useState, useCallback, useMemo } from 'react';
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
import { Calendar } from 'react-native-calendars';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../store';
import {
  fetchPaymentTypes,
  fetchPaymentNegotiationList,
  savePaymentNegotiation,
  updateNegotiationStatus,
  deletePaymentNegotiation,
  fetchNegotiationChat,
  sendNegotiationChat,
} from '../../slice/tourSlice';

const BRAND_ORANGE = '#EA580C';
const BRAND_BLUE = '#2563EB';
const BRAND_GREEN = '#16A34A';
const BRAND_RED = '#DC2626';

const formatINR = (val: any) => {
  const num = Number(val);
  if (isNaN(num)) return '0';
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 !== 0 ? 2 : 0,
    maximumFractionDigits: 2,
  });
};

const getTodayStr = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatDisplayDate = (dateStr: string) => {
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

const formatDateTime = (dateStr: string) => {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    const hrs = d.getHours();
    const mins = String(d.getMinutes()).padStart(2, '0');
    const ampm = hrs >= 12 ? 'PM' : 'AM';
    const h12 = hrs % 12 || 12;
    return `${String(d.getDate()).padStart(2, '0')} ${months[d.getMonth()]}, ${d.getFullYear()} · ${h12}:${mins} ${ampm}`;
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

const getAgreementMeta = (val: any) => {
  const n = Number(val);
  if (n === 1) return { label: 'Approved', bg: '#DCFCE7', text: '#15803D', border: '#BBF7D0' };
  if (n === 2) return { label: 'Negotiating', bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' };
  if (n === 3) return { label: 'Paid', bg: '#DBEAFE', text: '#1D4ED8', border: '#BFDBFE' };
  return { label: 'Pending', bg: '#F1F5F9', text: '#475569', border: '#E2E8F0' };
};

interface PaymentNegotiationModalProps {
  visible: boolean;
  onClose: () => void;
  potential: any;
  selectedLead?: any;
}

export const PaymentNegotiationModal: React.FC<PaymentNegotiationModalProps> = ({
  visible,
  onClose,
  potential,
  selectedLead,
}) => {
  const dispatch = useDispatch();
  const {
    negotiationList,
    isNegotiationListLoading,
    paymentTypes,
    isUpdatingNegotiationStatus,
  } = useSelector((state: RootState) => state.tour);
  const authUser = useSelector(
    (state: RootState) => (state.auth as any)?.user || (state.info as any)?.userInfo || {}
  );

  // Active tab: 'form' | 'timeline'
  const [activeTab, setActiveTab] = useState<'form' | 'timeline'>('form');

  // Form states (exact parity with web PaymentModal)
  const [paymentModeValue, setPaymentModeValue] = useState<number | ''>('');
  const [paymentTentative, setPaymentTentative] = useState<string>('');
  const [numberOfInstallments, setNumberOfInstallments] = useState<string>('2');
  const [installmentDates, setInstallmentDates] = useState<string[]>([]);
  const [installmentAmounts, setInstallmentAmounts] = useState<string[]>([]);
  const [missingDateIndices, setMissingDateIndices] = useState<number[]>([]);
  const [isSavingPayment, setIsSavingPayment] = useState(false);
  const [loadedRevision, setLoadedRevision] = useState<number | null>(null);

  // Auto-fill interval
  const [autoFillIntervalValue, setAutoFillIntervalValue] = useState<string>('1');
  const [autoFillIntervalType, setAutoFillIntervalType] = useState<'days' | 'weeks' | 'months'>('weeks');
  const [activeEmiIndex, setActiveEmiIndex] = useState<number | null>(null);

  // Mismatch modal
  const [showPriceMismatchModal, setShowPriceMismatchModal] = useState(false);
  const [mismatchAmount, setMismatchAmount] = useState(0);
  const [mismatchSum, setMismatchSum] = useState(0);

  // Calendar picker state: { target: 'full' | number, minDate: string, current: string }
  const [calendarConfig, setCalendarConfig] = useState<{
    visible: boolean;
    target: 'full' | number;
    minDate: string;
    current: string;
    title: string;
  }>({
    visible: false,
    target: 'full',
    minDate: getTodayStr(),
    current: '',
    title: 'Select Tentative Date',
  });

  // Negotiation Chat Modal state
  const [chatNegotiation, setChatNegotiation] = useState<any | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);

  const totalEstAmount = useMemo(
    () => Number(potential?.pEstAmt || potential?.pPrice || 0),
    [potential]
  );

  const loadNegotiationHistory = useCallback(async () => {
    if (potential?.id) {
      await dispatch(fetchPaymentNegotiationList(potential.id) as any);
    }
  }, [dispatch, potential?.id]);

  useEffect(() => {
    if (visible && potential) {
      dispatch(fetchPaymentTypes() as any);
      loadNegotiationHistory();
      setActiveTab('form');
      setPaymentModeValue('');
      setPaymentTentative('');
      setNumberOfInstallments('2');
      setInstallmentAmounts([]);
      setInstallmentDates([]);
      setMissingDateIndices([]);
      setLoadedRevision(null);
      setActiveEmiIndex(null);
    }
  }, [visible, potential, dispatch, loadNegotiationHistory]);

  // Set initial payment mode based on history
  useEffect(() => {
    if (negotiationList && negotiationList.length > 0 && loadedRevision === null) {
      const lastRevision = negotiationList[negotiationList.length - 1];
      if (lastRevision && lastRevision.paymentType) {
        setPaymentModeValue(Number(lastRevision.paymentType));
      }
    }
  }, [negotiationList, loadedRevision]);

  const isApproved = useMemo(
    () =>
      (negotiationList || []).some(
        (h: any) => Number(h.userAgreementStatus) === 1 && Number(h.crmAgreementStatus) === 1
      ),
    [negotiationList]
  );

  const handleSelectRevision = (revision: any, revisionNumber: number) => {
    if (!revision) return;
    const parsedJson = parseTotalJson(revision.totalJson);
    const pType = Number(revision.paymentType);

    if (pType === 1) {
      setPaymentModeValue(1);
      setPaymentTentative(parsedJson.length > 0 ? parsedJson[0].tentativeDate || '' : '');
    } else if (pType === 2) {
      setPaymentModeValue(2);
      const count = Math.max(parsedJson.length, 1);
      setNumberOfInstallments(String(count));
      setInstallmentAmounts(
        parsedJson.map((inst: any) =>
          inst.amount !== undefined && inst.amount !== null ? String(inst.amount) : ''
        )
      );
      setInstallmentDates(parsedJson.map((inst: any) => inst.tentativeDate || ''));
    }
    setMissingDateIndices([]);
    setLoadedRevision(revisionNumber);
    setActiveTab('form');
  };

  const handleInstallmentCountChange = (rawVal: string) => {
    if (rawVal === '') {
      setNumberOfInstallments('');
      return;
    }
    const parsed = parseInt(rawVal.replace(/\D/g, ''), 10);
    if (isNaN(parsed)) return;
    const newCount = Math.min(Math.max(parsed, 1), 24);
    setNumberOfInstallments(String(newCount));
    setInstallmentDates(Array(newCount).fill(''));
    setInstallmentAmounts(Array(newCount).fill(''));
    setMissingDateIndices([]);
    setActiveEmiIndex(null);
  };

  const handleAutoFillDates = () => {
    const count = parseInt(numberOfInstallments, 10) || 0;
    if (!installmentDates[0]) {
      Alert.alert('Select Date First', 'Please select Installment 1 tentative date first.');
      return;
    }
    const intervalVal = Math.max(parseInt(autoFillIntervalValue, 10) || 1, 1);
    const startDate = new Date(installmentDates[0]);
    if (isNaN(startDate.getTime())) {
      Alert.alert('Invalid Date', 'Installment 1 date is invalid.');
      return;
    }
    const newDates = Array.from({ length: count }).map((_, i) => installmentDates[i] || '');
    for (let i = 1; i < count; i++) {
      const nextDate = new Date(startDate);
      if (autoFillIntervalType === 'days') {
        nextDate.setDate(nextDate.getDate() + intervalVal * i);
      } else if (autoFillIntervalType === 'weeks') {
        nextDate.setDate(nextDate.getDate() + intervalVal * 7 * i);
      } else if (autoFillIntervalType === 'months') {
        nextDate.setMonth(nextDate.getMonth() + intervalVal * i);
      }
      newDates[i] = nextDate.toISOString().split('T')[0];
    }
    setInstallmentDates(newDates);
    setMissingDateIndices([]);
  };

  // Exact EMI inline adjustment logic from web PaymentModal
  const handleInlineAdjust = (
    strategy: 'evenly' | 'next' | 'last' | 'new',
    sourceIndex: number,
    diff: number
  ) => {
    const count = parseInt(numberOfInstallments, 10) || 1;
    const emiAmountBase = Number((totalEstAmount / count).toFixed(2));

    const newAmounts = Array.from({ length: count }).map((_, i) => {
      const val = installmentAmounts[i];
      return val !== undefined && val !== '' ? Number(val) : emiAmountBase;
    });

    if (strategy === 'evenly') {
      const targetIndices = newAmounts.map((_, i) => i).filter((i) => i !== sourceIndex);
      if (targetIndices.length > 0) {
        const perEmi = diff / targetIndices.length;
        targetIndices.forEach((idx) => {
          newAmounts[idx] += perEmi;
        });
      }
    } else if (strategy === 'next') {
      if (sourceIndex + 1 < newAmounts.length) {
        newAmounts[sourceIndex + 1] += diff;
      }
    } else if (strategy === 'last') {
      newAmounts[newAmounts.length - 1] += diff;
    } else if (strategy === 'new') {
      const nextCount = Math.min(count + 1, 24);
      setNumberOfInstallments(String(nextCount));
      setInstallmentDates((prev) => [...prev, '']);
      newAmounts.push(diff);
    }

    setInstallmentAmounts(newAmounts.map((val) => val.toFixed(2)));
    setActiveEmiIndex(null);
  };

  // Submit Logic (exact parity with web handleSavePaymentDetails)
  const handleSavePaymentDetails = async (bypassMismatchCheck = false) => {
    if (isSavingPayment) return;
    setIsSavingPayment(true);

    try {
      const potentialId = potential?.id;
      const cleanLeadId = String(potential?.leadId || selectedLead?.id || '').replace(/\D/g, '');

      if (!potentialId) {
        Alert.alert('Error', 'No potential found!');
        return;
      }

      if (paymentModeValue !== 1 && paymentModeValue !== 2) {
        Alert.alert('Validation', 'Please select a payment mode.');
        return;
      }

      let totalJson: Array<{ installmentNumber: number; amount: number; tentativeDate: string }> = [];

      if (paymentModeValue === 2) {
        const count = parseInt(numberOfInstallments, 10) || 0;
        if (count < 1) {
          Alert.alert('Validation', 'Number of installments must be at least 1.');
          return;
        }
        const defaultEmi = Number((totalEstAmount / count).toFixed(2));
        let calculatedSum = 0;
        const missingIndices: number[] = [];

        const emiDetails = Array.from({ length: count }).map((_, index) => {
          const val = installmentAmounts[index];
          const amount = val !== undefined && val !== '' ? Number(val) : defaultEmi;
          calculatedSum += amount;

          const dateVal = installmentDates[index] || '';
          if (!dateVal || dateVal.trim() === '') {
            missingIndices.push(index);
          }

          return {
            installmentNumber: index + 1,
            amount,
            tentativeDate: dateVal,
          };
        });

        if (missingIndices.length > 0) {
          setMissingDateIndices(missingIndices);
          Alert.alert('Missing Dates', 'Please provide a tentative date for all installments.');
          return;
        } else {
          setMissingDateIndices([]);
        }

        if (!bypassMismatchCheck && Math.abs(calculatedSum - totalEstAmount) > 0.01) {
          setMismatchAmount(totalEstAmount);
          setMismatchSum(calculatedSum);
          setShowPriceMismatchModal(true);
          return;
        }

        totalJson = emiDetails;
      } else if (paymentModeValue === 1) {
        if (!paymentTentative || paymentTentative.trim() === '') {
          Alert.alert('Missing Date', 'Please select a tentative date for Full Payment.');
          return;
        }
        totalJson = [
          {
            installmentNumber: 1,
            amount: totalEstAmount,
            tentativeDate: paymentTentative,
          },
        ];
      }

      const payload = {
        paymentType: Number(paymentModeValue),
        crmLeadId: cleanLeadId,
        potentialId,
        totalAmount: totalEstAmount,
        totalJson,
      };

      const resultAction = await dispatch(savePaymentNegotiation(payload) as any);
      if (savePaymentNegotiation.fulfilled.match(resultAction)) {
        Alert.alert('Success', 'Payment terms proposed and saved successfully!');
        setLoadedRevision(null);
        await loadNegotiationHistory();
        setActiveTab('timeline');
      } else {
        Alert.alert(
          'Failed',
          String(resultAction.payload || 'Failed to save payment details')
        );
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Error saving payment details');
    } finally {
      setIsSavingPayment(false);
    }
  };

  // Timeline Status Actions
  const handleStatusAction = (rev: any, newStatus: number) => {
    const actionLabel = newStatus === 1 ? 'Approve' : 'Request Negotiation on';
    Alert.alert(
      `${newStatus === 1 ? 'Approve' : 'Negotiate'} Revision`,
      `Are you sure you want to ${actionLabel.toLowerCase()} this payment proposal?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: newStatus === 1 ? 'Approve' : 'Request Negotiation',
          onPress: async () => {
            const res = await dispatch(
              updateNegotiationStatus({
                id: rev.id,
                type: 'user',
                status: newStatus,
              }) as any
            );
            if (updateNegotiationStatus.fulfilled.match(res)) {
              await loadNegotiationHistory();
            } else {
              Alert.alert('Error', String(res.payload || 'Failed to update status'));
            }
          },
        },
      ]
    );
  };

  const handleDeleteRevision = (rev: any, revNumber: number) => {
    Alert.alert(
      'Delete Revision',
      `Are you sure you want to delete Revision #${revNumber}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const res = await dispatch(deletePaymentNegotiation(rev.id) as any);
            if (deletePaymentNegotiation.fulfilled.match(res)) {
              await loadNegotiationHistory();
            } else {
              Alert.alert('Error', String(res.payload || 'Failed to delete revision'));
            }
          },
        },
      ]
    );
  };

  // Negotiation Chat Handlers
  const openNegotiationChat = async (rev: any, revNumber: number) => {
    setChatNegotiation({ ...rev, revNumber });
    setChatMessages([]);
    setChatInput('');
    setIsChatLoading(true);
    try {
      const res = await dispatch(fetchNegotiationChat(rev.id) as any);
      if (fetchNegotiationChat.fulfilled.match(res)) {
        setChatMessages(Array.isArray(res.payload) ? res.payload : []);
      }
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleSendChat = async () => {
    if (!chatNegotiation?.id || !chatInput.trim() || isSendingChat) return;
    setIsSendingChat(true);
    try {
      const senderName =
        authUser?.companyName ||
        authUser?.name ||
        authUser?.userName ||
        'Partner';
      const res = await dispatch(
        sendNegotiationChat({
          crmLeadPaymentNegotiationsId: chatNegotiation.id,
          chatJson: {
            sender: 'user',
            senderName,
            message: chatInput.trim(),
          },
          status: 1,
        }) as any
      );
      if (sendNegotiationChat.fulfilled.match(res)) {
        setChatInput('');
        const refreshed = await dispatch(fetchNegotiationChat(chatNegotiation.id) as any);
        if (fetchNegotiationChat.fulfilled.match(refreshed)) {
          setChatMessages(Array.isArray(refreshed.payload) ? refreshed.payload : []);
        }
      } else {
        Alert.alert('Error', String(res.payload || 'Failed to send message'));
      }
    } finally {
      setIsSendingChat(false);
    }
  };

  // Calendar Selection Handler
  const openCalendarForFull = () => {
    setCalendarConfig({
      visible: true,
      target: 'full',
      minDate: getTodayStr(),
      current: paymentTentative || '',
      title: 'Payment Tentative Date',
    });
  };

  const openCalendarForInstallment = (idx: number) => {
    const prevDate = idx > 0 && installmentDates[idx - 1] ? installmentDates[idx - 1] : getTodayStr();
    setCalendarConfig({
      visible: true,
      target: idx,
      minDate: prevDate,
      current: installmentDates[idx] || '',
      title: `Installment ${idx + 1} Tentative Date`,
    });
  };

  const onCalendarDayPress = (day: { dateString: string }) => {
    const picked = day.dateString;
    if (calendarConfig.target === 'full') {
      setPaymentTentative(picked);
    } else {
      const idx = calendarConfig.target;
      const count = parseInt(numberOfInstallments, 10) || 1;
      const updated = Array.from({ length: count }).map((_, i) => installmentDates[i] || '');
      updated[idx] = picked;
      setInstallmentDates(updated);
      setMissingDateIndices((prev) => prev.filter((i) => i !== idx));
    }
    setCalendarConfig((prev) => ({ ...prev, visible: false }));
  };

  // Payment Mode options (use API paymentTypes if available, fallback to standard 1 & 2)
  const modeOptions = useMemo(() => {
    if (Array.isArray(paymentTypes) && paymentTypes.length > 0) {
      return paymentTypes.map((t: any) => ({
        id: Number(t.id),
        label: t.name || t.typeName || t.paymentType || (Number(t.id) === 1 ? 'Full Payment' : 'Installment'),
        desc:
          Number(t.id) === 1
            ? 'Pay entire amount in a single transaction'
            : 'Split total amount into scheduled EMIs',
        icon: Number(t.id) === 1 ? 'cash-outline' : 'calendar-outline',
      }));
    }
    return [
      {
        id: 1,
        label: 'Full Payment',
        desc: 'Pay entire amount in a single transaction',
        icon: 'cash-outline',
      },
      {
        id: 2,
        label: 'Installment (EMI)',
        desc: 'Split total amount into scheduled EMIs',
        icon: 'calendar-outline',
      },
    ];
  }, [paymentTypes]);

  // Installment calculations
  const instCount = parseInt(numberOfInstallments, 10) || 0;
  const emiAmountBase = instCount > 0 ? (totalEstAmount / instCount).toFixed(2) : '0.00';
  const appliedAmounts = Array.from({ length: instCount }).map((_, i) =>
    installmentAmounts[i] !== undefined && installmentAmounts[i] !== ''
      ? Number(installmentAmounts[i])
      : Number(emiAmountBase)
  );
  const currentEmiSum = appliedAmounts.reduce((acc, curr) => acc + (isNaN(curr) ? 0 : curr), 0);
  const mismatchDiff = totalEstAmount - currentEmiSum;
  const hasMismatch = Math.abs(mismatchDiff) > 0.01;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={styles.headerTitleRow}>
                <Feather name="credit-card" size={18} color={BRAND_BLUE} />
                <Text style={styles.headerTitle}>Manage Payment Negotiations</Text>
              </View>
              {potential && (
                <Text style={styles.headerSub} numberOfLines={1}>
                  Potential #{potential.pId}  ·  Est. Amount: ₹{formatINR(totalEstAmount)}
                </Text>
              )}
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close-circle-outline" size={26} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Approved Lock Banner */}
          {isApproved && (
            <View style={styles.approvedBanner}>
              <Ionicons name="checkmark-circle" size={18} color="#15803D" />
              <Text style={styles.approvedBannerText}>
                Payment terms mutually approved! Form is locked.
              </Text>
            </View>
          )}

          {/* Tab Switcher */}
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'form' && styles.tabBtnActive]}
              onPress={() => setActiveTab('form')}
              activeOpacity={0.8}
            >
              <Feather
                name="sliders"
                size={14}
                color={activeTab === 'form' ? '#FFFFFF' : '#475569'}
              />
              <Text style={[styles.tabBtnText, activeTab === 'form' && styles.tabBtnTextActive]}>
                Payment Terms
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'timeline' && styles.tabBtnActive]}
              onPress={() => setActiveTab('timeline')}
              activeOpacity={0.8}
            >
              <Feather
                name="clock"
                size={14}
                color={activeTab === 'timeline' ? '#FFFFFF' : '#475569'}
              />
              <Text
                style={[styles.tabBtnText, activeTab === 'timeline' && styles.tabBtnTextActive]}
              >
                History ({negotiationList?.length || 0})
              </Text>
            </TouchableOpacity>
          </View>

          {/* TAB 1: FORM SETUP */}
          {activeTab === 'form' ? (
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={{ flex: 1 }}
            >
              <ScrollView
                style={styles.body}
                contentContainerStyle={styles.bodyContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {/* Payment Mode Selector */}
                <View style={styles.sectionCard}>
                  <Text style={styles.sectionLabel}>Select Payment Mode</Text>
                  <View style={styles.modeGrid}>
                    {modeOptions.map((opt) => {
                      const active = Number(paymentModeValue) === opt.id;
                      return (
                        <TouchableOpacity
                          key={opt.id}
                          activeOpacity={0.8}
                          disabled={isApproved}
                          onPress={() => setPaymentModeValue(opt.id)}
                          style={[
                            styles.modeCard,
                            active && styles.modeCardActive,
                            isApproved && { opacity: 0.65 },
                          ]}
                        >
                          <View style={styles.modeCardTop}>
                            <View
                              style={[
                                styles.modeIconWrap,
                                active && styles.modeIconWrapActive,
                              ]}
                            >
                              <Ionicons
                                name={opt.icon}
                                size={18}
                                color={active ? '#FFFFFF' : BRAND_BLUE}
                              />
                            </View>
                            <View
                              style={[
                                styles.radioOuter,
                                active && styles.radioOuterActive,
                              ]}
                            >
                              {active && <View style={styles.radioInner} />}
                            </View>
                          </View>
                          <Text
                            style={[
                              styles.modeLabel,
                              active && styles.modeLabelActive,
                            ]}
                          >
                            {opt.label}
                          </Text>
                          <Text style={styles.modeDesc}>{opt.desc}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* --- FULL PAYMENT FORM (mode === 1) --- */}
                {Number(paymentModeValue) === 1 && (
                  <View style={styles.sectionCard}>
                    <Text style={styles.sectionLabel}>Full Payment Details</Text>
                    <View style={styles.twoCol}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.greenTag}>
                          <Text style={styles.greenTagText}>Potential Price</Text>
                        </View>
                        <View style={styles.readonlyBox}>
                          <Text style={styles.readonlyPrice}>
                            ₹ {formatINR(totalEstAmount)}
                          </Text>
                        </View>
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={styles.greenTag}>
                          <Text style={styles.greenTagText}>Tentative Date *</Text>
                        </View>
                        <TouchableOpacity
                          disabled={isApproved}
                          onPress={openCalendarForFull}
                          style={styles.datePickerBtn}
                        >
                          <Feather name="calendar" size={15} color={BRAND_BLUE} />
                          <Text
                            style={[
                              styles.datePickerText,
                              !paymentTentative && { color: '#94A3B8' },
                            ]}
                            numberOfLines={1}
                          >
                            {paymentTentative
                              ? formatDisplayDate(paymentTentative)
                              : 'Pick Date'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                )}

                {/* --- INSTALLMENT FORM (mode === 2) --- */}
                {Number(paymentModeValue) === 2 && (
                  <View style={styles.sectionCard}>
                    <View style={styles.installmentTopRow}>
                      <View style={{ flex: 1 }}>
                        <View style={styles.greenTag}>
                          <Text style={styles.greenTagText}>Number of Installments</Text>
                        </View>
                        <View style={styles.stepperRow}>
                          <TouchableOpacity
                            disabled={isApproved || instCount <= 1}
                            onPress={() =>
                              handleInstallmentCountChange(String(Math.max(1, instCount - 1)))
                            }
                            style={styles.stepperBtn}
                          >
                            <Feather name="minus" size={16} color="#334155" />
                          </TouchableOpacity>
                          <TextInput
                            editable={!isApproved}
                            style={styles.stepperInput}
                            keyboardType="number-pad"
                            value={numberOfInstallments}
                            onChangeText={handleInstallmentCountChange}
                            maxLength={2}
                          />
                          <TouchableOpacity
                            disabled={isApproved || instCount >= 24}
                            onPress={() =>
                              handleInstallmentCountChange(String(Math.min(24, instCount + 1)))
                            }
                            style={styles.stepperBtn}
                          >
                            <Feather name="plus" size={16} color="#334155" />
                          </TouchableOpacity>
                        </View>
                      </View>

                      <View style={styles.summaryPill}>
                        <Text style={styles.summaryPillLabel}>EMI Total</Text>
                        <Text
                          style={[
                            styles.summaryPillVal,
                            hasMismatch && { color: BRAND_RED },
                          ]}
                        >
                          ₹{formatINR(currentEmiSum)}
                        </Text>
                        <Text style={styles.summaryPillSub}>
                          of ₹{formatINR(totalEstAmount)}
                        </Text>
                      </View>
                    </View>

                    {/* Auto-fill dates bar (when count > 1) */}
                    {instCount > 1 && !isApproved && (
                      <View style={styles.autoFillCard}>
                        <View style={styles.autoFillHeader}>
                          <Feather name="zap" size={13} color="#047857" />
                          <Text style={styles.autoFillTitle}>
                            Auto-fill dates from Installment 1
                          </Text>
                        </View>
                        <View style={styles.autoFillControls}>
                          <TextInput
                            style={styles.autoFillNumInput}
                            keyboardType="number-pad"
                            value={autoFillIntervalValue}
                            onChangeText={(t) =>
                              setAutoFillIntervalValue(t.replace(/\D/g, ''))
                            }
                            maxLength={2}
                          />
                          <View style={styles.intervalChipsRow}>
                            {(['days', 'weeks', 'months'] as const).map((unit) => (
                              <TouchableOpacity
                                key={unit}
                                onPress={() => setAutoFillIntervalType(unit)}
                                style={[
                                  styles.intervalChip,
                                  autoFillIntervalType === unit &&
                                    styles.intervalChipActive,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.intervalChipText,
                                    autoFillIntervalType === unit &&
                                      styles.intervalChipTextActive,
                                  ]}
                                >
                                  {unit.charAt(0).toUpperCase() + unit.slice(1)}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                          <TouchableOpacity
                            onPress={handleAutoFillDates}
                            style={styles.applyAutoBtn}
                          >
                            <Text style={styles.applyAutoBtnText}>Apply</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    )}

                    {/* Installment Cards */}
                    {Array.from({ length: instCount }).map((_, index) => {
                      const isMissingDate = missingDateIndices.includes(index);
                      const displayAmt =
                        installmentAmounts[index] !== undefined &&
                        installmentAmounts[index] !== ''
                          ? installmentAmounts[index]
                          : emiAmountBase;

                      return (
                        <View key={index} style={styles.emiCard}>
                          <View style={styles.emiHeader}>
                            <View style={styles.emiBadge}>
                              <Text style={styles.emiBadgeText}>
                                Installment {index + 1}
                              </Text>
                            </View>
                            {index === 0 && instCount > 1 && (
                              <Text style={styles.emiHint}>Base date for auto-fill</Text>
                            )}
                          </View>

                          <View style={styles.twoCol}>
                            {/* EMI Amount */}
                            <View style={{ flex: 1 }}>
                              <Text style={styles.smallFieldLabel}>EMI Amount</Text>
                              <View style={styles.currencyInputWrap}>
                                <Text style={styles.currencyPrefix}>₹</Text>
                                <TextInput
                                  editable={!isApproved}
                                  style={styles.currencyInput}
                                  keyboardType="decimal-pad"
                                  value={String(displayAmt)}
                                  onFocus={() => setActiveEmiIndex(index)}
                                  onChangeText={(v) => {
                                    const updated = Array.from({ length: instCount }).map(
                                      (__, i) =>
                                        installmentAmounts[i] !== undefined
                                          ? installmentAmounts[i]
                                          : ''
                                    );
                                    updated[index] = v;
                                    setInstallmentAmounts(updated);
                                  }}
                                />
                              </View>
                            </View>

                            {/* Tentative Date */}
                            <View style={{ flex: 1 }}>
                              <Text style={styles.smallFieldLabel}>Tentative Date *</Text>
                              <TouchableOpacity
                                disabled={isApproved}
                                onPress={() => openCalendarForInstallment(index)}
                                style={[
                                  styles.datePickerBtn,
                                  isMissingDate && styles.datePickerError,
                                ]}
                              >
                                <Feather
                                  name="calendar"
                                  size={14}
                                  color={isMissingDate ? BRAND_RED : BRAND_BLUE}
                                />
                                <Text
                                  style={[
                                    styles.datePickerText,
                                    !installmentDates[index] && { color: '#94A3B8' },
                                    isMissingDate && { color: BRAND_RED },
                                  ]}
                                  numberOfLines={1}
                                >
                                  {installmentDates[index]
                                    ? formatDisplayDate(installmentDates[index])
                                    : 'Pick Date'}
                                </Text>
                              </TouchableOpacity>
                            </View>
                          </View>

                          {/* Inline Mismatch Adjuster (exact parity with web) */}
                          {hasMismatch && activeEmiIndex === index && !isApproved && (
                            <View style={styles.mismatchBox}>
                              <View style={styles.mismatchHeader}>
                                <Text style={styles.mismatchText}>
                                  Mismatch: ₹{Math.abs(mismatchDiff).toFixed(2)}{' '}
                                  {mismatchDiff > 0 ? '(Short)' : '(Over)'}
                                </Text>
                                <TouchableOpacity onPress={() => setActiveEmiIndex(null)}>
                                  <Feather name="x" size={14} color="#C2410C" />
                                </TouchableOpacity>
                              </View>
                              <View style={styles.adjustBtnsRow}>
                                {instCount > 1 && (
                                  <TouchableOpacity
                                    style={styles.adjustBtn}
                                    onPress={() =>
                                      handleInlineAdjust('evenly', index, mismatchDiff)
                                    }
                                  >
                                    <Text style={styles.adjustBtnText}>Evenly</Text>
                                  </TouchableOpacity>
                                )}
                                {index + 1 < instCount && (
                                  <TouchableOpacity
                                    style={styles.adjustBtn}
                                    onPress={() =>
                                      handleInlineAdjust('next', index, mismatchDiff)
                                    }
                                  >
                                    <Text style={styles.adjustBtnText}>Next EMI</Text>
                                  </TouchableOpacity>
                                )}
                                {index < instCount - 1 && (
                                  <TouchableOpacity
                                    style={styles.adjustBtn}
                                    onPress={() =>
                                      handleInlineAdjust('last', index, mismatchDiff)
                                    }
                                  >
                                    <Text style={styles.adjustBtnText}>Last EMI</Text>
                                  </TouchableOpacity>
                                )}
                                {mismatchDiff > 0 && instCount < 24 && (
                                  <TouchableOpacity
                                    style={styles.adjustBtnPrimary}
                                    onPress={() =>
                                      handleInlineAdjust('new', index, mismatchDiff)
                                    }
                                  >
                                    <Text style={styles.adjustBtnPrimaryText}>+ New EMI</Text>
                                  </TouchableOpacity>
                                )}
                              </View>
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                )}

                {/* Loaded Revision Indicator */}
                {loadedRevision !== null && (
                  <View style={styles.loadedRevBanner}>
                    <Text style={styles.loadedRevText}>
                      Loaded from Revision #{loadedRevision}
                    </Text>
                    <TouchableOpacity onPress={() => setLoadedRevision(null)}>
                      <Feather name="x" size={15} color={BRAND_BLUE} />
                    </TouchableOpacity>
                  </View>
                )}
              </ScrollView>

              {/* Footer Submit Button */}
              <View style={styles.footer}>
                <TouchableOpacity
                  activeOpacity={0.85}
                  disabled={isSavingPayment || isApproved || paymentModeValue === ''}
                  onPress={() => handleSavePaymentDetails(false)}
                  style={[
                    styles.submitBtn,
                    (isSavingPayment || isApproved || paymentModeValue === '') &&
                      styles.submitBtnDisabled,
                  ]}
                >
                  {isSavingPayment ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Feather
                      name={isApproved ? 'lock' : 'send'}
                      size={16}
                      color="#FFFFFF"
                    />
                  )}
                  <Text style={styles.submitBtnText}>
                    {isApproved
                      ? 'Locked (Approved)'
                      : isSavingPayment
                      ? 'Saving...'
                      : 'Propose Payment Terms'}
                  </Text>
                </TouchableOpacity>
              </View>
            </KeyboardAvoidingView>
          ) : (
            /* TAB 2: TIMELINE (NEGOTIATION HISTORY) */
            <ScrollView
              style={styles.body}
              contentContainerStyle={styles.bodyContent}
              showsVerticalScrollIndicator={false}
            >
              {isNegotiationListLoading ? (
                <View style={styles.centerBox}>
                  <ActivityIndicator size="large" color={BRAND_BLUE} />
                  <Text style={styles.centerText}>Loading negotiation history...</Text>
                </View>
              ) : !negotiationList || negotiationList.length === 0 ? (
                <View style={styles.emptyBox}>
                  <View style={styles.emptyIconCircle}>
                    <Feather name="clock" size={28} color={BRAND_BLUE} />
                  </View>
                  <Text style={styles.emptyTitle}>No Proposals Yet</Text>
                  <Text style={styles.emptySub}>
                    Configure your payment terms in the Payment Terms tab and submit a
                    proposal.
                  </Text>
                </View>
              ) : (
                negotiationList.map((rev: any, idx: number) => {
                  const revNumber = idx + 1;
                  const items = parseTotalJson(rev.totalJson);
                  const isFull = Number(rev.paymentType) === 1;
                  const userMeta = getAgreementMeta(rev.userAgreementStatus);
                  const adminMeta = getAgreementMeta(rev.crmAgreementStatus);
                  const bothApproved =
                    Number(rev.userAgreementStatus) === 1 &&
                    Number(rev.crmAgreementStatus) === 1;
                  const isActiveLoaded = loadedRevision === revNumber;

                  return (
                    <View
                      key={rev.id || idx}
                      style={[
                        styles.revCard,
                        bothApproved && styles.revCardApproved,
                        isActiveLoaded && styles.revCardActive,
                      ]}
                    >
                      {/* Top Row */}
                      <View style={styles.revTopRow}>
                        <View style={styles.revNumBadge}>
                          <Text style={styles.revNumText}>Revision #{revNumber}</Text>
                        </View>
                        <View style={styles.revTypePill}>
                          <Text style={styles.revTypeText}>
                            {isFull
                              ? 'Full Payment'
                              : `Installments (${items.length})`}
                          </Text>
                        </View>
                        <Text style={styles.revTotalText}>
                          ₹{formatINR(rev.totalAmount)}
                        </Text>
                      </View>

                      {rev.createdAt || rev.created_at ? (
                        <Text style={styles.revDateText}>
                          {formatDateTime(rev.createdAt || rev.created_at)}
                        </Text>
                      ) : null}

                      {/* Status Badges */}
                      <View style={styles.statusRow}>
                        <View
                          style={[
                            styles.statusPill,
                            { backgroundColor: userMeta.bg, borderColor: userMeta.border },
                          ]}
                        >
                          <Text style={[styles.statusPillText, { color: userMeta.text }]}>
                            You: {userMeta.label}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.statusPill,
                            { backgroundColor: adminMeta.bg, borderColor: adminMeta.border },
                          ]}
                        >
                          <Text style={[styles.statusPillText, { color: adminMeta.text }]}>
                            Admin: {adminMeta.label}
                          </Text>
                        </View>
                        {bothApproved && (
                          <View style={styles.finalApprovedPill}>
                            <Ionicons name="checkmark-done" size={12} color="#FFFFFF" />
                            <Text style={styles.finalApprovedText}>Final</Text>
                          </View>
                        )}
                      </View>

                      {/* Schedule Breakdown */}
                      <View style={styles.scheduleList}>
                        {items.map((inst: any, iIdx: number) => (
                          <View key={iIdx} style={styles.scheduleRow}>
                            <Text style={styles.scheduleLabel}>
                              {isFull
                                ? 'Full Payment'
                                : `EMI #${inst.installmentNumber || iIdx + 1}`}
                            </Text>
                            <Text style={styles.scheduleDate}>
                              {formatDisplayDate(inst.tentativeDate)}
                            </Text>
                            <Text style={styles.scheduleAmt}>
                              ₹{formatINR(inst.amount)}
                            </Text>
                          </View>
                        ))}
                      </View>

                      {/* Action Buttons */}
                      <View style={styles.revActionsRow}>
                        {!isApproved && (
                          <TouchableOpacity
                            style={styles.revBtnOutline}
                            onPress={() => handleSelectRevision(rev, revNumber)}
                          >
                            <Feather name="edit-2" size={12} color={BRAND_BLUE} />
                            <Text style={styles.revBtnOutlineText}>Load</Text>
                          </TouchableOpacity>
                        )}

                        {!isApproved && Number(rev.userAgreementStatus) !== 1 && (
                          <TouchableOpacity
                            disabled={isUpdatingNegotiationStatus}
                            style={styles.revBtnApprove}
                            onPress={() => handleStatusAction(rev, 1)}
                          >
                            <Feather name="check" size={12} color="#FFFFFF" />
                            <Text style={styles.revBtnApproveText}>Approve</Text>
                          </TouchableOpacity>
                        )}

                        {!isApproved && Number(rev.userAgreementStatus) !== 2 && (
                          <TouchableOpacity
                            disabled={isUpdatingNegotiationStatus}
                            style={styles.revBtnNegotiate}
                            onPress={() => handleStatusAction(rev, 2)}
                          >
                            <Feather name="repeat" size={12} color="#B45309" />
                            <Text style={styles.revBtnNegotiateText}>Negotiate</Text>
                          </TouchableOpacity>
                        )}

                        <TouchableOpacity
                          style={styles.revBtnChat}
                          onPress={() => openNegotiationChat(rev, revNumber)}
                        >
                          <Ionicons
                            name="chatbubble-ellipses-outline"
                            size={13}
                            color="#475569"
                          />
                          <Text style={styles.revBtnChatText}>Chat</Text>
                        </TouchableOpacity>

                        {!isApproved && Number(rev.crmAgreementStatus) !== 1 && (
                          <TouchableOpacity
                            style={styles.revBtnDelete}
                            onPress={() => handleDeleteRevision(rev, revNumber)}
                          >
                            <Feather name="trash-2" size={12} color={BRAND_RED} />
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          )}
        </View>
      </View>

      {/* Calendar Date Picker Modal */}
      <Modal
        visible={calendarConfig.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setCalendarConfig((p) => ({ ...p, visible: false }))}
      >
        <View style={styles.calOverlay}>
          <View style={styles.calCard}>
            <View style={styles.calHeader}>
              <Text style={styles.calTitle}>{calendarConfig.title}</Text>
              <TouchableOpacity
                onPress={() => setCalendarConfig((p) => ({ ...p, visible: false }))}
              >
                <Ionicons name="close" size={22} color="#475569" />
              </TouchableOpacity>
            </View>
            <Calendar
              minDate={calendarConfig.minDate}
              markedDates={
                calendarConfig.current
                  ? {
                      [calendarConfig.current]: {
                        selected: true,
                        selectedColor: BRAND_ORANGE,
                      },
                    }
                  : undefined
              }
              onDayPress={onCalendarDayPress}
              theme={{
                todayTextColor: BRAND_ORANGE,
                arrowColor: BRAND_ORANGE,
                selectedDayBackgroundColor: BRAND_ORANGE,
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Price Mismatch Modal (exact parity with web) */}
      <Modal
        visible={showPriceMismatchModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPriceMismatchModal(false)}
      >
        <View style={styles.calOverlay}>
          <View style={styles.mismatchModalCard}>
            <View style={styles.mismatchModalIcon}>
              <Ionicons name="alert-circle" size={34} color={BRAND_RED} />
            </View>
            <Text style={styles.mismatchModalTitle}>Price Mismatch!</Text>
            <Text style={styles.mismatchModalBody}>
              Sum of EMIs (₹{mismatchSum.toFixed(2)}) doesn't match total amount (₹
              {mismatchAmount.toFixed(2)}).
            </Text>
            <TouchableOpacity
              style={styles.mismatchModalBtn}
              onPress={() => setShowPriceMismatchModal(false)}
            >
              <Text style={styles.mismatchModalBtnText}>Adjust Manually</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Negotiation Chat Modal */}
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
              <View>
                <Text style={styles.headerTitle}>
                  Negotiation Chat · Revision #{chatNegotiation?.revNumber}
                </Text>
                <Text style={styles.headerSub}>Discuss payment terms with Admin</Text>
              </View>
              <TouchableOpacity onPress={() => setChatNegotiation(null)}>
                <Ionicons name="close-circle-outline" size={26} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.chatScroll}
              contentContainerStyle={{ padding: 14, gap: 10 }}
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
                  <Text style={styles.emptySub}>
                    No messages yet. Start the conversation below.
                  </Text>
                </View>
              ) : (
                chatMessages.map((msg: any, mIdx: number) => {
                  const isMine =
                    String(msg.sender || '').toLowerCase() === 'user' ||
                    String(msg.sender || '').toLowerCase() === 'partner';
                  return (
                    <View
                      key={mIdx}
                      style={[
                        styles.chatBubble,
                        isMine ? styles.chatBubbleMine : styles.chatBubbleOther,
                      ]}
                    >
                      <Text
                        style={[
                          styles.chatSender,
                          isMine && { color: '#FED7AA' },
                        ]}
                      >
                        {msg.senderName || (isMine ? 'You' : 'Admin')}
                      </Text>
                      <Text
                        style={[
                          styles.chatMsgText,
                          isMine && { color: '#FFFFFF' },
                        ]}
                      >
                        {msg.message || msg.text || ''}
                      </Text>
                      {msg.createdAt ? (
                        <Text
                          style={[
                            styles.chatTime,
                            isMine && { color: '#FFEDD5' },
                          ]}
                        >
                          {formatDateTime(msg.createdAt)}
                        </Text>
                      ) : null}
                    </View>
                  );
                })
              )}
            </ScrollView>

            <View style={styles.chatInputBar}>
              <TextInput
                style={styles.chatInput}
                placeholder="Type a message..."
                placeholderTextColor="#94A3B8"
                value={chatInput}
                onChangeText={setChatInput}
              />
              <TouchableOpacity
                disabled={isSendingChat || !chatInput.trim()}
                onPress={handleSendChat}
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
  approvedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#BBF7D0',
  },
  approvedBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
    flex: 1,
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
  },
  tabBtnActive: {
    backgroundColor: BRAND_BLUE,
  },
  tabBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  tabBtnTextActive: {
    color: '#FFFFFF',
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    padding: 14,
    paddingBottom: 32,
    gap: 14,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  modeGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  modeCard: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 12,
    backgroundColor: '#F8FAFC',
  },
  modeCardActive: {
    borderColor: BRAND_BLUE,
    backgroundColor: '#EFF6FF',
  },
  modeCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modeIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeIconWrapActive: {
    backgroundColor: BRAND_BLUE,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: BRAND_BLUE,
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: BRAND_BLUE,
  },
  modeLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
  },
  modeLabelActive: {
    color: '#1D4ED8',
  },
  modeDesc: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 3,
    lineHeight: 15,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  greenTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 6,
  },
  greenTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
  },
  readonlyBox: {
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  readonlyPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  datePickerBtn: {
    height: 44,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 7,
  },
  datePickerError: {
    borderColor: BRAND_RED,
    backgroundColor: '#FEF2F2',
  },
  datePickerText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
    flex: 1,
  },
  installmentTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 12,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepperBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperInput: {
    width: 56,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  summaryPill: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'flex-end',
  },
  summaryPillLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  summaryPillVal: {
    fontSize: 14,
    fontWeight: '800',
    color: BRAND_GREEN,
  },
  summaryPillSub: {
    fontSize: 10,
    color: '#64748B',
  },
  autoFillCard: {
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    gap: 8,
  },
  autoFillHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  autoFillTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  autoFillControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  autoFillNumInput: {
    width: 40,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#6EE7B7',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    paddingVertical: 0,
  },
  intervalChipsRow: {
    flexDirection: 'row',
    gap: 4,
    flex: 1,
  },
  intervalChip: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 7,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  intervalChipActive: {
    backgroundColor: '#059669',
    borderColor: '#059669',
  },
  intervalChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  intervalChipTextActive: {
    color: '#FFFFFF',
  },
  applyAutoBtn: {
    backgroundColor: '#047857',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  applyAutoBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  emiCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  emiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  emiBadge: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 6,
  },
  emiBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1E40AF',
  },
  emiHint: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '600',
  },
  smallFieldLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 4,
  },
  currencyInputWrap: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  currencyPrefix: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
    marginRight: 4,
  },
  currencyInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    paddingVertical: 0,
  },
  mismatchBox: {
    marginTop: 4,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FDBA74',
    borderRadius: 10,
    padding: 10,
    gap: 8,
  },
  mismatchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mismatchText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#9A3412',
  },
  adjustBtnsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  adjustBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FDBA74',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
  },
  adjustBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#C2410C',
  },
  adjustBtnPrimary: {
    backgroundColor: BRAND_ORANGE,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 7,
  },
  adjustBtnPrimaryText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  loadedRevBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  loadedRevText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  footer: {
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: BRAND_ORANGE,
    paddingVertical: 13,
    borderRadius: 12,
  },
  submitBtnDisabled: {
    backgroundColor: '#94A3B8',
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  centerBox: {
    paddingVertical: 50,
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
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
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
    marginTop: 5,
    lineHeight: 18,
  },
  revCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  revCardApproved: {
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  revCardActive: {
    borderColor: BRAND_BLUE,
    borderWidth: 1.5,
  },
  revTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  revNumBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  revNumText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  revTypePill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  revTypeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  revTotalText: {
    marginLeft: 'auto',
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  revDateText: {
    fontSize: 11,
    color: '#64748B',
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    alignItems: 'center',
  },
  statusPill: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  finalApprovedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: BRAND_GREEN,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  finalApprovedText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  scheduleList: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  scheduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scheduleLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    flex: 1,
  },
  scheduleDate: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginRight: 12,
  },
  scheduleAmt: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
  },
  revActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  revBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    backgroundColor: '#EFF6FF',
  },
  revBtnOutlineText: {
    fontSize: 11,
    fontWeight: '700',
    color: BRAND_BLUE,
  },
  revBtnApprove: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: BRAND_GREEN,
  },
  revBtnApproveText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  revBtnNegotiate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  revBtnNegotiateText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B45309',
  },
  revBtnChat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  revBtnChatText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  revBtnDelete: {
    marginLeft: 'auto',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  calCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    overflow: 'hidden',
    paddingBottom: 10,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  calTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  mismatchModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 22,
    alignItems: 'center',
  },
  mismatchModalIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  mismatchModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: BRAND_RED,
    marginBottom: 6,
  },
  mismatchModalBody: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
  },
  mismatchModalBtn: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 22,
    paddingVertical: 11,
    borderRadius: 10,
  },
  mismatchModalBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  chatSheet: {
    height: '78%',
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  chatScroll: {
    flex: 1,
  },
  chatBubble: {
    maxWidth: '82%',
    padding: 11,
    borderRadius: 14,
  },
  chatBubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: BRAND_ORANGE,
    borderBottomRightRadius: 4,
  },
  chatBubbleOther: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderBottomLeftRadius: 4,
  },
  chatSender: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 2,
  },
  chatMsgText: {
    fontSize: 13,
    color: '#0F172A',
    lineHeight: 18,
  },
  chatTime: {
    fontSize: 9,
    color: '#94A3B8',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  chatInputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  chatInput: {
    flex: 1,
    height: 42,
    backgroundColor: '#F1F5F9',
    borderRadius: 21,
    paddingHorizontal: 14,
    fontSize: 13,
    color: '#0F172A',
  },
  chatSendBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: BRAND_BLUE,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
