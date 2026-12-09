// @ts-nocheck
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Image,
  Share,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';

const BRAND_BLUE = '#2563EB';
const BRAND_INDIGO = '#4F46E5';
const BRAND_ORANGE = '#EA580C';
const BRAND_GREEN = '#15803D';

export const formatINR = (val: any) => {
  const num = Number(val);
  if (isNaN(num)) return '0.00';
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

export interface PaySourceModalState {
  nogatiationId: number;
  emi: any;
  step: 'choose' | 'wallet';
}

export interface QrSessionState {
  emi: any;
  nogatiationId: number;
  qrId?: string;
  imageUrl?: string;
  amount: number;
  closeBy?: number | string;
  status: 'creating' | 'active' | 'paid' | 'closed' | 'error';
  paymentId?: string;
  errorMessage?: string;
}

export interface EmiReceiptData {
  capture: any;
  emi?: any;
  historyItem?: any;
  leadId?: string | number | null;
  leadDetails?: any;
  potentialDetails?: any;
  revisionNumber?: number;
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const convertTwoDigits = (n: number): string => {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`.trim();
};

const convertThreeDigits = (n: number): string => {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  return `${h ? ONES[h] + ' Hundred' : ''}${h && rem ? ' ' : ''}${rem ? convertTwoDigits(rem) : ''}`.trim();
};

export const numberToWords = (amount: number): string => {
  if (!amount || isNaN(amount)) return 'Zero Only';
  const whole = Math.floor(Math.abs(amount));
  const paise = Math.round((Math.abs(amount) - whole) * 100);

  if (whole === 0) {
    return paise > 0 ? `${convertTwoDigits(paise)} Paise Only` : 'Zero Only';
  }

  let rem = whole;
  const crore = Math.floor(rem / 10000000);
  rem %= 10000000;
  const lakh = Math.floor(rem / 100000);
  rem %= 100000;
  const thousand = Math.floor(rem / 1000);
  rem %= 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${convertTwoDigits(crore)} Crore`);
  if (lakh) parts.push(`${convertTwoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${convertTwoDigits(thousand)} Thousand`);
  if (rem) parts.push(convertThreeDigits(rem));

  const mainStr = `Rupees ${parts.join(' ')}`;
  if (paise > 0) {
    return `${mainStr} and ${convertTwoDigits(paise)} Paise Only`;
  }
  return `${mainStr} Only`;
};

const formatDateGB = (dateInput: any): string => {
  if (!dateInput) return '-';
  try {
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return String(dateInput);
    return d.toLocaleDateString('en-GB');
  } catch {
    return '-';
  }
};

export const deriveReceiptFields = (data: EmiReceiptData) => {
  const {
    capture,
    emi,
    historyItem,
    leadId,
    leadDetails,
    potentialDetails,
    revisionNumber,
  } = data;

  const isCredit = Number(capture?.total_ammount || 0) === 0;
  const amountNum = parseFloat(capture?.total_ammount ?? emi?.amount ?? 0) || 0;
  const amountFormatted = formatINR(amountNum);
  const amountInWords = isCredit
    ? 'Zero Only (Credit Adjustment)'
    : numberToWords(amountNum);

  const rawInstNo = capture?.instalment_id ?? emi?.installmentNumber ?? 1;
  const instNo = rawInstNo === 0 || rawInstNo === '0' ? 0 : rawInstNo;
  const instLabel = Number(instNo) === 0 ? '0 Credit' : `Installment #${instNo}`;
  const paymentDate = formatDateGB(
    capture?.payment_date || capture?.created_at || capture?.createdAt
  );
  const paymentNumber =
    capture?.paymentNumber ||
    capture?.transactionNo ||
    `SSTCP-${leadId || 'LD'}-${instNo}-${capture?.id || 1}`;

  const rawRef = String(capture?.rezorpay_id || capture?.referenceNo || '');
  const isWalletCpPayment = rawRef.startsWith('WALLET-CP:');
  const isWalletPayment = rawRef.startsWith('WALLET-') || isWalletCpPayment;
  const isIndividualPayment = rawRef.startsWith('IND:');
  const isCustomerPayment = rawRef.startsWith('CP:');

  let individualMode = 'Individual Payment';
  let individualRef = '';
  if (isIndividualPayment) {
    const parts = rawRef.slice(4).split('|');
    if (parts[0]) individualMode = `${parts[0]} (Individual Payment)`;
    if (parts[1]) individualRef = parts[1];
  }

  const paymentMode = isCredit
    ? 'Credit (Pay Later)'
    : isWalletPayment
      ? 'Wallet'
      : isIndividualPayment
        ? individualMode
        : isCustomerPayment
          ? 'Customer Payment'
          : capture?.payment_mode ||
            (capture?.paymentby === 1 ? 'Admin Marked Paid' : 'Online / Razorpay');

  const referenceNumber = isWalletCpPayment
    ? rawRef.slice(10) || '-'
    : isCustomerPayment
      ? rawRef.slice(3) || '-'
      : isIndividualPayment
        ? individualRef || '-'
        : rawRef || '-';

  const receivedInto = 'Singdha Srijon Tours Pvt Ltd';
  const tentativeDate = emi?.tentativeDate || '';
  const description = `${instLabel}${
    revisionNumber ? ` (Revision ${revisionNumber})` : ''
  }${isCredit && Number(instNo) !== 0 ? ' - Credit' : ''}${
    tentativeDate ? ` • Due ${tentativeDate}` : ''
  }`;

  const parsedLeadDetails =
    typeof leadDetails === 'string'
      ? (() => {
          try {
            return JSON.parse(leadDetails);
          } catch {
            return {};
          }
        })()
      : leadDetails || {};

  const customerName =
    parsedLeadDetails?.name ||
    parsedLeadDetails?.customerName ||
    parsedLeadDetails?.clientName ||
    (leadId ? `Customer #${leadId}` : 'Customer');
  const customerAddress = parsedLeadDetails?.address || '';
  const customerPincode = parsedLeadDetails?.pincode || '';
  const customerPhone = parsedLeadDetails?.mobile || parsedLeadDetails?.phone || '';
  const customerEmail = parsedLeadDetails?.email || '';

  const invoiceNumber =
    potentialDetails?.pId ||
    (leadId ? `SSTL${String(leadId).replace(/[^\d]/g, '')}` : 'NA');
  const invoiceDate = formatDateGB(
    potentialDetails?.pDate ||
      historyItem?.createdAt ||
      historyItem?.created_at ||
      capture?.created_at
  );
  const invoiceAmount = Number(
    historyItem?.totalAmount ??
      potentialDetails?.pEstAmt ??
      potentialDetails?.pPrice ??
      amountNum
  );

  return {
    isCredit,
    amountNum,
    amountFormatted,
    amountInWords,
    instNo,
    paymentDate,
    paymentNumber,
    paymentMode,
    referenceNumber,
    receivedInto,
    description,
    customerName,
    customerAddress,
    customerPincode,
    customerPhone,
    customerEmail,
    invoiceNumber,
    invoiceDate,
    invoiceAmount,
  };
};

interface PaySourceModalProps {
  paySourceModal: PaySourceModalState | null;
  setPaySourceModal: (val: PaySourceModalState | null) => void;
  walletSourcesData: any;
  walletSourcesLoading: boolean;
  walletSourcesError: string | null;
  isPayingWallet: boolean;
  payingCreditId: number | null;
  leadDetails?: any;
  onPayFromWalletCredit: (walletCreditId: number) => void;
  onInitiateRazorpayQr: (nogatiationId: number, emi: any) => void;
}

export const PaySourceModal: React.FC<PaySourceModalProps> = ({
  paySourceModal,
  setPaySourceModal,
  walletSourcesData,
  walletSourcesLoading,
  walletSourcesError,
  isPayingWallet,
  payingCreditId,
  leadDetails,
  onPayFromWalletCredit,
  onInitiateRazorpayQr,
}) => {
  if (!paySourceModal) return null;

  const emiAmount = Number(paySourceModal.emi?.amount || 0);
  const wallet = walletSourcesData?.wallet || {};
  const walletCreditTxns: any[] = (wallet.transactions || []).filter(
    (wt: any) => wt.transactionType === 'Credit'
  );
  const customerNameLabel =
    walletSourcesData?.customerName ||
    wallet.customerName ||
    leadDetails?.customerName ||
    leadDetails?.name ||
    'Partner';
  const walletCredit = Number(wallet.totalCredit || 0);
  const walletDebit = Number(wallet.totalDebit || 0);
  const walletBalance = Number(wallet.availableBalance || 0);
  const walletHasEnough =
    walletBalance + 0.01 >= emiAmount && walletBalance > 0 && emiAmount > 0;

  return (
    <Modal
      visible={!!paySourceModal}
      transparent
      animationType="fade"
      onRequestClose={() => !isPayingWallet && setPaySourceModal(null)}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.card,
            paySourceModal.step === 'wallet' ? styles.cardLarge : styles.cardCompact,
          ]}
        >
          {paySourceModal.step === 'choose' ? (
            <View style={{ gap: 14 }}>
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>
                    Pay Installment {paySourceModal.emi?.installmentNumber}
                  </Text>
                  <Text style={styles.modalSub}>
                    Amount:{' '}
                    <Text style={{ fontWeight: '800', color: BRAND_BLUE }}>
                      ₹{formatINR(emiAmount)}
                    </Text>{' '}
                    • Select payment method
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setPaySourceModal(null)}
                  style={styles.iconBtn}
                >
                  <Ionicons name="close" size={20} color="#64748B" />
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() =>
                  setPaySourceModal({ ...paySourceModal, step: 'wallet' })
                }
                style={styles.methodOptionCard}
              >
                <View style={[styles.methodIconBox, { backgroundColor: '#DBEAFE' }]}>
                  <Ionicons name="wallet-outline" size={22} color={BRAND_BLUE} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.methodTitle}>Pay from Wallet</Text>
                  <Text style={styles.methodSub}>
                    {walletSourcesLoading
                      ? 'Checking wallet balance...'
                      : `Available Balance: ₹${formatINR(walletBalance)} (${
                          walletCreditTxns.length
                        } credit${
                          walletCreditTxns.length === 1 ? '' : 's'
                        }) — select a transaction to debit`}
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color="#94A3B8" />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  const { nogatiationId, emi } = paySourceModal;
                  setPaySourceModal(null);
                  onInitiateRazorpayQr(nogatiationId, emi);
                }}
                style={styles.methodOptionCard}
              >
                <View style={[styles.methodIconBox, { backgroundColor: '#E0E7FF' }]}>
                  <Ionicons name="qr-code-outline" size={22} color={BRAND_INDIGO} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.methodTitle}>Pay via Razorpay QR</Text>
                  <Text style={styles.methodSub}>
                    Generate UPI QR code and pay via GPay, PhonePe, Paytm or BHIM
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color="#94A3B8" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setPaySourceModal(null)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ maxHeight: '100%' }}>
              <View style={styles.modalHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <TouchableOpacity
                    disabled={isPayingWallet}
                    onPress={() =>
                      setPaySourceModal({ ...paySourceModal, step: 'choose' })
                    }
                    style={styles.iconBtn}
                  >
                    <Feather name="chevron-left" size={20} color="#334155" />
                  </TouchableOpacity>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalTitle}>
                      Pay Installment {paySourceModal.emi?.installmentNumber}
                    </Text>
                    <Text style={styles.modalSub} numberOfLines={1}>
                      {customerNameLabel} • ₹{formatINR(emiAmount)}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  disabled={isPayingWallet}
                  onPress={() => setPaySourceModal(null)}
                  style={styles.iconBtn}
                >
                  <Ionicons name="close" size={20} color="#64748B" />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={{ marginTop: 12 }}
                contentContainerStyle={{ gap: 12, paddingBottom: 8 }}
                showsVerticalScrollIndicator={false}
              >
                {/* Mode switcher */}
                <View style={styles.switcherRow}>
                  <View style={[styles.switcherChip, styles.switcherChipActive]}>
                    <Ionicons name="wallet" size={16} color={BRAND_BLUE} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.switcherTitle}>Wallet</Text>
                      <Text style={styles.switcherSub} numberOfLines={1}>
                        ₹{formatINR(walletBalance)}
                      </Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    disabled={isPayingWallet}
                    onPress={() => {
                      const { nogatiationId, emi } = paySourceModal;
                      setPaySourceModal(null);
                      onInitiateRazorpayQr(nogatiationId, emi);
                    }}
                    style={styles.switcherChip}
                  >
                    <Ionicons name="qr-code-outline" size={16} color={BRAND_INDIGO} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.switcherTitle}>Switch to QR</Text>
                      <Text style={styles.switcherSub} numberOfLines={1}>
                        Scan UPI QR
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>

                {walletSourcesError ? (
                  <View style={styles.errorBanner}>
                    <Text style={styles.errorBannerText}>{walletSourcesError}</Text>
                  </View>
                ) : null}

                {/* Summary 2x2 Grid */}
                <View style={styles.walletGrid}>
                  <View style={styles.walletStatBox}>
                    <Text style={styles.walletStatLabel}>TOTAL CREDIT</Text>
                    <Text style={[styles.walletStatVal, { color: BRAND_GREEN }]}>
                      ₹{formatINR(walletCredit)}
                    </Text>
                  </View>
                  <View style={styles.walletStatBox}>
                    <Text style={styles.walletStatLabel}>TOTAL DEBIT</Text>
                    <Text style={[styles.walletStatVal, { color: '#E11D48' }]}>
                      ₹{formatINR(walletDebit)}
                    </Text>
                  </View>
                  <View style={styles.walletStatBox}>
                    <Text style={styles.walletStatLabel}>WALLET BALANCE</Text>
                    <Text
                      style={[
                        styles.walletStatVal,
                        { color: walletHasEnough ? BRAND_GREEN : '#DC2626' },
                      ]}
                    >
                      ₹{formatINR(walletBalance)}
                    </Text>
                  </View>
                  <View style={styles.walletStatBox}>
                    <Text style={styles.walletStatLabel}>AFTER DEBIT</Text>
                    <Text
                      style={[
                        styles.walletStatVal,
                        { color: walletHasEnough ? '#334155' : '#EF4444' },
                      ]}
                    >
                      {walletHasEnough
                        ? `₹${formatINR(walletBalance - emiAmount)}`
                        : 'Insufficient'}
                    </Text>
                  </View>
                </View>

                {!walletSourcesLoading && !walletHasEnough ? (
                  <View style={styles.errorBanner}>
                    <Text style={styles.errorBannerText}>
                      {walletBalance <= 0
                        ? `No available balance in ${customerNameLabel}'s wallet (Balance: ₹${formatINR(
                            walletBalance
                          )}). Cannot pay from Wallet.`
                        : `Insufficient wallet balance (Available: ₹${formatINR(
                            walletBalance
                          )}, Required: ₹${formatINR(emiAmount)}). Cannot pay from Wallet.`}
                    </Text>
                  </View>
                ) : null}

                {/* Credit transactions list */}
                <Text style={styles.creditSectionTitle}>SELECT WALLET CREDIT TO DEBIT</Text>
                {walletSourcesLoading ? (
                  <View style={{ paddingVertical: 24, alignItems: 'center', gap: 8 }}>
                    <ActivityIndicator size="small" color={BRAND_BLUE} />
                    <Text style={styles.mutedSmall}>Loading wallet credits...</Text>
                  </View>
                ) : walletCreditTxns.length === 0 ? (
                  <View style={styles.emptyCreditsBox}>
                    <Text style={styles.mutedSmall}>
                      No wallet credit entries found for {customerNameLabel}.
                    </Text>
                  </View>
                ) : (
                  walletCreditTxns.map((wt: any) => {
                    const isSuccessTxn = wt.paymentStatus === 'Success';
                    const creditAmt = Number(wt.pAmmount || 0);
                    const debitedAmt = Number(wt.debitedAmount || 0);
                    const remainingAmt =
                      wt.remainingAmount !== undefined
                        ? Number(wt.remainingAmount)
                        : Math.max(0, creditAmt - debitedAmt);
                    const canPayFromThis =
                      isSuccessTxn &&
                      remainingAmt + 0.01 >= emiAmount &&
                      walletBalance + 0.01 >= emiAmount &&
                      emiAmount > 0;
                    const isThisPaying = payingCreditId === Number(wt.id);

                    return (
                      <View key={wt.id} style={styles.creditCard}>
                        <View style={styles.creditTop}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.creditUser}>{wt.uName || '-'}</Text>
                            <Text style={styles.creditMeta}>
                              {wt.createdAt
                                ? new Date(wt.createdAt).toLocaleString('en-IN', {
                                    dateStyle: 'short',
                                    timeStyle: 'short',
                                  })
                                : '-'}{' '}
                              • {wt.pMode || '-'}
                              {wt.gatewayType && wt.gatewayType !== '-'
                                ? ` (${wt.gatewayType})`
                                : ''}
                            </Text>
                            {wt.transactionId ? (
                              <Text style={styles.creditTxnId}>
                                Txn: {wt.transactionId}
                              </Text>
                            ) : null}
                          </View>
                          <View
                            style={[
                              styles.statusPill,
                              {
                                backgroundColor: isSuccessTxn ? '#DCFCE7' : '#FEF3C7',
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusPillText,
                                { color: isSuccessTxn ? BRAND_GREEN : '#B45309' },
                              ]}
                            >
                              {wt.paymentStatus || '-'}
                            </Text>
                          </View>
                        </View>

                        <View style={styles.creditBottom}>
                          <View>
                            <Text style={styles.creditAmtLabel}>
                              Credit: <Text style={{ color: BRAND_GREEN }}>+₹{formatINR(creditAmt)}</Text>
                            </Text>
                            <Text
                              style={[
                                styles.creditAvail,
                                { color: canPayFromThis ? BRAND_BLUE : '#94A3B8' },
                              ]}
                            >
                              Available: ₹{formatINR(remainingAmt)}
                            </Text>
                            {debitedAmt > 0 ? (
                              <Text style={{ fontSize: 10, color: '#E11D48' }}>
                                Debited: -₹{formatINR(debitedAmt)}
                              </Text>
                            ) : null}
                          </View>

                          <TouchableOpacity
                            disabled={
                              isPayingWallet || walletSourcesLoading || !canPayFromThis
                            }
                            onPress={() =>
                              canPayFromThis && onPayFromWalletCredit(Number(wt.id))
                            }
                            style={[
                              styles.payFromThisBtn,
                              (!canPayFromThis || isPayingWallet) && { opacity: 0.4 },
                            ]}
                          >
                            <Text style={styles.payFromThisBtnText}>
                              {isThisPaying ? 'Debiting...' : 'Payment from This'}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>

              <View style={styles.walletFooter}>
                <Text style={styles.walletFooterText}>
                  Balance: ₹{formatINR(walletBalance)} / Req: ₹{formatINR(emiAmount)}
                </Text>
                <TouchableOpacity
                  disabled={isPayingWallet}
                  onPress={() => setPaySourceModal(null)}
                  style={styles.cancelBtn}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

interface QrPaymentModalProps {
  qrSession: QrSessionState | null;
  qrSecondsLeft: number;
  isCheckingQr: boolean;
  onCloseQr: () => void;
  onDismissQr: () => void;
  onRetryQr: (nogatiationId: number, emi: any) => void;
  onVerifyQr: (qrId: string) => void;
}

export const QrPaymentModal: React.FC<QrPaymentModalProps> = ({
  qrSession,
  qrSecondsLeft,
  isCheckingQr,
  onCloseQr,
  onDismissQr,
  onRetryQr,
  onVerifyQr,
}) => {
  if (!qrSession) return null;

  return (
    <Modal
      visible={!!qrSession}
      transparent
      animationType="fade"
      onRequestClose={onCloseQr}
    >
      <View style={styles.overlay}>
        <View style={styles.qrCard}>
          <View style={styles.qrHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Ionicons name="qr-code" size={20} color="#FFFFFF" />
              <View>
                <Text style={styles.qrHeaderTitle}>Razorpay UPI QR Payment</Text>
                <Text style={styles.qrHeaderSub}>
                  Installment #{qrSession.emi?.installmentNumber}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onCloseQr} style={styles.qrCloseBtn}>
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <ScrollView
            contentContainerStyle={styles.qrBody}
            showsVerticalScrollIndicator={false}
          >
            {qrSession.status === 'creating' && (
              <View style={styles.qrCenter}>
                <ActivityIndicator size="large" color={BRAND_BLUE} />
                <Text style={styles.qrStateTitle}>Generating Razorpay QR Code...</Text>
                <Text style={styles.mutedSmall}>
                  Amount: ₹{formatINR(qrSession.amount)}
                </Text>
              </View>
            )}

            {qrSession.status === 'error' && (
              <View style={styles.qrCenter}>
                <Ionicons name="warning" size={44} color="#EF4444" />
                <Text style={styles.qrStateTitle}>Unable to Generate QR Code</Text>
                <View style={styles.errorBanner}>
                  <Text style={styles.errorBannerText}>{qrSession.errorMessage}</Text>
                </View>
                <View style={styles.qrBtnRow}>
                  <TouchableOpacity onPress={onDismissQr} style={styles.qrSecondaryBtn}>
                    <Text style={styles.qrSecondaryBtnText}>Close</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => onRetryQr(qrSession.nogatiationId, qrSession.emi)}
                    style={styles.qrPrimaryBtn}
                  >
                    <Text style={styles.qrPrimaryBtnText}>Retry QR</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {qrSession.status === 'active' && (
              <>
                <Text style={styles.amountPayableLabel}>AMOUNT PAYABLE</Text>
                <Text style={styles.amountPayableVal}>
                  ₹{formatINR(qrSession.amount)}
                </Text>

                <View style={styles.qrImageWrap}>
                  {qrSession.imageUrl ? (
                    <Image
                      source={{ uri: qrSession.imageUrl }}
                      style={styles.qrImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <Text style={styles.mutedSmall}>QR Image Unavailable</Text>
                  )}
                </View>

                <Text style={styles.qrScanHint}>
                  Scan with GPay, PhonePe, Paytm, BHIM, or any UPI app
                </Text>

                <View style={styles.waitingBanner}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={styles.pulseDot} />
                    <Text style={styles.waitingText}>
                      Waiting for Razorpay payment...
                    </Text>
                  </View>
                  {qrSecondsLeft > 0 ? (
                    <Text style={styles.timerText}>
                      {Math.floor(qrSecondsLeft / 60)}:
                      {String(qrSecondsLeft % 60).padStart(2, '0')}
                    </Text>
                  ) : null}
                </View>

                {qrSession.qrId ? (
                  <Text style={styles.qrIdText}>QR ID: {qrSession.qrId}</Text>
                ) : null}

                <View style={styles.qrBtnRow}>
                  <TouchableOpacity
                    disabled={isCheckingQr}
                    onPress={onCloseQr}
                    style={[styles.qrSecondaryBtn, isCheckingQr && { opacity: 0.5 }]}
                  >
                    <Text style={styles.qrSecondaryBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    disabled={isCheckingQr}
                    onPress={() => qrSession.qrId && onVerifyQr(qrSession.qrId)}
                    style={[styles.qrPrimaryBtn, isCheckingQr && { opacity: 0.6 }]}
                  >
                    {isCheckingQr ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Feather name="refresh-cw" size={14} color="#FFFFFF" />
                    )}
                    <Text style={styles.qrPrimaryBtnText}>
                      {isCheckingQr ? 'Checking...' : 'Check Status'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {qrSession.status === 'closed' && (
              <View style={styles.qrCenter}>
                <Feather name="clock" size={44} color="#F59E0B" />
                <Text style={styles.qrStateTitle}>QR Code Expired / Closed</Text>
                <Text style={styles.mutedSmall}>
                  This Razorpay QR code was closed before receiving payment.
                </Text>
                <View style={styles.qrBtnRow}>
                  <TouchableOpacity onPress={onDismissQr} style={styles.qrSecondaryBtn}>
                    <Text style={styles.qrSecondaryBtnText}>Close</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => onRetryQr(qrSession.nogatiationId, qrSession.emi)}
                    style={styles.qrPrimaryBtn}
                  >
                    <Text style={styles.qrPrimaryBtnText}>Generate New QR</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {qrSession.status === 'paid' && (
              <View style={styles.qrCenter}>
                <View style={styles.paidCircle}>
                  <Ionicons name="checkmark-circle" size={38} color="#059669" />
                </View>
                <Text style={[styles.qrStateTitle, { color: '#065F46' }]}>
                  Payment Successful!
                </Text>
                <Text style={styles.mutedSmall}>
                  Installment #{qrSession.emi?.installmentNumber} (₹
                  {formatINR(qrSession.amount)}) captured & recorded.
                </Text>
                {qrSession.paymentId ? (
                  <Text style={styles.paymentIdBadge}>
                    Payment ID: {qrSession.paymentId}
                  </Text>
                ) : null}
                <TouchableOpacity
                  onPress={onDismissQr}
                  style={[styles.qrPrimaryBtn, { backgroundColor: '#059669', flex: 0, paddingHorizontal: 28 }]}
                >
                  <Text style={styles.qrPrimaryBtnText}>Done</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

interface PaymentReceiptModalProps {
  data: EmiReceiptData | null;
  onClose: () => void;
}

export const PaymentReceiptModal: React.FC<PaymentReceiptModalProps> = ({
  data,
  onClose,
}) => {
  if (!data) return null;

  const fields = deriveReceiptFields(data);
  const isReceiptApproved = Number(data.capture?.receipt_approve || 0) === 1;

  const handleShareReceipt = async () => {
    const text = [
      'SINGDHA SRIJON TOURS PVT LTD — CUSTOMER PAYMENT RECEIPT',
      `GSTIN: 19ABDCS1111P1Z7`,
      `Payment #: ${fields.paymentNumber}`,
      `Payment Date: ${fields.paymentDate}`,
      `Amount Paid: ₹${fields.amountFormatted} (${fields.amountInWords})`,
      `Mode: ${fields.paymentMode}`,
      `Reference #: ${fields.referenceNumber}`,
      `Customer: ${fields.customerName}`,
      `Description: ${fields.description}`,
      `Invoice #: ${fields.invoiceNumber} (${fields.invoiceDate})`,
      `Status: ${isReceiptApproved ? 'Receipt Approved' : 'Receipt Pending'}`,
    ].join('\n');
    try {
      await Share.share({ title: `Receipt ${fields.paymentNumber}`, message: text });
    } catch {
      // ignore cancel
    }
  };

  return (
    <Modal visible={!!data} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.receiptSheet}>
          <View style={styles.modalHeader}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Feather name="file-text" size={18} color={BRAND_ORANGE} />
              <Text style={styles.modalTitle}>Payment Receipt</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <TouchableOpacity onPress={handleShareReceipt} style={styles.sharePill}>
                <Feather name="share-2" size={13} color={BRAND_ORANGE} />
                <Text style={styles.sharePillText}>Share</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onClose} style={styles.iconBtn}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.receiptBody} showsVerticalScrollIndicator={false}>
            {/* Company Header */}
            <View style={styles.receiptCompanyBox}>
              <Text style={styles.companyName}>SINGDHA SRIJON TOURS PVT LTD</Text>
              <Text style={styles.companyAddr}>
                89, R.N. TAGORE ROAD, LALDIGHI, DIST - MURSHIDABAD{'\n'}
                BERHAMPORE, West Bengal - 742101
              </Text>
              <View style={styles.gstPill}>
                <Text style={styles.gstText}>GSTIN: 19ABDCS1111P1Z7</Text>
              </View>
            </View>

            <View style={styles.receiptBadgeRow}>
              <View style={styles.docTitlePill}>
                <Text style={styles.docTitleText}>CUSTOMER PAYMENT</Text>
              </View>
              {isReceiptApproved ? (
                <View style={styles.approvedSeal}>
                  <Ionicons name="checkmark-circle" size={13} color={BRAND_GREEN} />
                  <Text style={styles.approvedSealText}>RECEIPT APPROVED</Text>
                </View>
              ) : null}
            </View>

            {/* Amount Box */}
            <View style={styles.amountHero}>
              <Text style={styles.amountHeroLabel}>
                {fields.isCredit ? 'CREDIT PROCESS' : 'AMOUNT PAID'}
              </Text>
              <Text style={styles.amountHeroValue}>₹ {fields.amountFormatted}</Text>
              <Text style={styles.amountWords}>{fields.amountInWords}</Text>
            </View>

            {/* Metadata */}
            <View style={styles.receiptMetaCard}>
              <ReceiptRow label="Payment Date" value={fields.paymentDate} />
              <ReceiptRow label="Payment #" value={fields.paymentNumber} />
              <ReceiptRow label="Payment Mode" value={fields.paymentMode} />
              <ReceiptRow label="Reference #" value={fields.referenceNumber} />
              <ReceiptRow label="Received Into" value={fields.receivedInto} />
              <ReceiptRow label="Description" value={fields.description} />
            </View>

            {/* Paid By */}
            <View style={styles.receiptSectionCard}>
              <Text style={styles.receiptSectionHeading}>PAID BY</Text>
              <Text style={styles.paidByName}>{fields.customerName}</Text>
              {fields.customerAddress ? (
                <Text style={styles.paidBySub}>
                  {fields.customerAddress}
                  {fields.customerPincode ? ` - ${fields.customerPincode}` : ''}
                </Text>
              ) : null}
              {fields.customerPhone ? (
                <Text style={styles.paidBySub}>Phone: {fields.customerPhone}</Text>
              ) : null}
              {fields.customerEmail ? (
                <Text style={styles.paidBySub}>Email: {fields.customerEmail}</Text>
              ) : null}
            </View>

            {/* Invoice Details */}
            <View style={styles.receiptSectionCard}>
              <Text style={styles.receiptSectionHeading}>INVOICE DETAILS</Text>
              <ReceiptRow label="Invoice #" value={fields.invoiceNumber} />
              <ReceiptRow label="Invoice Date" value={fields.invoiceDate} />
              <ReceiptRow label="Invoice Amount" value={`₹ ${formatINR(fields.invoiceAmount)}`} />
              <ReceiptRow label="Payment Amount" value={`₹ ${fields.amountFormatted}`} bold />
            </View>

            <Text style={styles.receiptFooterNote}>
              This is a computer generated payment receipt.
            </Text>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const ReceiptRow = ({
  label,
  value,
  bold,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) => (
  <View style={styles.receiptRow}>
    <Text style={styles.receiptRowLabel}>{label}</Text>
    <Text style={[styles.receiptRowVal, bold && { color: BRAND_ORANGE, fontWeight: '800' }]}>
      {value || '-'}
    </Text>
  </View>
);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    width: '100%',
    padding: 16,
    maxHeight: '88%',
  },
  cardCompact: {
    maxWidth: 420,
  },
  cardLarge: {
    maxWidth: 500,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  iconBtn: {
    padding: 4,
  },
  methodOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  methodIconBox: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  methodSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 16,
  },
  cancelBtn: {
    alignSelf: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: '#F1F5F9',
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  switcherRow: {
    flexDirection: 'row',
    gap: 10,
  },
  switcherChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  switcherChipActive: {
    borderColor: BRAND_BLUE,
    backgroundColor: '#EFF6FF',
  },
  switcherTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
  },
  switcherSub: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  walletGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  walletStatBox: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 9,
    padding: 9,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  walletStatLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94A3B8',
  },
  walletStatVal: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
  errorBanner: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    padding: 10,
    width: '100%',
  },
  errorBannerText: {
    fontSize: 11,
    color: '#B91C1C',
    fontWeight: '600',
    lineHeight: 16,
  },
  creditSectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  emptyCreditsBox: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
  },
  mutedSmall: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  creditCard: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 11,
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  creditTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  creditUser: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1E293B',
  },
  creditMeta: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
  },
  creditTxnId: {
    fontSize: 10,
    color: '#64748B',
    fontFamily: 'monospace',
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  creditBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 8,
  },
  creditAmtLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  creditAvail: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  payFromThisBtn: {
    backgroundColor: BRAND_BLUE,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  payFromThisBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  walletFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    marginTop: 4,
  },
  walletFooterText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  qrCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  qrHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: BRAND_BLUE,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  qrHeaderTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  qrHeaderSub: {
    fontSize: 11,
    color: '#DBEAFE',
    fontWeight: '600',
  },
  qrCloseBtn: {
    padding: 4,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  qrBody: {
    padding: 18,
    alignItems: 'center',
  },
  qrCenter: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 12,
    width: '100%',
  },
  qrStateTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  amountPayableLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.7,
  },
  amountPayableVal: {
    fontSize: 24,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 10,
  },
  qrImageWrap: {
    width: '100%',
    maxWidth: 300,
    height: 300,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#DBEAFE',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    marginBottom: 10,
  },
  qrImage: {
    width: '100%',
    height: '100%',
  },
  qrScanHint: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    textAlign: 'center',
    marginBottom: 10,
  },
  waitingBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#DBEAFE',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginBottom: 8,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: BRAND_BLUE,
  },
  waitingText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  timerText: {
    fontSize: 12,
    fontWeight: '800',
    fontFamily: 'monospace',
    color: '#334155',
  },
  qrIdText: {
    fontSize: 10,
    color: '#94A3B8',
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  qrBtnRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 6,
  },
  qrSecondaryBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  qrSecondaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  qrPrimaryBtn: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    backgroundColor: BRAND_BLUE,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrPrimaryBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  paidCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentIdBadge: {
    fontSize: 11,
    fontFamily: 'monospace',
    backgroundColor: '#ECFDF5',
    color: '#047857',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  receiptSheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '100%',
    maxWidth: 460,
    maxHeight: '90%',
    padding: 16,
  },
  sharePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  sharePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: BRAND_ORANGE,
  },
  receiptBody: {
    paddingTop: 12,
    paddingBottom: 16,
    gap: 12,
  },
  receiptCompanyBox: {
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 10,
  },
  companyName: {
    fontSize: 14,
    fontWeight: '900',
    color: '#1E293B',
    textAlign: 'center',
  },
  companyAddr: {
    fontSize: 10,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 14,
  },
  gstPill: {
    marginTop: 6,
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
  },
  gstText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1E293B',
  },
  receiptBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  docTitlePill: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 16,
  },
  docTitleText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
    letterSpacing: 0.6,
  },
  approvedSeal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  approvedSealText: {
    fontSize: 10,
    fontWeight: '800',
    color: BRAND_GREEN,
  },
  amountHero: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  amountHeroLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: BRAND_ORANGE,
    letterSpacing: 0.7,
  },
  amountHeroValue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 2,
  },
  amountWords: {
    fontSize: 10,
    color: '#475569',
    textAlign: 'center',
    marginTop: 4,
    fontWeight: '600',
  },
  receiptMetaCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    gap: 7,
  },
  receiptSectionCard: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  receiptSectionHeading: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  paidByName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  paidBySub: {
    fontSize: 11,
    color: '#475569',
  },
  receiptRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
  },
  receiptRowLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  receiptRowVal: {
    fontSize: 11,
    color: '#1E293B',
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
  receiptFooterNote: {
    fontSize: 11,
    color: '#94A3B8',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 4,
  },
});
