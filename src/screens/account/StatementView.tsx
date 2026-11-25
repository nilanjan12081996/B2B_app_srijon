// @ts-nocheck
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Modal,
  NativeModules,
  Platform,
  RefreshControl,
  ScrollView,
  Share,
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
import { useDispatch, useSelector } from 'react-redux';
import { WebView } from 'react-native-webview';
import { getVendorStatementReport } from '../../slice/infoSlice';
import { getVendorProfile, getVendorAddress } from '../../slice/authSlice';
import { SRIJON_LOGO_BASE64 } from '../../assets/logoBase64';
import { shadow } from '../tour/components/theme';

interface StatementViewProps {
  onBack: () => void;
  navigation?: any;
}

const RANGES = [
  'Today',
  'This Week',
  'This Month',
  'This Quarter',
  'This Year',
  'Yesterday',
  'Previous Week',
  'Previous Month',
  'Previous Quarter',
  'Previous Year',
  'Custom',
];

const FILTERS = ['All', 'Paid', 'Unpaid', 'Overdue'];

const formatCurrency = (val: any) => {
  if (val === null || val === undefined) return '---';
  const num = parseFloat(val);
  if (isNaN(num) || num === 0) return '₹0.00';
  const sign = num < 0 ? '-' : '';
  return `${sign}₹${Math.abs(num).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatDate = (dateStr: any) => {
  if (!dateStr) return '---';
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? String(dateStr) : d.toLocaleDateString('en-GB');
  } catch (e) {
    return String(dateStr);
  }
};

const formatDateIso = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const StatementView: React.FC<StatementViewProps> = ({ onBack }) => {
  const dispatch = useDispatch();

  // Redux state
  const { user, address: vendorAddress } = useSelector((state: any) => state.auth);
  const { statementReport, statementLoading } = useSelector(
    (state: any) => state.info
  );

  const printWebViewRef = useRef<WebView>(null);

  // States
  const [selectedRange, setSelectedRange] = useState('This Month');
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [searchStr, setSearchStr] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [viewMode, setViewMode] = useState<'card' | 'document'>('card');

  // Modals
  const [rangeModalOpen, setRangeModalOpen] = useState(false);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [customDateModalOpen, setCustomDateModalOpen] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [actionMenuOpen, setActionMenuOpen] = useState(false);

  // Dynamic Date calculation
  const today = useMemo(() => new Date(), []);
  const [fromDate, setFromDate] = useState<Date>(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [toDate, setToDate] = useState<Date>(today);

  // Custom date string inputs (YYYY-MM-DD)
  const [customFromStr, setCustomFromStr] = useState(formatDateIso(fromDate));
  const [customToStr, setCustomToStr] = useState(formatDateIso(toDate));

  // 1. Fetch Profile & Address on Mount
  useEffect(() => {
    dispatch(getVendorProfile() as any);
    dispatch(getVendorAddress() as any);
  }, [dispatch]);

  // 2. Calculate Date Ranges Dynamically based on selectedRange
  useEffect(() => {
    const now = new Date();
    let start: Date | null = null;
    let end: Date = now;

    if (selectedRange !== 'Custom') {
      switch (selectedRange) {
        case 'Today':
          start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          end = now;
          break;
        case 'This Week': {
          const day = now.getDay();
          const diff = now.getDate() - day + (day === 0 ? -6 : 1);
          start = new Date(now.getFullYear(), now.getMonth(), diff);
          end = now;
          break;
        }
        case 'This Month':
          start = new Date(now.getFullYear(), now.getMonth(), 1);
          end = now;
          break;
        case 'This Quarter': {
          const qMonth = Math.floor(now.getMonth() / 3) * 3;
          start = new Date(now.getFullYear(), qMonth, 1);
          end = now;
          break;
        }
        case 'This Year':
          start = new Date(now.getFullYear(), 0, 1);
          end = now;
          break;
        case 'Yesterday': {
          const y = new Date(now);
          y.setDate(y.getDate() - 1);
          start = new Date(y.getFullYear(), y.getMonth(), y.getDate());
          end = new Date(y.getFullYear(), y.getMonth(), y.getDate(), 23, 59, 59);
          break;
        }
        case 'Previous Week': {
          const day = now.getDay();
          const currentMon = now.getDate() - day + (day === 0 ? -6 : 1);
          start = new Date(now.getFullYear(), now.getMonth(), currentMon - 7);
          end = new Date(now.getFullYear(), now.getMonth(), currentMon - 1, 23, 59, 59);
          break;
        }
        case 'Previous Month':
          start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
          break;
        case 'Previous Quarter': {
          const prevQMonth = Math.floor((now.getMonth() - 3) / 3) * 3;
          start = new Date(now.getFullYear(), prevQMonth, 1);
          end = new Date(now.getFullYear(), prevQMonth + 3, 0, 23, 59, 59);
          break;
        }
        case 'Previous Year':
          start = new Date(now.getFullYear() - 1, 0, 1);
          end = new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59);
          break;
        default:
          start = new Date(now.getFullYear(), now.getMonth(), 1);
          end = now;
          break;
      }

      if (start && end) {
        setFromDate(start);
        setToDate(end);
        setCustomFromStr(formatDateIso(start));
        setCustomToStr(formatDateIso(end));
      }
    }
  }, [selectedRange]);

  // 3. Fetch Statement when fromDate or toDate changes
  const fetchStatement = useCallback(async () => {
    if (fromDate && toDate) {
      const formattedStart = formatDateIso(fromDate);
      const formattedEnd = formatDateIso(toDate);
      try {
        await dispatch(
          getVendorStatementReport({
            startDate: formattedStart,
            endDate: formattedEnd,
          }) as any
        );
      } catch (e) {
        console.log('Error fetching statement:', e);
      }
    }
  }, [fromDate, toDate, dispatch]);

  useEffect(() => {
    fetchStatement();
  }, [fetchStatement]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchStatement();
    setRefreshing(false);
  };

  // Extract Summary & Records safely
  const statementSummary = statementReport?.accountSummary || {};
  const statementRecords: any[] = statementReport?.data || [];

  const {
    openingBalance = 0,
    billedAmount = 0,
    amountPaid = 0,
    balanceDue = 0,
  } = statementSummary;

  const profileData = user || {};

  const customerName =
    profileData?.businessLegalName ||
    profileData?.vName ||
    profileData?.name ||
    'TECHCORP TRAVELS';

  const customerStreet =
    vendorAddress?.vAddress ||
    profileData?.vAddress ||
    profileData?.address ||
    'Salt Lake, Sector V';

  const customerCity =
    profileData?.cityName ||
    vendorAddress?.cityName ||
    profileData?.city ||
    'Kalyani';

  const customerState =
    profileData?.stateName ||
    vendorAddress?.stateName ||
    profileData?.state ||
    'West Bengal';

  const customerCountry =
    profileData?.countryName ||
    vendorAddress?.countryName ||
    profileData?.country ||
    'India';

  const customerGstin =
    profileData?.gstin ||
    vendorAddress?.gstin ||
    '19ABCDE1234F1Z5';

  const customerStateCountry = `${customerState} , ${customerCountry}`;

  // Apply Search & Filter
  const filteredTransactions = useMemo(() => {
    return statementRecords.filter((item: any) => {
      // 1. Status Filter
      if (selectedFilter !== 'All') {
        const type = (item.transactions || '').toLowerCase();
        const amt = parseFloat(item.amount) || 0;
        const pmt = parseFloat(item.payments) || 0;
        const bal = parseFloat(item.balance) || 0;

        if (selectedFilter === 'Paid') {
          if (pmt <= 0 && !type.includes('payment') && !type.includes('paid')) {
            return false;
          }
        } else if (selectedFilter === 'Unpaid') {
          if (amt <= 0 || pmt > 0) {
            return false;
          }
        } else if (selectedFilter === 'Overdue') {
          if (bal <= 0) {
            return false;
          }
        }
      }

      // 2. Search String Filter
      if (searchStr.trim()) {
        const q = searchStr.toLowerCase();
        const typeMatch = (item.transactions || '').toLowerCase().includes(q);
        const detailsMatch = (item.details || '').toLowerCase().includes(q);
        const amtMatch = String(item.amount || '').includes(q);
        const pmtMatch = String(item.payments || '').includes(q);
        const dateMatch = (item.date || '').toLowerCase().includes(q);
        return typeMatch || detailsMatch || amtMatch || pmtMatch || dateMatch;
      }

      return true;
    });
  }, [statementRecords, selectedFilter, searchStr]);

  // Handle Send Email
  const handleSendEmail = () => {
    const customerName =
      profileData?.vName || profileData?.businessLegalName || 'Customer';
    const subject = encodeURIComponent(`Statement of Accounts - ${customerName}`);
    const body = encodeURIComponent(
      `Hello,\n\nPlease find the Statement of Accounts for ${customerName}.\nPeriod: ${formatDate(
        fromDate
      )} to ${formatDate(toDate)}\n\nOpening Balance: ${formatCurrency(
        openingBalance
      )}\nInvoiced Amount: ${formatCurrency(billedAmount)}\nAmount Paid: ${formatCurrency(
        amountPaid
      )}\nBalance Due: ${formatCurrency(balanceDue)}\n\nThank you,\nSingdha Srijon Tours Pvt. Ltd.`
    );
    Linking.openURL(`mailto:?subject=${subject}&body=${body}`).catch(() => {
      Alert.alert('Notice', 'Could not open mail app.');
    });
  };

  // Handle Share Statement
  const handleShareStatement = async () => {
    try {
      const customerName =
        profileData?.vName || profileData?.businessLegalName || 'Customer';
      await Share.share({
        title: `Statement of Accounts - ${customerName}`,
        message: `Statement of Accounts - ${customerName}\nPeriod: ${formatDate(
          fromDate
        )} to ${formatDate(toDate)}\n-------------------------\nOpening Balance: ${formatCurrency(
          openingBalance
        )}\nInvoiced Amount: ${formatCurrency(billedAmount)}\nAmount Paid: ${formatCurrency(
          amountPaid
        )}\nBalance Due: ${formatCurrency(balanceDue)}\n-------------------------\nSingdha Srijon Tours Pvt. Ltd.`,
      });
    } catch (e) {
      console.log('Share error:', e);
    }
  };

  // Generate HTML for Print / Webview
  const generatePrintHtml = () => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>Statement of Accounts - ${customerName}</title>
        <style>
          @page { size: A4 portrait; margin: 12mm; }
          * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }
          body { margin: 0; padding: 15px; color: #1e293b; background: #fff; font-size: 11px; line-height: 1.4; }
          .header-row { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; }
          .logo { width: 120px; height: 120px; object-fit: contain; }
          .company-info { text-align: right; }
          .company-title { font-size: 16px; font-weight: 800; color: #0f172a; margin: 0 0 4px 0; }
          .company-details { font-size: 10px; color: #475569; line-height: 15px; margin: 0; }
          .gst-tag { font-weight: 700; color: #0f172a; margin-top: 4px; }
          .statement-title-box { text-align: center; margin: 15px 0 12px 0; border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0; padding: 10px 0; }
          .statement-title { font-size: 18px; font-weight: 800; color: #1e293b; margin: 0; text-transform: uppercase; }
          .statement-period { font-size: 11px; color: #64748b; margin-top: 4px; }
          .customer-summary-grid { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
          .customer-box { flex: 1; padding: 10px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc; }
          .to-label { font-size: 11px; font-weight: 700; color: #64748b; margin-bottom: 4px; text-transform: uppercase; }
          .customer-name { font-size: 13px; font-weight: 800; color: #0f172a; margin-bottom: 4px; text-transform: uppercase; }
          .summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; width: 340px; }
          .summary-card { border: 1px solid #fed7aa; background: #fff7ed; padding: 8px 10px; border-radius: 6px; }
          .summary-label { font-size: 10px; color: #7c2d12; margin: 0; }
          .summary-val { font-size: 13px; font-weight: 800; color: #1e293b; margin-top: 3px; }
          .val-paid { color: #16a34a; }
          .val-due { color: ${balanceDue < 0 ? '#16a34a' : '#dc2626'}; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 10.5px; }
          th { background: #fff7ed; color: #9a3412; font-weight: 700; text-align: left; padding: 8px; border-bottom: 2px solid #fed7aa; }
          td { padding: 8px; border-bottom: 1px solid #f1f5f9; color: #334155; }
          .text-right { text-align: right; }
          .font-semibold { font-weight: 700; }
          .opening-row { background: #fafafa; font-weight: 600; }
          .footer-box { display: flex; justify-content: flex-end; margin-top: 14px; padding-top: 8px; border-top: 1px solid #e2e8f0; }
          .balance-due-pill { font-size: 13px; font-weight: 800; color: ${balanceDue < 0 ? '#16a34a' : '#dc2626'}; }
        </style>
      </head>
      <body>
        <div class="header-row">
          <img class="logo" src="${SRIJON_LOGO_BASE64}" alt="Logo" />
          <div class="company-info">
            <h1 class="company-title">SINGDHA SRIJON TOURS PRIVATE LIMITED</h1>
            <p class="company-details">89, R.N. TAGORE ROAD<br/>LALDIGHI, DIST - MURSHIDABAD<br/>BERHAMPORE, West Bengal - 742101<br/>India</p>
            <p class="company-details gst-tag">GSTIN: 19ABDCS1111P1Z7</p>
          </div>
        </div>

        <div class="statement-title-box">
          <h2 class="statement-title">Statement of Accounts</h2>
          <div class="statement-period">${formatDate(fromDate)} To ${formatDate(toDate)}</div>
        </div>

        <div class="customer-summary-grid">
          <div class="customer-box">
            <div class="to-label">To</div>
            <div class="customer-name">${customerName}</div>
            <div style="font-size: 10px; color: #475569; line-height: 15px;">
              ${customerStreet}<br/>
              ${customerCity}<br/>
              ${customerStateCountry}<br/>
              <b>GSTIN:</b> ${customerGstin}
            </div>
          </div>

          <div class="summary-grid">
            <div class="summary-card">
              <p class="summary-label">Opening Balance</p>
              <div class="summary-val">${formatCurrency(openingBalance)}</div>
            </div>
            <div class="summary-card">
              <p class="summary-label">Invoiced Amount</p>
              <div class="summary-val">${formatCurrency(billedAmount)}</div>
            </div>
            <div class="summary-card">
              <p class="summary-label">Amount Paid</p>
              <div class="summary-val val-paid">${formatCurrency(amountPaid)}</div>
            </div>
            <div class="summary-card">
              <p class="summary-label">Balance Due</p>
              <div class="summary-val val-due">${formatCurrency(balanceDue)}</div>
            </div>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Transactions</th>
              <th>Details</th>
              <th class="text-right">Amount</th>
              <th class="text-right">Payments</th>
              <th class="text-right">Balance</th>
            </tr>
          </thead>
          <tbody>
            <tr class="opening-row">
              <td>${formatDate(fromDate)}</td>
              <td>Opening Balance</td>
              <td>---</td>
              <td class="text-right">---</td>
              <td class="text-right">---</td>
              <td class="text-right font-semibold">${formatCurrency(openingBalance)}</td>
            </tr>
            ${
              statementRecords.length > 0
                ? statementRecords
                    .map(
                      (item) => `
              <tr>
                <td>${formatDate(item.date)}</td>
                <td class="font-semibold">${item.transactions || '-'}</td>
                <td>${item.details || '-'}</td>
                <td class="text-right">${parseFloat(item.amount) > 0 ? formatCurrency(item.amount) : '---'}</td>
                <td class="text-right" style="color: #16a34a;">${parseFloat(item.payments) > 0 ? formatCurrency(item.payments) : '---'}</td>
                <td class="text-right font-semibold">${formatCurrency(item.balance)}</td>
              </tr>
            `
                    )
                    .join('')
                : `<tr><td colspan="6" style="text-align: center; padding: 20px; color: #94a3b8;">No transactions found for this period.</td></tr>`
            }
          </tbody>
        </table>

        <div class="footer-box">
          <div class="balance-due-pill">
            Balance Due: ${formatCurrency(balanceDue)}
          </div>
        </div>

        <script>
          window.onload = function() {
            // Document ready for print
          };
        </script>
      </body>
      </html>
    `;
  };

  const handlePrintTrigger = async () => {
    const htmlContent = generatePrintHtml();
    const customerSafeName = (customerName || 'Customer').replace(/[^a-zA-Z0-9]/g, '_');
    const jobName = `Statement_${customerSafeName}`;

    if (
      NativeModules.RNPrintModule &&
      typeof NativeModules.RNPrintModule.printHtml === 'function'
    ) {
      try {
        await NativeModules.RNPrintModule.printHtml(htmlContent, jobName);
        return;
      } catch (err) {
        console.log('Native print error:', err);
      }
    }

    // Fallback if native module is unavailable
    printWebViewRef.current?.injectJavaScript('window.print(); true;');
    Alert.alert(
      'Print / Save Statement',
      'Choose an action to proceed with your statement.',
      [
        {
          text: 'Share Text Summary',
          onPress: handleShareStatement,
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const customerDisplayName =
    profileData?.vName || profileData?.businessLegalName || 'Customer';

  return (
    <View style={styles.container}>
      {/* Top Header with Back Button (Notch Safe) */}
      <View style={styles.topNav}>
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          style={styles.backBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Feather name="arrow-left" size={20} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Statement</Text>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handlePrintTrigger}
          style={styles.topPrintBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="printer" size={17} color="#EA580C" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#EA580C']}
          />
        }
      >
        {/* Orange Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Statement</Text>
          <Text style={styles.bannerSubtitle}>
            Statement information of all transactions.
          </Text>
        </View>

        {/* Controls & Filter Section */}
        <View style={styles.controlsCard}>
          {/* Row 1: Range & Filter Pills */}
          <View style={styles.pillsRow}>
            {/* Range Pill */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setRangeModalOpen(true)}
              style={styles.rangePill}
            >
              <Feather name="calendar" size={13} color="#C2410C" />
              <Text style={styles.rangePillText} numberOfLines={1}>
                {selectedRange}
              </Text>
              <Feather name="chevron-down" size={13} color="#C2410C" />
            </TouchableOpacity>

            {/* Filter Pill */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setFilterModalOpen(true)}
              style={styles.filterPill}
            >
              <Text style={styles.filterPillText} numberOfLines={1}>
                Filter: {selectedFilter}
              </Text>
              <Feather name="chevron-down" size={13} color="#EA580C" />
            </TouchableOpacity>
          </View>

          {/* Row 2: Search Input */}
          <View style={styles.searchRow}>
            <Feather
              name="search"
              size={15}
              color="#94A3B8"
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search transactions..."
              placeholderTextColor="#94A3B8"
              value={searchStr}
              onChangeText={setSearchStr}
            />
            {searchStr.length > 0 && (
              <TouchableOpacity
                onPress={() => setSearchStr('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Feather name="x-circle" size={15} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>

          {/* Row 3: Action Buttons (Print / PDF / Email / View Toggle) */}
          <View style={styles.actionBtnsRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                Alert.alert(
                  'Statement PDF / Print',
                  'Select an action:',
                  [
                    {
                      text: 'Save as PDF / Print',
                      onPress: handlePrintTrigger,
                    },
                    {
                      text: 'Preview Document',
                      onPress: () => setPrintModalOpen(true),
                    },
                    { text: 'Cancel', style: 'cancel' },
                  ]
                );
              }}
              style={styles.actionMenuBtn}
            >
              <Feather name="printer" size={14} color="#334155" />
              <Text style={styles.actionMenuBtnText}>PDF / Print</Text>
              <Feather name="chevron-down" size={12} color="#334155" />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleShareStatement}
              style={styles.iconActionBtn}
            >
              <Feather name="share-2" size={14} color="#334155" />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleSendEmail}
              style={styles.emailBtn}
            >
              <Feather name="mail" size={13} color="#FFFFFF" />
              <Text style={styles.emailBtnText}>Send Email</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Official Statement Document Sheet (Matching Website) */}
        <View style={styles.statementDocSheet}>
          {/* Top Company Header Row: Logo on Left, Company Details on Right */}
          <View style={styles.companyHeaderRow}>
            <Image
              source={require('../../assets/images/srijon-logo.png')}
              style={styles.companyLogo}
              resizeMode="contain"
            />
            <View style={styles.companyInfoCol}>
              <Text style={styles.companyNameText}>
                SINGDHA SRIJON TOURS PRIVATE LIMITED
              </Text>
              <Text style={styles.companyAddressText}>89, R.N. TAGORE ROAD</Text>
              <Text style={styles.companyAddressText}>
                LALDIGHI, DIST - MURSHIDABAD
              </Text>
              <Text style={styles.companyAddressText}>
                BERHAMPORE, West Bengal - 742101
              </Text>
              <Text style={styles.companyAddressText}>India</Text>
              <Text style={styles.companyGstinText}>
                GSTIN: 19ABDCS1111P1Z7
              </Text>
            </View>
          </View>

          {/* Divider */}
          <View style={styles.docDivider} />

          {/* Statement of Accounts Title & Period */}
          <View style={styles.statementTitleBox}>
            <Text style={styles.statementDocTitle}>Statement of Accounts</Text>
            <Text style={styles.statementDocPeriod}>
              From {formatDate(fromDate)} To {formatDate(toDate)}
            </Text>
          </View>

          {/* Customer "To" Box */}
          <View style={styles.customerToBox}>
            <Text style={styles.customerToLabel}>To</Text>
            <Text style={styles.customerToName}>{customerName}</Text>
            <Text style={styles.customerToAddress}>{customerStreet}</Text>
            <Text style={styles.customerToAddress}>{customerCity}</Text>
            <Text style={styles.customerToAddress}>{customerStateCountry}</Text>
            <Text style={styles.customerToGstin}>GSTIN: {customerGstin}</Text>
          </View>

          {/* 4 Summary Cards Grid */}
          <View style={styles.summaryGrid}>
            {/* Card 1: Opening Balance */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardLabel}>Opening Balance</Text>
              <Text style={styles.summaryCardValue}>
                {formatCurrency(openingBalance)}
              </Text>
            </View>

            {/* Card 2: Invoiced Amount */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardLabel}>Invoiced Amount</Text>
              <Text style={styles.summaryCardValue}>
                {formatCurrency(billedAmount)}
              </Text>
            </View>

            {/* Card 3: Amount Paid */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardLabel}>Amount Paid</Text>
              <Text style={[styles.summaryCardValue, { color: '#16A34A' }]}>
                {formatCurrency(amountPaid)}
              </Text>
            </View>

            {/* Card 4: Balance Due */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryCardLabel}>Balance Due</Text>
              <Text
                style={[
                  styles.summaryCardValue,
                  { color: balanceDue < 0 ? '#16A34A' : '#DC2626' },
                ]}
              >
                {formatCurrency(balanceDue)}
              </Text>
            </View>
          </View>
        </View>

        {/* Section Header with View Mode Toggle */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>
            Transactions ({filteredTransactions.length})
          </Text>
          <View style={styles.toggleGroup}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setViewMode('card')}
              style={[
                styles.toggleBtn,
                viewMode === 'card' && styles.toggleBtnActive,
              ]}
            >
              <Feather
                name="grid"
                size={13}
                color={viewMode === 'card' ? '#FFFFFF' : '#64748B'}
              />
              <Text
                style={[
                  styles.toggleBtnText,
                  viewMode === 'card' && styles.toggleBtnTextActive,
                ]}
              >
                Cards
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setViewMode('document')}
              style={[
                styles.toggleBtn,
                viewMode === 'document' && styles.toggleBtnActive,
              ]}
            >
              <Feather
                name="file-text"
                size={13}
                color={viewMode === 'document' ? '#FFFFFF' : '#64748B'}
              />
              <Text
                style={[
                  styles.toggleBtnText,
                  viewMode === 'document' && styles.toggleBtnTextActive,
                ]}
              >
                Document
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Transactions Body */}
        {statementLoading && !refreshing ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#EA580C" />
            <Text style={styles.loadingText}>Loading Statement...</Text>
          </View>
        ) : viewMode === 'card' ? (
          /* CARD VIEW MODE */
          <View>
            {/* Opening Balance Card */}
            <View style={styles.txCard}>
              <View style={styles.txCardTop}>
                <View style={styles.txTypeTag}>
                  <Feather name="shield" size={12} color="#EA580C" />
                  <Text style={styles.txTypeTagText}>Opening Balance</Text>
                </View>
                <Text style={styles.txDateText}>{formatDate(fromDate)}</Text>
              </View>
              <View style={styles.txCardDivider} />
              <View style={styles.txRow}>
                <Text style={styles.txRowLabel}>Details</Text>
                <Text style={styles.txRowValue}>Initial Balance</Text>
              </View>
              <View style={styles.txRow}>
                <Text style={styles.txRowLabel}>Running Balance</Text>
                <Text style={styles.txRowValueBold}>
                  {formatCurrency(openingBalance)}
                </Text>
              </View>
            </View>

            {/* Dynamic Transaction Cards */}
            {filteredTransactions.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="receipt-outline" size={44} color="#CBD5E1" />
                <Text style={styles.emptyTitle}>No Transactions Found</Text>
                <Text style={styles.emptySub}>
                  No transactions recorded for the selected period.
                </Text>
              </View>
            ) : (
              filteredTransactions.map((item: any, idx: number) => {
                const isPaid = parseFloat(item.payments) > 0;
                const isAmount = parseFloat(item.amount) > 0;

                return (
                  <View key={idx} style={styles.txCard}>
                    <View style={styles.txCardTop}>
                      <View style={styles.txTypeTag}>
                        <MaterialCommunityIcons
                          name="swap-horizontal"
                          size={14}
                          color="#EA580C"
                        />
                        <Text style={styles.txTypeTagText}>
                          {item.transactions || 'Transaction'}
                        </Text>
                      </View>
                      <Text style={styles.txDateText}>
                        {formatDate(item.date)}
                      </Text>
                    </View>

                    <View style={styles.txCardDivider} />

                    <View style={styles.txRow}>
                      <Text style={styles.txRowLabel}>Details</Text>
                      <Text style={styles.txRowValue} numberOfLines={2}>
                        {item.details || '-'}
                      </Text>
                    </View>

                    {isAmount && (
                      <View style={styles.txRow}>
                        <Text style={styles.txRowLabel}>Amount / Billed</Text>
                        <Text style={[styles.txRowValue, styles.amountText]}>
                          {formatCurrency(item.amount)}
                        </Text>
                      </View>
                    )}

                    {isPaid && (
                      <View style={styles.txRow}>
                        <Text style={styles.txRowLabel}>Payment Made</Text>
                        <Text style={[styles.txRowValue, styles.paidText]}>
                          {formatCurrency(item.payments)}
                        </Text>
                      </View>
                    )}

                    <View style={[styles.txRow, { borderBottomWidth: 0 }]}>
                      <Text style={styles.txRowLabel}>Balance</Text>
                      <Text style={styles.txRowValueBold}>
                        {formatCurrency(item.balance)}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        ) : (
          /* DOCUMENT / TABLE VIEW MODE */
          <View style={styles.documentCard}>
            <ScrollView horizontal showsHorizontalScrollIndicator={true}>
              <View style={{ minWidth: 620 }}>
                {/* Table Header */}
                <View style={styles.tableHeaderRow}>
                  <Text style={[styles.thCell, { width: 85 }]}>Date</Text>
                  <Text style={[styles.thCell, { width: 130 }]}>
                    Transactions
                  </Text>
                  <Text style={[styles.thCell, { width: 155 }]}>Details</Text>
                  <Text
                    style={[styles.thCell, styles.thRight, { width: 80 }]}
                  >
                    Amount
                  </Text>
                  <Text
                    style={[styles.thCell, styles.thRight, { width: 85 }]}
                  >
                    Payments
                  </Text>
                  <Text
                    style={[styles.thCell, styles.thRight, { width: 85 }]}
                  >
                    Balance
                  </Text>
                </View>

                {/* Opening Balance Row */}
                <View style={[styles.tableDataRow, styles.openingTableRow]}>
                  <Text style={[styles.tdCell, { width: 85 }]}>
                    {formatDate(fromDate)}
                  </Text>
                  <Text
                    style={[
                      styles.tdCell,
                      { width: 130, fontWeight: '700', color: '#1E293B' },
                    ]}
                  >
                    Opening Balance
                  </Text>
                  <Text style={[styles.tdCell, { width: 155 }]}>---</Text>
                  <Text style={[styles.tdCell, styles.tdRight, { width: 80 }]}>
                    ---
                  </Text>
                  <Text style={[styles.tdCell, styles.tdRight, { width: 85 }]}>
                    ---
                  </Text>
                  <Text
                    style={[
                      styles.tdCell,
                      styles.tdRight,
                      { width: 85, fontWeight: '700' },
                    ]}
                  >
                    {formatCurrency(openingBalance)}
                  </Text>
                </View>

                {/* Dynamic Rows */}
                {filteredTransactions.length === 0 ? (
                  <View style={styles.emptyTableRow}>
                    <Text style={styles.emptyTableText}>
                      No transactions found for this period.
                    </Text>
                  </View>
                ) : (
                  filteredTransactions.map((item: any, idx: number) => (
                    <View key={idx} style={styles.tableDataRow}>
                      <Text style={[styles.tdCell, { width: 85 }]}>
                        {formatDate(item.date)}
                      </Text>
                      <Text
                        style={[
                          styles.tdCell,
                          { width: 130, fontWeight: '600', color: '#0F172A' },
                        ]}
                        numberOfLines={1}
                      >
                        {item.transactions || '-'}
                      </Text>
                      <Text
                        style={[styles.tdCell, { width: 155 }]}
                        numberOfLines={1}
                      >
                        {item.details || '-'}
                      </Text>
                      <Text
                        style={[
                          styles.tdCell,
                          styles.tdRight,
                          { width: 80, fontWeight: '600' },
                        ]}
                      >
                        {parseFloat(item.amount) > 0
                          ? formatCurrency(item.amount)
                          : '---'}
                      </Text>
                      <Text
                        style={[
                          styles.tdCell,
                          styles.tdRight,
                          { width: 85, color: '#16A34A', fontWeight: '600' },
                        ]}
                      >
                        {parseFloat(item.payments) > 0
                          ? formatCurrency(item.payments)
                          : '---'}
                      </Text>
                      <Text
                        style={[
                          styles.tdCell,
                          styles.tdRight,
                          { width: 85, fontWeight: '700', color: '#0F172A' },
                        ]}
                      >
                        {formatCurrency(item.balance)}
                      </Text>
                    </View>
                  ))
                )}
              </View>
            </ScrollView>
          </View>
        )}

        {/* Final Balance Due Footer Box */}
        <View style={styles.statementFooter}>
          <Text style={styles.footerBalanceText}>
            Balance Due:{' '}
            <Text
              style={{
                color: balanceDue < 0 ? '#16A34A' : '#DC2626',
                fontWeight: '800',
              }}
            >
              {formatCurrency(balanceDue)}
            </Text>
          </Text>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setPrintModalOpen(true)}
            style={styles.printCtaBtn}
          >
            <Feather name="printer" size={14} color="#FFFFFF" />
            <Text style={styles.printCtaBtnText}>View Print Document</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Range Selection Modal */}
      <Modal
        visible={rangeModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setRangeModalOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setRangeModalOpen(false)}
        >
          <View style={styles.modalBox}>
            <Text style={styles.modalHeaderTitle}>Select Date Range</Text>
            <ScrollView style={{ maxHeight: 380 }}>
              {RANGES.map((r) => (
                <TouchableOpacity
                  key={r}
                  activeOpacity={0.7}
                  style={[
                    styles.modalOption,
                    selectedRange === r && styles.modalOptionActive,
                  ]}
                  onPress={() => {
                    setSelectedRange(r);
                    setRangeModalOpen(false);
                    if (r === 'Custom') {
                      setCustomDateModalOpen(true);
                    }
                  }}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      selectedRange === r && styles.modalOptionTextActive,
                    ]}
                  >
                    {r}
                  </Text>
                  {selectedRange === r && (
                    <Feather name="check" size={15} color="#EA580C" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Filter Selection Modal */}
      <Modal
        visible={filterModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFilterModalOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setFilterModalOpen(false)}
        >
          <View style={styles.modalBox}>
            <Text style={styles.modalHeaderTitle}>Filter Transactions By</Text>
            {FILTERS.map((f) => (
              <TouchableOpacity
                key={f}
                activeOpacity={0.7}
                style={[
                  styles.modalOption,
                  selectedFilter === f && styles.modalOptionActive,
                ]}
                onPress={() => {
                  setSelectedFilter(f);
                  setFilterModalOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    selectedFilter === f && styles.modalOptionTextActive,
                  ]}
                >
                  {f}
                </Text>
                {selectedFilter === f && (
                  <Feather name="check" size={15} color="#EA580C" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Custom Date Range Modal */}
      <Modal
        visible={customDateModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCustomDateModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.customDateBox}>
            <Text style={styles.modalHeaderTitle}>Custom Date Range</Text>
            <Text style={styles.customDateHint}>
              Enter dates in YYYY-MM-DD format:
            </Text>

            <View style={styles.dateInputGroup}>
              <Text style={styles.inputLabel}>From Date</Text>
              <TextInput
                style={styles.dateTextInput}
                value={customFromStr}
                onChangeText={setCustomFromStr}
                placeholder="YYYY-MM-DD"
              />
            </View>

            <View style={styles.dateInputGroup}>
              <Text style={styles.inputLabel}>To Date</Text>
              <TextInput
                style={styles.dateTextInput}
                value={customToStr}
                onChangeText={setCustomToStr}
                placeholder="YYYY-MM-DD"
              />
            </View>

            <View style={styles.customModalBtnRow}>
              <TouchableOpacity
                onPress={() => setCustomDateModalOpen(false)}
                style={styles.customCancelBtn}
              >
                <Text style={styles.customCancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  const s = new Date(customFromStr);
                  const e = new Date(customToStr);
                  if (isNaN(s.getTime()) || isNaN(e.getTime())) {
                    Alert.alert('Invalid Date', 'Please enter valid dates in YYYY-MM-DD format.');
                    return;
                  }
                  setFromDate(s);
                  setToDate(e);
                  setCustomDateModalOpen(false);
                }}
                style={styles.customApplyBtn}
              >
                <Text style={styles.customApplyBtnText}>Apply Dates</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Print / PDF Full Screen Modal */}
      <Modal
        visible={printModalOpen}
        animationType="slide"
        onRequestClose={() => setPrintModalOpen(false)}
      >
        <View style={styles.printModalContainer}>
          <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

          {/* Print Modal Top Navigation */}
          <View style={styles.printModalTopNav}>
            <TouchableOpacity
              onPress={() => setPrintModalOpen(false)}
              style={styles.backBtn}
              activeOpacity={0.7}
            >
              <Feather name="arrow-left" size={20} color="#1E293B" />
            </TouchableOpacity>

            <Text style={styles.printModalNavTitle}>Print Statement</Text>

            <View style={styles.printActionButtons}>
              <TouchableOpacity
                onPress={handleShareStatement}
                style={styles.printModalIconBtn}
                activeOpacity={0.7}
              >
                <Feather name="share-2" size={17} color="#334155" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handlePrintTrigger}
                style={styles.printModalPrimaryBtn}
                activeOpacity={0.8}
              >
                <Feather name="printer" size={15} color="#FFFFFF" />
                <Text style={styles.printModalPrimaryBtnText}>Print</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Interactive Document Preview with WebView */}
          <View style={{ flex: 1 }}>
            <WebView
              ref={printWebViewRef}
              source={{ html: generatePrintHtml() }}
              originWhitelist={['*']}
              style={{ flex: 1, backgroundColor: '#FFFFFF' }}
              scalesPageToFit={Platform.OS === 'android'}
              javaScriptEnabled={true}
              domStorageEnabled={true}
            />
          </View>
        </View>
      </Modal>
    </View>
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
    paddingTop:
      Platform.OS === 'android'
        ? Math.max(StatusBar.currentHeight || 0, 36) + 16
        : 16,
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
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  navTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  topPrintBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
  },
  banner: {
    backgroundColor: '#EA580C',
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 20,
    ...shadow,
    elevation: 3,
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  bannerSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 4,
  },
  controlsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 14,
    marginTop: 14,
    marginBottom: 12,
    ...shadow,
    elevation: 2,
  },
  pillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rangePill: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FDBA74',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  rangePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#C2410C',
    flex: 1,
    marginHorizontal: 4,
  },
  filterPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    flex: 1,
    marginRight: 4,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 10,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    color: '#0F172A',
    paddingVertical: 4,
  },
  actionBtnsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 6,
  },
  actionMenuBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 5,
  },
  actionMenuBtnText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
  },
  iconActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EA580C',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 4,
    marginLeft: 'auto',
  },
  emailBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statementDocSheet: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 14,
    marginBottom: 16,
    ...shadow,
    elevation: 2,
  },
  companyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: 4,
  },
  companyLogo: {
    width: 85,
    height: 60,
  },
  companyInfoCol: {
    flex: 1,
    alignItems: 'flex-end',
    paddingLeft: 8,
  },
  companyNameText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'right',
  },
  companyAddressText: {
    fontSize: 10,
    color: '#475569',
    textAlign: 'right',
    marginTop: 2,
    lineHeight: 13.5,
  },
  companyGstinText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'right',
    marginTop: 3,
  },
  docDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  statementTitleBox: {
    alignItems: 'center',
    marginBottom: 12,
  },
  statementDocTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1E293B',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  statementDocPeriod: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 3,
    fontWeight: '500',
  },
  customerToBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 12,
  },
  customerToLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
  },
  customerToName: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  customerToAddress: {
    fontSize: 10.5,
    color: '#475569',
    marginTop: 2,
    lineHeight: 15,
  },
  customerToGstin: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 3,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  summaryCard: {
    width: '48.5%',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 10,
    padding: 10,
  },
  summaryCardLabel: {
    fontSize: 10.5,
    color: '#7C2D12',
    fontWeight: '500',
  },
  summaryCardValue: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#1E293B',
    marginTop: 3,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
  },
  toggleGroup: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 8,
    padding: 2,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  toggleBtnActive: {
    backgroundColor: '#EA580C',
  },
  toggleBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  toggleBtnTextActive: {
    color: '#FFFFFF',
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 10,
    fontWeight: '500',
  },
  txCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 14,
    marginBottom: 10,
    ...shadow,
    elevation: 2,
  },
  txCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
  },
  txTypeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  txTypeTagText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  txDateText: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500',
  },
  txCardDivider: {
    height: 1,
    backgroundColor: '#F8FAFC',
    marginHorizontal: -14,
    marginBottom: 8,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  txRowLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  txRowValue: {
    fontSize: 12.5,
    color: '#1E293B',
    fontWeight: '600',
    maxWidth: '65%',
    textAlign: 'right',
  },
  txRowValueBold: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '800',
  },
  amountText: {
    color: '#EA580C',
    fontWeight: '700',
  },
  paidText: {
    color: '#16A34A',
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 8,
  },
  emptySub: {
    fontSize: 11.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 3,
  },
  documentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 10,
    ...shadow,
    elevation: 2,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: '#FFF7ED',
    borderBottomWidth: 1,
    borderBottomColor: '#FED7AA',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  thCell: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9A3412',
  },
  thRight: {
    textAlign: 'right',
  },
  tableDataRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  openingTableRow: {
    backgroundColor: '#F8FAFC',
  },
  tdCell: {
    fontSize: 11,
    color: '#334155',
  },
  tdRight: {
    textAlign: 'right',
  },
  emptyTableRow: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  emptyTableText: {
    fontSize: 11.5,
    color: '#94A3B8',
  },
  statementFooter: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 14,
    marginTop: 14,
    marginBottom: 20,
    alignItems: 'center',
    ...shadow,
    elevation: 2,
    gap: 10,
  },
  footerBalanceText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  printCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EA580C',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 9,
    gap: 6,
    width: '100%',
    justifyContent: 'center',
  },
  printCtaBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalBox: {
    width: '85%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    ...shadow,
    elevation: 6,
  },
  modalHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 12,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  modalOptionActive: {
    backgroundColor: '#FFF7ED',
  },
  modalOptionText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  modalOptionTextActive: {
    color: '#EA580C',
    fontWeight: '700',
  },
  customDateBox: {
    width: '88%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    ...shadow,
    elevation: 6,
  },
  customDateHint: {
    fontSize: 11.5,
    color: '#64748B',
    marginBottom: 12,
  },
  dateInputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 4,
  },
  dateTextInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 13,
    color: '#0F172A',
  },
  customModalBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 8,
  },
  customCancelBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  customCancelBtnText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  customApplyBtn: {
    backgroundColor: '#EA580C',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  customApplyBtnText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  printModalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  printModalTopNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop:
      Platform.OS === 'android'
        ? Math.max(StatusBar.currentHeight || 0, 36) + 16
        : 16,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  printModalNavTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  printActionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  printModalIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  printModalPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EA580C',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 5,
  },
  printModalPrimaryBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
