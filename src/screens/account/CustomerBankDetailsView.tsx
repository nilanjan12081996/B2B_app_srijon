// @ts-nocheck
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  RefreshControl,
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
import { fetchCustomerBankDetails, updateCustomerBankDetails } from '../../slice/paymentSlice';
import api from '../../utils/axiosConfig';
import { shadow } from '../tour/components/theme';

interface CustomerBankDetailsViewProps {
  onBack: () => void;
  onEdit: () => void;
  navigation?: any;
}

export const CustomerBankDetailsView: React.FC<CustomerBankDetailsViewProps> = ({
  onBack,
  onEdit,
}) => {
  const dispatch = useDispatch();
  const { bankDetails, loading: reduxLoading } = useSelector((state: any) => state.payment || {});

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<any>(null);

  // View modal state
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('customer-api/payments/get-bank-details');
      if (res.data?.status_code === 200 || res.data?.success) {
        setData(res.data.data || null);
      } else {
        setData(null);
      }
    } catch (e) {
      console.log('Error fetching customer bank details:', e);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const handleDelete = () => {
    Alert.alert(
      'Delete Bank Account',
      'Are you sure you want to delete your registered bank account details?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              const clearPayload = {
                vAccountName: '',
                vBankName: '',
                vBranch: '',
                vACNO: '',
                vIFSC: '',
                vMICR: '',
              };
              const res = await api.post('customer-api/payments/update-bank-details', clearPayload);
              if (res.data?.status_code === 200 || res.data?.success) {
                Alert.alert('Success', 'Bank details deleted successfully.');
                setData(null);
                dispatch(fetchCustomerBankDetails() as any);
              } else {
                Alert.alert('Error', res.data?.msg || 'Failed to delete bank details.');
              }
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.msg || err.message || 'An error occurred.');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const hasData =
    data &&
    (data.vAccountName || data.vBankName || data.vACNO || data.vIFSC);

  const bankInitial =
    data?.vBankName && data.vBankName.trim().length > 0
      ? data.vBankName.trim().charAt(0).toUpperCase()
      : 'B';

  return (
    <View style={styles.container}>
      {/* Top Navigation */}
      <View style={styles.topNav}>
        <TouchableOpacity
          onPress={onBack}
          activeOpacity={0.7}
          style={styles.backBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Feather name="arrow-left" size={20} color="#1E293B" />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Customer Bank Details</Text>
        <View style={styles.navPlaceholder} />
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
        {/* Top Orange Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Customer Bank Details</Text>
          <Text style={styles.bannerSubtitle}>
            Review all recent transactions.
          </Text>
        </View>

        {loading && !refreshing ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#EA580C" />
            <Text style={styles.loadingText}>Loading Bank Details...</Text>
          </View>
        ) : hasData ? (
          <View style={styles.card}>
            {/* Card Header with Bank Logo Avatar */}
            <View style={styles.cardHeader}>
              <View style={styles.bankAvatar}>
                <Text style={styles.bankAvatarText}>{bankInitial}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.bankNameText} numberOfLines={1}>
                  {data.vBankName || 'Bank Name Not Specified'}
                </Text>
                <Text style={styles.branchText} numberOfLines={1}>
                  Branch: {data.vBranch || 'N/A'}
                </Text>
              </View>
              <View style={styles.verifiedBadge}>
                <Feather name="check-circle" size={12} color="#059669" />
                <Text style={styles.verifiedText}>Active</Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Details Grid */}
            <View style={styles.detailsGrid}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>ACCOUNT NAME</Text>
                <Text style={styles.detailValue} numberOfLines={1}>
                  {data.vAccountName || 'N/A'}
                </Text>
              </View>

              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>ACCOUNT NUMBER</Text>
                <Text style={[styles.detailValue, styles.accountNumText]} numberOfLines={1}>
                  {data.vACNO || 'N/A'}
                </Text>
              </View>

              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>IFSC CODE</Text>
                <Text style={[styles.detailValue, styles.uppercase]} numberOfLines={1}>
                  {data.vIFSC || 'N/A'}
                </Text>
              </View>

              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>MICR CODE</Text>
                <Text style={styles.detailValue} numberOfLines={1}>
                  {data.vMICR || 'N/A'}
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Actions Row */}
            <View style={styles.actionsRow}>
              {/* View Account */}
              <TouchableOpacity
                activeOpacity={0.7}
                style={[styles.actionBtn, styles.viewBtn]}
                onPress={() => setIsViewModalOpen(true)}
              >
                <Ionicons name="eye-outline" size={16} color="#EA580C" />
                <Text style={styles.viewBtnText}>View Account</Text>
              </TouchableOpacity>

              {/* Edit Account */}
              <TouchableOpacity
                activeOpacity={0.7}
                style={[styles.actionBtn, styles.editBtn]}
                onPress={onEdit}
              >
                <Feather name="edit-3" size={15} color="#16A34A" />
                <Text style={styles.editBtnText}>Edit</Text>
              </TouchableOpacity>

              {/* Delete Account */}
              <TouchableOpacity
                activeOpacity={0.7}
                style={[styles.actionBtn, styles.deleteBtn]}
                onPress={handleDelete}
              >
                <Feather name="trash-2" size={15} color="#DC2626" />
                <Text style={styles.deleteBtnText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <MaterialCommunityIcons name="bank-outline" size={36} color="#94A3B8" />
            </View>
            <Text style={styles.emptyTitle}>No Bank Details Available</Text>
            <Text style={styles.emptySubtitle}>
              You have not added any customer bank details yet. Add your bank details to enable smooth settlements and transactions.
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.addBtn}
              onPress={onEdit}
            >
              <Feather name="plus" size={16} color="#FFFFFF" />
              <Text style={styles.addBtnText}>Add Bank Details</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* VIEW ACCOUNT MODAL */}
      <Modal
        visible={isViewModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsViewModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderTitleRow}>
                <Ionicons name="information-circle-outline" size={20} color="#FFFFFF" />
                <Text style={styles.modalHeaderTitle}>Bank Account Details</Text>
              </View>
              <TouchableOpacity
                onPress={() => setIsViewModalOpen(false)}
                style={styles.modalCloseIconBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Feather name="x" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {/* Highlight Bank Banner */}
              <View style={styles.modalBankBanner}>
                <View style={styles.modalBankAvatar}>
                  <Text style={styles.modalBankAvatarText}>{bankInitial}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.modalBankName}>
                    {data?.vBankName || 'Bank Name Not Specified'}
                  </Text>
                  <Text style={styles.modalBranchName}>
                    Branch: {data?.vBranch || 'No Branch Provided'}
                  </Text>
                </View>
              </View>

              {/* Details List */}
              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>ACCOUNT NAME</Text>
                <Text style={styles.modalVal}>{data?.vAccountName || 'N/A'}</Text>
              </View>

              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>ACCOUNT NUMBER</Text>
                <Text style={[styles.modalVal, { fontWeight: '700', letterSpacing: 0.5 }]}>
                  {data?.vACNO || 'N/A'}
                </Text>
              </View>

              <View style={styles.modalDetailRow}>
                <Text style={styles.modalLabel}>IFSC CODE</Text>
                <Text style={[styles.modalVal, { textTransform: 'uppercase' }]}>
                  {data?.vIFSC || 'N/A'}
                </Text>
              </View>

              <View style={[styles.modalDetailRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.modalLabel}>MICR CODE</Text>
                <Text style={styles.modalVal}>{data?.vMICR || 'N/A'}</Text>
              </View>
            </ScrollView>

            {/* Modal Footer */}
            <View style={styles.modalFooter}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.modalCloseBtn}
                onPress={() => setIsViewModalOpen(false)}
              >
                <Text style={styles.modalCloseBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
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
  loadingBox: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 10,
    fontWeight: '500',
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
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bankAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bankAvatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2563EB',
  },
  bankNameText: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  branchText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 14,
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -6,
  },
  detailItem: {
    width: '50%',
    paddingHorizontal: 6,
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  accountNumText: {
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 6,
  },
  viewBtn: {
    flex: 2,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  viewBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#EA580C',
  },
  editBtn: {
    flex: 1.2,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  editBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#16A34A',
  },
  deleteBtn: {
    flex: 1.2,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  deleteBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#DC2626',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...shadow,
    elevation: 2,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EA580C',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  addBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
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
    maxHeight: 380,
  },
  modalBankBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#DBEAFE',
    marginBottom: 16,
  },
  modalBankAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBankAvatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2563EB',
  },
  modalBankName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  modalBranchName: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  modalDetailRow: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  modalVal: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#0F172A',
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
});
