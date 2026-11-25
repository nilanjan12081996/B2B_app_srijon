// @ts-nocheck
import React, { useState } from 'react';
import {
  Image,
  Modal,
  Platform,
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
import { shadow } from '../tour/components/theme';

interface CompanyBankDetailsViewProps {
  onBack: () => void;
  navigation?: any;
}

const COMPANY_ACCOUNTS = [
  {
    customer_name: 'Singdha Srijon Tours Private Limited',
    bank_name: 'STATE BANK OF INDIA',
    account_number: '39053858287',
    ifsc_code: 'SBIN0007147',
    currency: 'INR',
    account_type: '742002101',
    qr_code: require('../../assets/images/GpayQR.png'),
    badge: 'SBI UPI / GPay',
  },
  {
    customer_name: 'Singdha Srijon Tours Private Limited',
    bank_name: 'ICICI Bank',
    account_number: '333105005202',
    ifsc_code: 'ICIC0003331',
    currency: 'INR',
    account_type: '742229002',
    qr_code: require('../../assets/images/iciciQR.png'),
    badge: 'ICICI Bank',
  },
  {
    customer_name: 'Singdha Srijon Tours Private Limited',
    bank_name: 'STATE BANK OF INDIA',
    account_number: '41706109116',
    ifsc_code: 'SBIN0007147',
    currency: 'INR',
    account_type: '742002101',
    qr_code: require('../../assets/images/SBIQR.png'),
    badge: 'SBI Current A/C',
  },
];

export const CompanyBankDetailsView: React.FC<CompanyBankDetailsViewProps> = ({
  onBack,
}) => {
  const [search, setSearch] = useState('');
  const [selectedAccount, setSelectedAccount] = useState<any | null>(null);
  const [selectedQr, setSelectedQr] = useState<any | null>(null);

  const filteredAccounts = COMPANY_ACCOUNTS.filter(acc => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      acc.bank_name.toLowerCase().includes(q) ||
      acc.account_number.includes(q) ||
      acc.ifsc_code.toLowerCase().includes(q)
    );
  });

  return (
    <View style={styles.container}>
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
        <Text style={styles.navTitle}>Company Bank Details</Text>
        <View style={styles.navPlaceholder} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Top Orange Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Company Bank Details</Text>
          <Text style={styles.bannerSubtitle}>
            Review all recent transactions.
          </Text>
        </View>

        {/* Search Input */}
        <View style={styles.searchBox}>
          <Feather name="search" size={16} color="#94A3B8" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search bank name or account number..."
            placeholderTextColor="#94A3B8"
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Feather name="x" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Accounts Cards List */}
        <View style={styles.list}>
          {filteredAccounts.map((item, idx) => {
            const isSBI = item.bank_name.includes('STATE BANK');
            return (
              <View key={idx} style={styles.card}>
                {/* Header */}
                <View style={styles.cardHeader}>
                  <View
                    style={[
                      styles.bankAvatar,
                      isSBI ? styles.sbiAvatar : styles.iciciAvatar,
                    ]}
                  >
                    <Text
                      style={[
                        styles.bankAvatarText,
                        isSBI ? styles.sbiAvatarText : styles.iciciAvatarText,
                      ]}
                    >
                      {isSBI ? 'SBI' : 'ICICI'}
                    </Text>
                  </View>

                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.bankNameText} numberOfLines={1}>
                      {item.bank_name}
                    </Text>
                    <Text style={styles.holderNameText} numberOfLines={1}>
                      {item.customer_name}
                    </Text>
                  </View>

                  <View style={styles.badgePill}>
                    <Text style={styles.badgeText}>{item.badge}</Text>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Account Details */}
                <View style={styles.detailsGrid}>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>ACCOUNT NUMBER</Text>
                    <Text style={[styles.detailVal, styles.boldVal]}>
                      {item.account_number}
                    </Text>
                  </View>

                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>IFSC CODE</Text>
                    <Text style={[styles.detailVal, styles.uppercase]}>
                      {item.ifsc_code}
                    </Text>
                  </View>

                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>CURRENCY</Text>
                    <Text style={styles.detailVal}>{item.currency}</Text>
                  </View>

                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>MICR / TYPE</Text>
                    <Text style={styles.detailVal}>{item.account_type}</Text>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Actions Buttons */}
                <View style={styles.actionsRow}>
                  {/* View Account */}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    style={[styles.actionBtn, styles.viewBtn]}
                    onPress={() => setSelectedAccount(item)}
                  >
                    <Ionicons name="eye-outline" size={16} color="#EA580C" />
                    <Text style={styles.viewBtnText}>View Account</Text>
                  </TouchableOpacity>

                  {/* Scan to Pay */}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    style={[styles.actionBtn, styles.qrBtn]}
                    onPress={() => setSelectedQr(item)}
                  >
                    <Ionicons name="qr-code-outline" size={16} color="#2563EB" />
                    <Text style={styles.qrBtnText}>Scan to Pay</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* VIEW ACCOUNT MODAL */}
      <Modal
        visible={Boolean(selectedAccount)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedAccount(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Ionicons name="information-circle-outline" size={20} color="#FFFFFF" />
                <Text style={styles.modalHeaderTitle}>Bank Account Details</Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedAccount(null)}
                style={styles.modalCloseIconBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Feather name="x" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Account / Customer Name */}
              <View style={styles.modalInfoBox}>
                <Text style={styles.modalLabel}>ACCOUNT / CUSTOMER NAME</Text>
                <Text style={[styles.modalVal, { color: '#0F172A', fontWeight: '700' }]}>
                  {selectedAccount?.customer_name}
                </Text>
              </View>

              <View style={styles.modalGrid}>
                <View style={styles.modalGridCol}>
                  <Text style={styles.modalLabel}>BANK NAME</Text>
                  <Text style={styles.modalVal}>{selectedAccount?.bank_name}</Text>
                </View>

                <View style={styles.modalGridCol}>
                  <Text style={styles.modalLabel}>ACCOUNT NUMBER</Text>
                  <Text style={[styles.modalVal, styles.boldVal]}>
                    {selectedAccount?.account_number}
                  </Text>
                </View>

                <View style={styles.modalGridCol}>
                  <Text style={styles.modalLabel}>IFSC CODE</Text>
                  <Text style={[styles.modalVal, styles.uppercase]}>
                    {selectedAccount?.ifsc_code}
                  </Text>
                </View>

                <View style={styles.modalGridCol}>
                  <Text style={styles.modalLabel}>CURRENCY</Text>
                  <Text style={styles.modalVal}>{selectedAccount?.currency}</Text>
                </View>

                <View style={[styles.modalGridCol, { width: '100%' }]}>
                  <Text style={styles.modalLabel}>ACCOUNT TYPE / MICR</Text>
                  <Text style={styles.modalVal}>{selectedAccount?.account_type}</Text>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.modalCloseBtn}
                onPress={() => setSelectedAccount(null)}
              >
                <Text style={styles.modalCloseBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* SCAN TO PAY QR MODAL */}
      <Modal
        visible={Boolean(selectedQr)}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedQr(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.qrModalContent]}>
            {/* Top Close Button */}
            <TouchableOpacity
              onPress={() => setSelectedQr(null)}
              style={styles.qrCloseBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Feather name="x" size={22} color="#64748B" />
            </TouchableOpacity>

            <Text style={styles.qrTitle}>Scan to Pay</Text>
            <Text style={styles.qrBankName}>{selectedQr?.bank_name}</Text>
            <Text style={styles.qrAccountNum}>A/C: {selectedQr?.account_number}</Text>

            {/* QR Code Container */}
            <View style={styles.qrBox}>
              {selectedQr?.qr_code && (
                <Image
                  source={selectedQr.qr_code}
                  style={styles.qrImage}
                  resizeMode="contain"
                />
              )}
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.doneBtn}
              onPress={() => setSelectedQr(null)}
            >
              <Text style={styles.doneBtnText}>Done</Text>
            </TouchableOpacity>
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
    paddingBottom: 32,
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    ...shadow,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    padding: 0,
  },
  list: {
    gap: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...shadow,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bankAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  sbiAvatar: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  iciciAvatar: {
    backgroundColor: '#FFF7ED',
    borderColor: '#FED7AA',
  },
  bankAvatarText: {
    fontSize: 14,
    fontWeight: '800',
  },
  sbiAvatarText: {
    color: '#2563EB',
  },
  iciciAvatarText: {
    color: '#EA580C',
  },
  bankNameText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  holderNameText: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  badgePill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#475569',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  detailItem: {
    width: '50%',
    paddingHorizontal: 4,
    marginBottom: 10,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  detailVal: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#334155',
  },
  boldVal: {
    fontWeight: '700',
    color: '#0F172A',
  },
  uppercase: {
    textTransform: 'uppercase',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 6,
  },
  viewBtn: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  viewBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#EA580C',
  },
  qrBtn: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  qrBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#2563EB',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    ...shadow,
    elevation: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EA580C',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  modalHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalHeaderTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalCloseIconBtn: {
    padding: 4,
  },
  modalBody: {
    padding: 18,
    maxHeight: 400,
  },
  modalInfoBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  modalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  modalGridCol: {
    width: '48%',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modalLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  modalVal: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  modalFooter: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#F8FAFC',
    alignItems: 'flex-end',
  },
  modalCloseBtn: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
  },
  modalCloseBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  qrModalContent: {
    padding: 24,
    alignItems: 'center',
    position: 'relative',
  },
  qrCloseBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    zIndex: 10,
  },
  qrTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
    marginTop: 6,
  },
  qrBankName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#2563EB',
    textAlign: 'center',
  },
  qrAccountNum: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 16,
  },
  qrBox: {
    width: 240,
    height: 240,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  qrImage: {
    width: '100%',
    height: '100%',
  },
  doneBtn: {
    width: '100%',
    backgroundColor: '#EA580C',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  doneBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
