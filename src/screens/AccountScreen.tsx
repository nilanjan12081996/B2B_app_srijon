// @ts-nocheck
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import { performLogout, getVendorProfile } from '../slice/authSlice';
import api from '../utils/axiosConfig';
import { BottomNavBar } from './tour/components/BottomNavBar';
import { Header } from './tour/components/Header';
import { fmtDate, inr, formatAmount } from './tour/components/helpers';
import { C, shadow } from './tour/components/theme';
import { MenuSheet } from './tour/sheets/MenuSheet';
import { InvoicesView } from './account/InvoicesView';
import { CustomerPaymentsView } from './account/CustomerPaymentsView';
import { ProposalsView } from './account/ProposalsView';
import { QuotationsView } from './account/QuotationsView';
import { BookingVoucherView } from './account/BookingVoucherView';
import { DebitNotesView } from './account/DebitNotesView';
import { CreditNotesView } from './account/CreditNotesView';
import { RefundsView } from './account/RefundsView';
import { StatementView } from './account/StatementView';
import { CustomerBankDetailsView } from './account/CustomerBankDetailsView';
import { BankEditingView } from './account/BankEditingView';
import { CompanyBankDetailsView } from './account/CompanyBankDetailsView';
import { AgentWalletRechargeView } from './account/AgentWalletRechargeView';
import { ViewRechargeHistoryView } from './account/ViewRechargeHistoryView';
import { ViewFailedRechargeHistoryView } from './account/ViewFailedRechargeHistoryView';

interface SectionItem {
  id: string;
  label: string;
  iconName: string;
  iconType: 'ionicons' | 'material' | 'feather';
  section: string;
}

export default function AccountScreen({ navigation }: any) {
  const dispatch = useDispatch();
  const { user } = useSelector((state: any) => state.auth);

  const [refreshing, setRefreshing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSubView, setActiveSubView] = useState<
    | 'invoices'
    | 'customer_payments'
    | 'proposals'
    | 'quotations'
    | 'booking_voucher'
    | 'debit_notes'
    | 'credit_notes'
    | 'refunds'
    | 'statement'
    | 'customer_bank'
    | 'bank_editing'
    | 'company_bank'
    | 'agent_wallet'
    | 'recharge_history'
    | 'failed_recharge'
    | null
  >(null);

  // Data states
  const [balance, setBalance] = useState<number | null>(null);
  const [bankDetails, setBankDetails] = useState<any | null>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [refunds, setRefunds] = useState<any[]>([]);

  // Modal states
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [modalTitle, setModalTitle] = useState<string>('');
  const [modalLoading, setModalLoading] = useState<boolean>(false);

  const fetchData = useCallback(async () => {
    try {
      // 1. Balance
      api.get('customer-api/transaction/balance').then(res => {
        if (res.data?.success && res.data?.data) {
          setBalance(Number(res.data.data.availableBalance) || 0);
        }
      }).catch(() => {});

      // 2. Bank Details
      api.get('customer-api/payments/get-bank-details').then(res => {
        if (res.data?.success && res.data?.data) {
          setBankDetails(res.data.data);
        }
      }).catch(() => {});

      // 3. Transactions
      api.get('customer-api/transaction/read-wallet').then(res => {
        if (res.data?.success && Array.isArray(res.data?.data)) {
          setTransactions(res.data.data);
        }
      }).catch(() => {});

      // 4. Refunds
      api.get('customer-api/payments/get-refund-data').then(res => {
        if (res.data?.success && Array.isArray(res.data?.data)) {
          setRefunds(res.data.data);
        }
      }).catch(() => {});
    } catch (e) {
      console.log('Account fetch error:', e);
    }
  }, []);

  useEffect(() => {
    dispatch(getVendorProfile() as any);
    fetchData();
  }, [dispatch, fetchData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  const handleLogout = useCallback(() => {
    setMenuOpen(false);
    dispatch(performLogout() as any);
  }, [dispatch]);

  // Handle click on any item in any section
  const handleItemPress = (item: SectionItem) => {
    setModalTitle(item.label);

    if (item.id === 'invoices') {
      setActiveSubView('invoices');
      return;
    }

    if (item.id === 'customer_payments') {
      setActiveSubView('customer_payments');
      return;
    }

    if (item.id === 'proposals') {
      setActiveSubView('proposals');
      return;
    }

    if (item.id === 'quotations') {
      setActiveSubView('quotations');
      return;
    }

    if (item.id === 'booking_voucher') {
      setActiveSubView('booking_voucher');
      return;
    }

    if (item.id === 'debit_notes') {
      setActiveSubView('debit_notes');
      return;
    }

    if (item.id === 'credit_notes') {
      setActiveSubView('credit_notes');
      return;
    }

    if (item.id === 'settings') {
      setActiveModal('settings');
      return;
    }

    if (item.id === 'notifications') {
      setActiveModal('notifications');
      return;
    }

    if (item.id === 'customer_bank' || item.id === 'vendor_bank') {
      setActiveSubView('customer_bank');
      return;
    }

    if (item.id === 'bank_editing') {
      setActiveSubView('bank_editing');
      return;
    }

    if (item.id === 'company_bank') {
      setActiveSubView('company_bank');
      return;
    }

    if (item.id === 'statement') {
      setActiveSubView('statement');
      return;
    }

    if (item.id === 'agent_wallet') {
      setActiveSubView('agent_wallet');
      return;
    }

    if (item.id === 'recharge_history') {
      setActiveSubView('recharge_history');
      return;
    }

    if (item.id === 'failed_recharge') {
      setActiveSubView('failed_recharge');
      return;
    }

    if (item.id === 'refunds') {
      setActiveSubView('refunds');
      return;
    }

    // Default info dialog for Invoices, Vendor Payments, Debit Notes, Credit Notes
    setActiveModal(item.id);
  };

  const renderIcon = (item: SectionItem) => {
    const size = 26;
    const color = '#EA580C';

    if (item.iconType === 'material') {
      return <MaterialCommunityIcons name={item.iconName} size={size} color={color} />;
    }
    if (item.iconType === 'feather') {
      return <Feather name={item.iconName} size={size} color={color} />;
    }
    return <Ionicons name={item.iconName} size={size} color={color} />;
  };

  // Section configs exactly matching the user's images
  const sections: {
    title: string;
    items: SectionItem[];
  }[] = [
    {
      title: 'Account',
      items: [
        {
          id: 'invoices',
          label: 'Invoices',
          iconName: 'receipt-outline',
          iconType: 'ionicons',
          section: 'Account',
        },
        {
          id: 'customer_payments',
          label: 'Customer\nPayments',
          iconName: 'card-outline',
          iconType: 'ionicons',
          section: 'Account',
        },
        {
          id: 'proposals',
          label: 'Proposals',
          iconName: 'bank-outline',
          iconType: 'material',
          section: 'Account',
        },
        {
          id: 'quotations',
          label: 'Quotations',
          iconName: 'reader-outline',
          iconType: 'ionicons',
          section: 'Account',
        },
        {
          id: 'booking_voucher',
          label: 'Booking\nVoucher',
          iconName: 'ticket-outline',
          iconType: 'ionicons',
          section: 'Account',
        },
        {
          id: 'debit_notes',
          label: 'Debit Notes',
          iconName: 'document-text-outline',
          iconType: 'ionicons',
          section: 'Account',
        },
        {
          id: 'credit_notes',
          label: 'Credit Notes',
          iconName: 'document-attach-outline',
          iconType: 'ionicons',
          section: 'Account',
        },
        {
          id: 'refunds',
          label: 'Refunds',
          iconName: 'cash-outline',
          iconType: 'ionicons',
          section: 'Account',
        },
      ],
    },
    {
      title: 'View Ledger',
      items: [
        {
          id: 'statement',
          label: 'Statement',
          iconName: 'wallet-outline',
          iconType: 'ionicons',
          section: 'View Ledger',
        },
      ],
    },
    {
      title: 'Bank Details',
      items: [
        {
          id: 'customer_bank',
          label: 'Customer Bank\nDetails',
          iconName: 'bank-outline',
          iconType: 'material',
          section: 'Bank Details',
        },
        {
          id: 'bank_editing',
          label: 'Bank Editing',
          iconName: 'edit-3',
          iconType: 'feather',
          section: 'Bank Details',
        },
        {
          id: 'company_bank',
          label: 'Company Bank\nDetails',
          iconName: 'shield-checkmark-outline',
          iconType: 'ionicons',
          section: 'Bank Details',
        },
      ],
    },
    {
      title: 'Wallet Topup',
      items: [
        {
          id: 'agent_wallet',
          label: 'Agent Wallet\nRecharge',
          iconName: 'wallet-outline',
          iconType: 'ionicons',
          section: 'Wallet Topup',
        },
        {
          id: 'recharge_history',
          label: 'View Recharge\nHistory',
          iconName: 'time-outline',
          iconType: 'ionicons',
          section: 'Wallet Topup',
        },
        {
          id: 'failed_recharge',
          label: 'View Failed\nRecharge History',
          iconName: 'close-circle-outline',
          iconType: 'ionicons',
          section: 'Wallet Topup',
        },
      ],
    },
    {
      title: 'Other',
      items: [
        {
          id: 'notifications',
          label: 'Notifications',
          iconName: 'notifications-outline',
          iconType: 'ionicons',
          section: 'Other',
        },
        {
          id: 'settings',
          label: 'Settings',
          iconName: 'settings-outline',
          iconType: 'ionicons',
          section: 'Other',
        },
      ],
    },
  ];

  if (activeSubView === 'invoices') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <InvoicesView
          onBack={() => setActiveSubView(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'customer_payments') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <CustomerPaymentsView
          onBack={() => setActiveSubView(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'proposals') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <ProposalsView
          onBack={() => setActiveSubView(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'quotations') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <QuotationsView
          onBack={() => setActiveSubView(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'booking_voucher') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <BookingVoucherView
          onBack={() => setActiveSubView(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'debit_notes') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <DebitNotesView
          onBack={() => setActiveSubView(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'credit_notes') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <CreditNotesView
          onBack={() => setActiveSubView(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'refunds') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <RefundsView
          onBack={() => setActiveSubView(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'statement') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <StatementView
          onBack={() => setActiveSubView(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'customer_bank') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <CustomerBankDetailsView
          onBack={() => setActiveSubView(null)}
          onEdit={() => setActiveSubView('bank_editing')}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'bank_editing') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <BankEditingView
          onBack={() => setActiveSubView('customer_bank')}
          onSuccess={() => setActiveSubView('customer_bank')}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'company_bank') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <CompanyBankDetailsView
          onBack={() => setActiveSubView(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'agent_wallet') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <AgentWalletRechargeView
          onBack={() => setActiveSubView(null)}
          onViewHistory={() => setActiveSubView('recharge_history')}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'recharge_history') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <ViewRechargeHistoryView
          onBack={() => setActiveSubView(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (activeSubView === 'failed_recharge') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <ViewFailedRechargeHistoryView
          onBack={() => setActiveSubView(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="account" navigation={navigation} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <Header onMenuPress={() => setMenuOpen(true)} />

      <ScrollView
        style={styles.flex1}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[C.primary]}
          />
        }
      >
        {sections.map(sec => (
          <View key={sec.title} style={styles.card}>
            {/* Section Header with Left Orange Bar */}
            <View style={styles.sectionHeader}>
              <View style={styles.accentBar} />
              <Text style={styles.sectionTitle}>{sec.title}</Text>
            </View>

            {/* Grid of Items */}
            <View style={styles.grid}>
              {sec.items.map(item => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.gridItem}
                  activeOpacity={0.7}
                  onPress={() => handleItemPress(item)}
                >
                  <View style={styles.iconCircle}>
                    {renderIcon(item)}
                  </View>
                  <Text style={styles.itemLabel} numberOfLines={2}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Detail / Action Modal */}
      {activeModal && (
        <Modal
          visible={!!activeModal}
          transparent
          animationType="fade"
          onRequestClose={() => setActiveModal(null)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>{modalTitle}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => setActiveModal(null)}
                  style={styles.closeBtn}
                >
                  <Ionicons name="close" size={20} color="#64748B" />
                </TouchableOpacity>
              </View>

              <ScrollView
                showsVerticalScrollIndicator={false}
                style={{ maxHeight: 380 }}
              >
                {activeModal === 'agent_wallet' && (
                  <View style={styles.modalBody}>
                    <View style={styles.balanceBadge}>
                      <Text style={styles.balanceBadgeLabel}>AVAILABLE WALLET BALANCE</Text>
                      <Text style={styles.balanceBadgeVal}>
                        ₹{formatAmount(balance || 0)}
                      </Text>
                    </View>
                    <Text style={styles.modalText}>
                      To recharge your wallet or apply for credit extension, please submit a top-up request or contact your partner relationship manager.
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => {
                        Alert.alert('Recharge Request', 'Recharge portal is currently accepting online transfers & UPI. Please contact support to enable instant auto-credit.');
                      }}
                      style={styles.primaryModalBtn}
                    >
                      <Text style={styles.primaryModalBtnText}>Request Recharge</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {activeModal === 'statement' && (
                  <View style={styles.modalBody}>
                    {transactions.length === 0 ? (
                      <View style={styles.emptyModalBox}>
                        <Ionicons name="receipt-outline" size={40} color="#CBD5E1" />
                        <Text style={styles.emptyModalTitle}>No records in statement</Text>
                        <Text style={styles.emptyModalSub}>
                          Recent wallet credits, debits and invoices will appear here once processed.
                        </Text>
                      </View>
                    ) : (
                      transactions.map((tx, i) => (
                        <View key={tx.id || i} style={styles.txRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.txTitle}>
                              {tx.description || tx.remark || 'Transaction'}
                            </Text>
                            <Text style={styles.txSub}>
                              {tx.createdAt ? fmtDate(new Date(tx.createdAt)) : ''} · ID #{tx.id}
                            </Text>
                          </View>
                          <Text
                            style={[
                              styles.txAmount,
                              {
                                color:
                                  tx.transactionType === 'Credit'
                                    ? '#15803D'
                                    : '#B91C1C',
                              },
                            ]}
                          >
                            {tx.transactionType === 'Credit' ? '+' : '-'}₹
                            {inr(Number(tx.pAmmount || tx.amount || 0))}
                          </Text>
                        </View>
                      ))
                    )}
                  </View>
                )}

                {activeModal === 'failed_recharge' && (
                  <View style={styles.modalBody}>
                    <View style={styles.emptyModalBox}>
                      <Ionicons name="checkmark-circle-outline" size={40} color="#16A34A" />
                      <Text style={styles.emptyModalTitle}>No Failed Recharges</Text>
                      <Text style={styles.emptyModalSub}>
                        All your recharge attempts were successful or none recorded.
                      </Text>
                    </View>
                  </View>
                )}

                {activeModal === 'bank_details' && (
                  <View style={styles.modalBody}>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Account Name</Text>
                      <Text style={styles.infoValue}>
                        {bankDetails?.accountName || user?.vName || user?.vCompanyName || 'TestB2B'}
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Bank Name</Text>
                      <Text style={styles.infoValue}>
                        {bankDetails?.bankName || 'State Bank of India'}
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>Account Number</Text>
                      <Text style={styles.infoValue}>
                        {bankDetails?.accountNumber || '••••••••1234'}
                      </Text>
                    </View>
                    <View style={styles.infoRow}>
                      <Text style={styles.infoLabel}>IFSC Code</Text>
                      <Text style={styles.infoValue}>
                        {bankDetails?.ifscCode || 'SBIN0001234'}
                      </Text>
                    </View>
                  </View>
                )}

                {activeModal === 'bank_editing' && (
                  <View style={styles.modalBody}>
                    <Text style={styles.modalText}>
                      To update your registered bank account details for settlement, please submit KYC verified document proof to compliance.
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => {
                        setActiveModal(null);
                        navigation.navigate('MyProfile');
                      }}
                      style={styles.primaryModalBtn}
                    >
                      <Text style={styles.primaryModalBtnText}>Go to Profile & Documents</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {activeModal === 'refunds' && (
                  <View style={styles.modalBody}>
                    {refunds.length === 0 ? (
                      <View style={styles.emptyModalBox}>
                        <Ionicons name="refresh-circle-outline" size={40} color="#CBD5E1" />
                        <Text style={styles.emptyModalTitle}>No Refund Records</Text>
                        <Text style={styles.emptyModalSub}>
                          Any cancellation refunds processed for bookings will appear here.
                        </Text>
                      </View>
                    ) : (
                      refunds.map((r, i) => (
                        <View key={r.id || i} style={styles.txRow}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.txTitle}>Refund #{r.id}</Text>
                            <Text style={styles.txSub}>Status: {r.status || 'Processed'}</Text>
                          </View>
                          <Text style={[styles.txAmount, { color: '#15803D' }]}>
                            ₹{formatAmount(r.amount || 0)}
                          </Text>
                        </View>
                      ))
                    )}
                  </View>
                )}

                {activeModal === 'notifications' && (
                  <View style={styles.modalBody}>
                    <View style={styles.emptyModalBox}>
                      <Ionicons name="notifications-off-outline" size={40} color="#CBD5E1" />
                      <Text style={styles.emptyModalTitle}>No New Notifications</Text>
                      <Text style={styles.emptyModalSub}>
                        You are all caught up! Booking updates and alerts will be listed here.
                      </Text>
                    </View>
                  </View>
                )}

                {activeModal === 'settings' && (
                  <View style={styles.modalBody}>
                    <TouchableOpacity
                      style={styles.settingsRow}
                      activeOpacity={0.7}
                      onPress={() => {
                        setActiveModal(null);
                        navigation.navigate('ChangePassword');
                      }}
                    >
                      <Ionicons name="lock-closed-outline" size={20} color={C.primary} />
                      <Text style={styles.settingsLabel}>Change Password</Text>
                      <Feather name="chevron-right" size={16} color="#94A3B8" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.settingsRow}
                      activeOpacity={0.7}
                      onPress={() => {
                        setActiveModal(null);
                        navigation.navigate('MyProfile');
                      }}
                    >
                      <Ionicons name="person-outline" size={20} color={C.primary} />
                      <Text style={styles.settingsLabel}>Profile & Company Details</Text>
                      <Feather name="chevron-right" size={16} color="#94A3B8" />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.settingsRow}
                      activeOpacity={0.7}
                      onPress={() => {
                        setActiveModal(null);
                        handleLogout();
                      }}
                    >
                      <Ionicons name="log-out-outline" size={20} color="#DC2626" />
                      <Text style={[styles.settingsLabel, { color: '#DC2626' }]}>
                        Log Out
                      </Text>
                      <Feather name="chevron-right" size={16} color="#94A3B8" />
                    </TouchableOpacity>
                  </View>
                )}

                {/* Generic view for Invoices, Customer Payments, Proposals, Quotations, Booking Voucher, Debit Notes, Credit Notes */}
                {(activeModal === 'invoices' ||
                  activeModal === 'customer_payments' ||
                  activeModal === 'proposals' ||
                  activeModal === 'quotations' ||
                  activeModal === 'booking_voucher' ||
                  activeModal === 'debit_notes' ||
                  activeModal === 'credit_notes') && (
                  <View style={styles.modalBody}>
                    <View style={styles.emptyModalBox}>
                      <Ionicons name="document-text-outline" size={40} color="#CBD5E1" />
                      <Text style={styles.emptyModalTitle}>No {modalTitle} Available</Text>
                      <Text style={styles.emptyModalSub}>
                        Currently there are no {modalTitle.toLowerCase()} registered under your B2B agency account.
                      </Text>
                    </View>
                  </View>
                )}
              </ScrollView>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setActiveModal(null)}
                style={styles.modalCloseBtn}
              >
                <Text style={styles.modalCloseBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}

      {/* Menu Sheet */}
      <MenuSheet
        visible={menuOpen}
        favCount={0}
        onClose={() => setMenuOpen(false)}
        onSaved={() => {
          setMenuOpen(false);
          navigation.navigate('Home', { favOnly: true });
        }}
        onProfile={() => {
          setMenuOpen(false);
          navigation.navigate('MyProfile');
        }}
        onUtility={() => {
          setMenuOpen(false);
          navigation.navigate('Utility');
        }}
        onLogout={handleLogout}
      />

      {/* Fixed Bottom Navigation Bar */}
      <BottomNavBar activeTab="account" navigation={navigation} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  flex1: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...shadow,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  accentBar: {
    width: 4,
    height: 18,
    borderRadius: 2,
    backgroundColor: '#EA580C',
    marginRight: 10,
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  gridItem: {
    width: '33.333%',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginBottom: 18,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#1E293B',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    paddingVertical: 10,
  },
  balanceBadge: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  balanceBadgeLabel: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  balanceBadgeVal: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 4,
  },
  modalText: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 19,
    marginBottom: 16,
  },
  primaryModalBtn: {
    backgroundColor: C.primary,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryModalBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyModalBox: {
    paddingVertical: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyModalTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 10,
  },
  emptyModalSub: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 20,
    lineHeight: 17,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  txTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  txSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  txAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoLabel: {
    fontSize: 12.5,
    color: '#64748B',
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  settingsLabel: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    marginLeft: 12,
  },
  modalCloseBtn: {
    backgroundColor: '#F1F5F9',
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  modalCloseBtnText: {
    color: '#475569',
    fontSize: 14,
    fontWeight: '700',
  },
});
