// @ts-nocheck
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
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
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { WebView } from 'react-native-webview';
import { useDispatch, useSelector } from 'react-redux';
import {
  createRazorpayOrder,
  fetchMyTransactions,
  fetchWalletBalance,
} from '../../slice/transactionTopupSlice';
import { inr, formatAmount } from '../tour/components/helpers';
import { shadow } from '../tour/components/theme';

interface AgentWalletRechargeViewProps {
  onBack: () => void;
  navigation?: any;
  onViewHistory?: () => void;
}

const PRESET_AMOUNTS = [500, 1000, 2000, 5000, 10000];

export const AgentWalletRechargeView: React.FC<AgentWalletRechargeViewProps> = ({
  onBack,
  onViewHistory,
}) => {
  const dispatch = useDispatch();
  const { walletBalance, isBalanceLoading, isCreatingOrder } = useSelector(
    (state: any) => state.transactionTopup || {}
  );

  const [rechargeAmount, setRechargeAmount] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // In-app WebView payment modal
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [isWebViewOpen, setIsWebViewOpen] = useState(false);
  const [webViewLoading, setWebViewLoading] = useState(true);

  const loadBalance = useCallback(async () => {
    dispatch(fetchWalletBalance() as any);
  }, [dispatch]);

  useEffect(() => {
    loadBalance();
  }, [loadBalance]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadBalance();
    setRefreshing(false);
  }, [loadBalance]);

  const currentBal =
    walletBalance?.availableBalance !== undefined
      ? Number(walletBalance.availableBalance)
      : typeof walletBalance === 'number'
      ? walletBalance
      : 0;

  const handleSelectPreset = (amt: number) => {
    setRechargeAmount(String(amt));
  };

  const handleProceedToPay = async () => {
    const num = parseFloat(rechargeAmount);
    if (!num || num <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid recharge amount greater than ₹0.');
      return;
    }

    try {
      const res = await dispatch(createRazorpayOrder(num) as any).unwrap();
      if (res?.success && res.paymentUrl) {
        setPaymentUrl(res.paymentUrl);
        setIsWebViewOpen(true);
      } else {
        Alert.alert('Payment Initiation Failed', res?.msg || 'Could not generate payment link.');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || String(err) || 'Failed to initiate payment.');
    }
  };

  const handleOpenExternalBrowser = async () => {
    if (paymentUrl) {
      try {
        await Linking.openURL(paymentUrl);
      } catch (e) {
        Alert.alert('Error', 'Unable to open browser.');
      }
    }
  };

  const handlePaymentCompleted = (success: boolean) => {
    setIsWebViewOpen(false);
    setPaymentUrl(null);
    setRechargeAmount('');
    dispatch(fetchWalletBalance() as any);
    dispatch(fetchMyTransactions() as any);

    if (success) {
      Alert.alert('Wallet Recharged', 'Your wallet has been recharged successfully!', [
        {
          text: 'View History',
          onPress: () => onViewHistory && onViewHistory(),
        },
        { text: 'OK' },
      ]);
    } else {
      Alert.alert('Payment Incomplete', 'Payment was cancelled or failed.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Top Header */}
      <View style={styles.topNav}>
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          style={styles.backBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Feather name="arrow-left" size={20} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Agent Wallet Recharge</Text>
        <View style={styles.navPlaceholder} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#EA580C']}
          />
        }
      >
        {/* Top Orange Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Agent Wallet Recharge</Text>
          <Text style={styles.bannerSubtitle}>
            Review all recent transactions.
          </Text>
        </View>

        {/* Current Balance Card */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <View style={styles.walletIconCircle}>
              <Ionicons name="wallet-outline" size={22} color="#EA580C" />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.balanceLabel}>CURRENT WALLET BALANCE</Text>
              <Text style={styles.balanceAmount}>
                {isBalanceLoading ? 'Loading...' : `₹${formatAmount(currentBal)}`}
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={loadBalance}
              style={styles.refreshIconBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="refresh-cw" size={15} color="#64748B" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Recharge Form Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Instant Wallet Top-up</Text>
          <Text style={styles.cardSubtitle}>
            Please enter the amount you want to recharge
          </Text>

          <View style={styles.divider} />

          {/* Amount Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>
              Recharge Amount (Rs.) <Text style={styles.required}>*</Text>
            </Text>
            <View style={styles.inputBox}>
              <Text style={styles.currencyPrefix}>₹</Text>
              <TextInput
                style={styles.amountInput}
                placeholder="Enter Recharge Amount"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
                value={rechargeAmount}
                onChangeText={setRechargeAmount}
              />
              {rechargeAmount.length > 0 && (
                <TouchableOpacity
                  onPress={() => setRechargeAmount('')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Feather name="x-circle" size={18} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Preset Quick Chips */}
          <Text style={styles.presetLabel}>Quick Select Amount:</Text>
          <View style={styles.presetRow}>
            {PRESET_AMOUNTS.map((amt) => {
              const isSelected = rechargeAmount === String(amt);
              return (
                <TouchableOpacity
                  key={amt}
                  activeOpacity={0.75}
                  style={[
                    styles.presetChip,
                    isSelected && styles.presetChipActive,
                  ]}
                  onPress={() => handleSelectPreset(amt)}
                >
                  <Text
                    style={[
                      styles.presetChipText,
                      isSelected && styles.presetChipTextActive,
                    ]}
                  >
                    +₹{formatAmount(amt)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Actions */}
          <View style={styles.buttonsRow}>
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.cancelBtn}
              onPress={() => setRechargeAmount('')}
              disabled={isCreatingOrder}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              style={[
                styles.proceedBtn,
                isCreatingOrder && { opacity: 0.7 },
              ]}
              onPress={handleProceedToPay}
              disabled={isCreatingOrder}
            >
              {isCreatingOrder ? (
                <>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={styles.proceedBtnText}>Creating Order...</Text>
                </>
              ) : (
                <>
                  <Feather name="shield" size={16} color="#FFFFFF" />
                  <Text style={styles.proceedBtnText}>Proceed to Pay</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Security Banner */}
        <View style={styles.securityBox}>
          <MaterialCommunityIcons name="shield-check" size={20} color="#059669" />
          <Text style={styles.securityText}>
            Secured by Razorpay. Supports UPI (Google Pay, PhonePe, Paytm), Debit/Credit Cards & NetBanking.
          </Text>
        </View>
      </ScrollView>

      {/* RAZORPAY IN-APP WEBVIEW PAYMENT MODAL */}
      <Modal
        visible={isWebViewOpen}
        animationType="slide"
        onRequestClose={() => {
          Alert.alert('Cancel Payment', 'Are you sure you want to exit the payment process?', [
            { text: 'Continue Payment', style: 'cancel' },
            {
              text: 'Exit',
              style: 'destructive',
              onPress: () => handlePaymentCompleted(false),
            },
          ]);
        }}
      >
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <View style={styles.webViewContainer}>
          {/* WebView Header */}
          <View style={styles.webViewHeader}>
            <TouchableOpacity
              onPress={() => {
                Alert.alert(
                  'Close Payment',
                  'Did you complete the payment?',
                  [
                    { text: 'Yes, Completed', onPress: () => handlePaymentCompleted(true) },
                    { text: 'No, Cancel', onPress: () => handlePaymentCompleted(false), style: 'destructive' },
                    { text: 'Continue', style: 'cancel' },
                  ]
                );
              }}
              style={styles.webViewCloseBtn}
            >
              <Feather name="x" size={20} color="#1E293B" />
            </TouchableOpacity>

            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text style={styles.webViewTitle}>Razorpay Secure Checkout</Text>
              <Text style={styles.webViewSubtitle}>Amount: ₹{rechargeAmount}</Text>
            </View>

            <TouchableOpacity
              onPress={handleOpenExternalBrowser}
              style={styles.webViewBrowserBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="external-link" size={18} color="#EA580C" />
            </TouchableOpacity>
          </View>

          {/* Loading Indicator */}
          {webViewLoading && (
            <View style={styles.webViewLoader}>
              <ActivityIndicator size="large" color="#EA580C" />
              <Text style={styles.webViewLoaderText}>Loading Secure Payment Gateway...</Text>
            </View>
          )}

          {/* WebView */}
          {paymentUrl && (
            <WebView
              source={{ uri: paymentUrl }}
              style={styles.webView}
              onLoadStart={() => setWebViewLoading(true)}
              onLoadEnd={() => setWebViewLoading(false)}
              javaScriptEnabled
              domStorageEnabled
              onNavigationStateChange={(navState) => {
                const url = navState.url.toLowerCase();
                // Check if callback returned success or fail
                if (url.includes('recharge=success') || url.includes('/payment-callback')) {
                  setTimeout(() => handlePaymentCompleted(true), 1500);
                } else if (url.includes('recharge=failed') || url.includes('payment_failed')) {
                  setTimeout(() => handlePaymentCompleted(false), 1500);
                }
              }}
            />
          )}
        </View>
      </Modal>
    </KeyboardAvoidingView>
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
    padding: 16,
    paddingBottom: 36,
  },
  banner: {
    backgroundColor: '#EA580C',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    marginBottom: 16,
  },
  bannerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#FED7AA',
    marginTop: 2,
  },
  balanceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FED7AA',
    ...shadow,
    elevation: 2,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  balanceAmount: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  refreshIconBtn: {
    padding: 6,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...shadow,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  cardSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 14,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  required: {
    color: '#DC2626',
    fontWeight: '700',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FED7AA',
    borderRadius: 14,
    backgroundColor: '#FFFBF5',
    paddingHorizontal: 14,
  },
  currencyPrefix: {
    fontSize: 18,
    fontWeight: '800',
    color: '#EA580C',
    marginRight: 8,
  },
  amountInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  presetLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 8,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  presetChipActive: {
    backgroundColor: '#FFF7ED',
    borderColor: '#EA580C',
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  presetChipTextActive: {
    color: '#EA580C',
    fontWeight: '700',
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#64748B',
  },
  proceedBtn: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...shadow,
    elevation: 3,
  },
  proceedBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  securityBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  securityText: {
    flex: 1,
    fontSize: 11.5,
    color: '#065F46',
    lineHeight: 16,
  },
  webViewContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  webViewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? Math.max(StatusBar.currentHeight || 0, 36) + 16 : 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  webViewCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webViewTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  webViewSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
  },
  webViewBrowserBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webViewLoader: {
    position: 'absolute',
    top: 80,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
    padding: 20,
  },
  webViewLoaderText: {
    marginTop: 10,
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
  },
  webView: {
    flex: 1,
  },
});
