// @ts-nocheck
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { shadow } from '../tour/components/theme';

interface BookingVoucherViewProps {
  onBack: () => void;
  navigation?: any;
}

const STATUS_OPTIONS = ['All', 'Paid', 'Pending', 'Cancelled'];

export const BookingVoucherView: React.FC<BookingVoucherViewProps> = ({ onBack }) => {
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [vouchers, setVouchers] = useState<any[]>([]); // Default empty as per requirement
  const [loading, setLoading] = useState(false);

  return (
    <View style={styles.container}>
      {/* Top Header with Back Button */}
      <View style={styles.topNav}>
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          style={styles.backBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Feather name="arrow-left" size={20} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Booking Voucher</Text>
        <View style={styles.navPlaceholder} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Orange Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Booking Voucher</Text>
          <Text style={styles.bannerSubtitle}>
            Access your Booking Voucher information.
          </Text>
        </View>

        {/* Action & Filter Row */}
        <View style={styles.actionsRow}>
          {/* Status Dropdown Pill */}
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setFilterModalOpen(true)}
            style={styles.statusPill}
          >
            <Text style={styles.statusPillText}>Status: {selectedStatus}</Text>
            <Feather name="chevron-down" size={14} color="#EA580C" />
          </TouchableOpacity>

          {/* + New Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.newBtn}
            onPress={() => {
              Alert.alert(
                'New Booking Voucher',
                'Create new booking voucher request.'
              );
            }}
          >
            <Feather name="plus" size={16} color="#FFFFFF" />
            <Text style={styles.newBtnText}>New</Text>
          </TouchableOpacity>
        </View>

        {/* BOOKING VOUCHER INFORMATION Card */}
        <View style={styles.infoCard}>
          <View style={styles.cardHeader}>
            <View style={styles.infoIconWrapper}>
              <Feather name="info" size={13} color="#EA580C" />
            </View>
            <Text style={styles.cardHeaderTitle}>BOOKING VOUCHER INFORMATION</Text>
          </View>

          <View style={styles.divider} />

          {loading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="small" color="#EA580C" />
            </View>
          ) : vouchers.length === 0 ? (
            // Matching browser state: "No Booking Voucher Available"
            <View style={styles.emptyContainer}>
              <Ionicons name="ticket-outline" size={48} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No Booking Voucher Available</Text>
              <Text style={styles.emptySubtitle}>
                Currently there are no booking vouchers registered under your account.
              </Text>
            </View>
          ) : (
            // Render voucher cards if data is present
            vouchers.map((item, idx) => (
              <View key={item.id || idx} style={styles.itemWrapper}>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Date</Text>
                  <Text style={styles.rowValue}>{item.date || 'NA'}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Voucher / Payment Number</Text>
                  <Text style={styles.rowValue}>{item.paymentNumber || 'NA'}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Reference Number</Text>
                  <Text style={styles.rowValue}>{item.referenceNumber || 'NA'}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Payment Mode</Text>
                  <Text style={styles.rowValue}>{item.paymentMode || 'Cash'}</Text>
                </View>
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Amount</Text>
                  <Text style={styles.rowValue}>{item.amount || '₹0.00'}</Text>
                </View>
                <View style={[styles.row, { borderBottomWidth: 0 }]}>
                  <Text style={styles.rowLabel}>Status</Text>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusBadgeText}>{item.status || 'Active'}</Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>

        {/* Bottom Pagination / Count */}
        <View style={styles.footerRow}>
          <View style={styles.countInfo}>
            <Text style={styles.countText}>
              Total Count:{' '}
              <Text style={styles.countHighlight}>{vouchers.length}</Text>
            </Text>
          </View>

          <View style={styles.paginationPill}>
            <TouchableOpacity disabled style={styles.pageBtnDisabled}>
              <Feather name="chevron-left" size={15} color="#CBD5E1" />
            </TouchableOpacity>
            <Text style={styles.pageText}>
              {vouchers.length > 0 ? '1 - 1' : '0 - 0'}
            </Text>
            <TouchableOpacity disabled style={styles.pageBtnDisabled}>
              <Feather name="chevron-right" size={15} color="#CBD5E1" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Filter Modal */}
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
            <Text style={styles.modalTitle}>Filter by Status</Text>
            {STATUS_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt}
                activeOpacity={0.7}
                style={[
                  styles.filterOption,
                  selectedStatus === opt && styles.filterOptionActive,
                ]}
                onPress={() => {
                  setSelectedStatus(opt);
                  setFilterModalOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.filterOptionText,
                    selectedStatus === opt && styles.filterOptionTextActive,
                  ]}
                >
                  {opt}
                </Text>
                {selectedStatus === opt && (
                  <Feather name="check" size={16} color="#EA580C" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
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
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  navTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  navPlaceholder: {
    width: 38,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 28,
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
    fontWeight: '500',
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 4,
    lineHeight: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 14,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#EA580C',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  statusPillText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#EA580C',
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EA580C',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 8,
    ...shadow,
    elevation: 2,
  },
  newBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...shadow,
    elevation: 2,
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIconWrapper: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  cardHeaderTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: 0.6,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  loadingBox: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 36,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 20,
    lineHeight: 17,
  },
  itemWrapper: {
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  rowLabel: {
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
  },
  rowValue: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '700',
  },
  statusBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusBadgeText: {
    color: '#059669',
    fontSize: 11.5,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  countInfo: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  countText: {
    fontSize: 12,
    color: '#64748B',
  },
  countHighlight: {
    color: '#EA580C',
    fontWeight: '700',
  },
  paginationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FED7AA',
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pageText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  pageBtnDisabled: {
    opacity: 0.4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    padding: 24,
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    ...shadow,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  filterOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  filterOptionActive: {
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  filterOptionText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  filterOptionTextActive: {
    color: '#EA580C',
    fontWeight: '700',
  },
});
