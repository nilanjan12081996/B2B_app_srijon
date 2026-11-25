// @ts-nocheck
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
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
import { useDispatch } from 'react-redux';
import { fetchCustomerBankDetails } from '../../slice/paymentSlice';
import api from '../../utils/axiosConfig';
import { shadow } from '../tour/components/theme';

interface BankEditingViewProps {
  onBack: () => void;
  onSuccess: () => void;
  navigation?: any;
}

export const BankEditingView: React.FC<BankEditingViewProps> = ({
  onBack,
  onSuccess,
}) => {
  const dispatch = useDispatch();

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    vAccountName: '',
    vBankName: '',
    vBranch: '',
    vACNO: '',
    vIFSC: '',
    vMICR: '',
  });

  useEffect(() => {
    let isMounted = true;
    const fetchExisting = async () => {
      try {
        setLoading(true);
        const res = await api.get('customer-api/payments/get-bank-details');
        if (isMounted && (res.data?.status_code === 200 || res.data?.success) && res.data.data) {
          const d = res.data.data;
          setForm({
            vAccountName: d.vAccountName || '',
            vBankName: d.vBankName || '',
            vBranch: d.vBranch || '',
            vACNO: d.vACNO || '',
            vIFSC: d.vIFSC || '',
            vMICR: d.vMICR || '',
          });
        }
      } catch (e) {
        console.log('Error loading bank data for editing:', e);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchExisting();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleChange = (field: string, val: string) => {
    setForm(prev => ({ ...prev, [field]: val }));
  };

  const handleSubmit = async () => {
    if (!form.vAccountName.trim()) {
      Alert.alert('Validation Error', 'Please enter the Account Holder Name.');
      return;
    }
    if (!form.vBankName.trim()) {
      Alert.alert('Validation Error', 'Please enter the Bank Name.');
      return;
    }
    if (!form.vACNO.trim()) {
      Alert.alert('Validation Error', 'Please enter the Account Number.');
      return;
    }
    if (!form.vIFSC.trim()) {
      Alert.alert('Validation Error', 'Please enter the IFSC Code.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        vAccountName: form.vAccountName.trim(),
        vBankName: form.vBankName.trim(),
        vBranch: form.vBranch.trim(),
        vACNO: form.vACNO.trim(),
        vIFSC: form.vIFSC.trim().toUpperCase(),
        vMICR: form.vMICR.trim(),
      };

      const res = await api.post('customer-api/payments/update-bank-details', payload);

      if (res.data?.status_code === 200 || res.data?.success) {
        dispatch(fetchCustomerBankDetails() as any);
        Alert.alert('Success', 'Bank details updated successfully!', [
          {
            text: 'OK',
            onPress: () => onSuccess(),
          },
        ]);
      } else {
        Alert.alert('Update Failed', res.data?.msg || 'Could not update bank details.');
      }
    } catch (err: any) {
      console.log('Update bank error:', err);
      Alert.alert(
        'Error',
        err?.response?.data?.msg || err.message || 'An error occurred while updating bank details.'
      );
    } finally {
      setSubmitting(false);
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
        <Text style={styles.navTitle}>Bank Editing</Text>
        <View style={styles.navPlaceholder} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Orange Banner */}
        <View style={styles.banner}>
          <Text style={styles.bannerTitle}>Bank Editing</Text>
          <Text style={styles.bannerSubtitle}>
            Update your registered bank account details.
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#EA580C" />
            <Text style={styles.loadingText}>Fetching Current Bank Details...</Text>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.iconCircle}>
                <Feather name="edit-3" size={18} color="#EA580C" />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.cardTitle}>Account Information</Text>
                <Text style={styles.cardSubtitle}>
                  Please ensure details match your bank passbook/cheque
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Form Fields */}
            {/* Account Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Account Holder Name <Text style={styles.required}>*</Text>
              </Text>
              <View style={styles.inputBox}>
                <Feather name="user" size={16} color="#94A3B8" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. John Doe / TechCorp Pvt Ltd"
                  placeholderTextColor="#94A3B8"
                  value={form.vAccountName}
                  onChangeText={(val) => handleChange('vAccountName', val)}
                />
              </View>
            </View>

            {/* Bank Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Bank Name <Text style={styles.required}>*</Text>
              </Text>
              <View style={styles.inputBox}>
                <MaterialCommunityIcons
                  name="bank-outline"
                  size={17}
                  color="#94A3B8"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. HDFC Bank, State Bank of India"
                  placeholderTextColor="#94A3B8"
                  value={form.vBankName}
                  onChangeText={(val) => handleChange('vBankName', val)}
                />
              </View>
            </View>

            {/* Branch Name */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Branch Name</Text>
              <View style={styles.inputBox}>
                <Ionicons
                  name="business-outline"
                  size={16}
                  color="#94A3B8"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Salt Lake Sector V, Kolkata"
                  placeholderTextColor="#94A3B8"
                  value={form.vBranch}
                  onChangeText={(val) => handleChange('vBranch', val)}
                />
              </View>
            </View>

            {/* Account Number */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Account Number <Text style={styles.required}>*</Text>
              </Text>
              <View style={styles.inputBox}>
                <Ionicons
                  name="card-outline"
                  size={16}
                  color="#94A3B8"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="Enter Bank Account Number"
                  placeholderTextColor="#94A3B8"
                  keyboardType="numeric"
                  value={form.vACNO}
                  onChangeText={(val) => handleChange('vACNO', val)}
                />
              </View>
            </View>

            {/* IFSC Code */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                IFSC Code <Text style={styles.required}>*</Text>
              </Text>
              <View style={styles.inputBox}>
                <Feather
                  name="hash"
                  size={16}
                  color="#94A3B8"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={[styles.input, { textTransform: 'uppercase' }]}
                  placeholder="e.g. HDFC0001234"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="characters"
                  value={form.vIFSC}
                  onChangeText={(val) => handleChange('vIFSC', val)}
                />
              </View>
            </View>

            {/* MICR Code */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>MICR Code</Text>
              <View style={styles.inputBox}>
                <Feather
                  name="file-text"
                  size={16}
                  color="#94A3B8"
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 700240012 (Optional)"
                  placeholderTextColor="#94A3B8"
                  value={form.vMICR}
                  onChangeText={(val) => handleChange('vMICR', val)}
                />
              </View>
            </View>

            {/* Submit & Cancel Buttons */}
            <View style={styles.buttonsRow}>
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.cancelBtn}
                onPress={onBack}
                disabled={submitting}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.saveBtn, submitting && { opacity: 0.7 }]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Feather name="check" size={16} color="#FFFFFF" />
                    <Text style={styles.saveBtnText}>Save Bank Details</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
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
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  cardSubtitle: {
    fontSize: 11.5,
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
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13.5,
    color: '#0F172A',
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 10,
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
  saveBtn: {
    flex: 2,
    flexDirection: 'row',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  saveBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
