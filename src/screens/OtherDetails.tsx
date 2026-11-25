//@ts-nocheck
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import { getVendorProfile } from '../slice/authSlice';
import {
  getVendorGstDetails,
  updateVendorGstDetails,
  vendorGstTreatmentList,
  vendorGstStateCodeList,
} from '../slice/infoSlice';

interface OtherDetailsProps {
  onNavigate?: (screen: string) => void;
  navigation?: any;
}

export default function OtherDetails({ onNavigate, navigation }: OtherDetailsProps) {
  const dispatch = useDispatch();
  const { user } = useSelector((state: any) => state.auth);
  const { gstDetails, gstTreatments, gstStateCodes, gstLoading } = useSelector(
    (state: any) => state.info
  );

  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [formData, setFormData] = useState<any>({
    gstTreatmentId: null,
    placeOfSupplyId: null,
    gstin: '',
    businessLegalName: '',
    businessTradeName: '',
    vPan: '',
    vWebsite: '',
    department: '',
    designation: '',
  });

  const [isGstTreatmentDropOpen, setIsGstTreatmentDropOpen] = useState(false);
  const [isPlaceOfSupplyDropOpen, setIsPlaceOfSupplyDropOpen] = useState(false);
  const [searchGstTreatment, setSearchGstTreatment] = useState('');
  const [searchPlaceOfSupply, setSearchPlaceOfSupply] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    dispatch(getVendorGstDetails() as any);
  }, [dispatch]);

  const getCurrencyName = (id: string | number) => {
    if (String(id) === '1') return 'INR';
    return id ? `Currency ID: ${id}` : 'Not provided';
  };

  const details = {
    vendorType: user?.vType || 'Not provided',
    defaultCurrency: getCurrencyName(user?.currencyId),
    gstTreatment: gstDetails?.gstTreatment?.gstCategoryName || user?.gstTreatment?.name || 'Not provided',
    placeOfSupply: gstDetails?.placeOfSupply?.stateName || user?.placeOfSupply?.stateName || 'Not provided',
    taxPreference: gstDetails?.taxPreference || user?.taxPreference || 'Not provided',
    vendorLanguage: 'English',
  };

  const handleEdit = () => {
    setFormData({
      gstTreatmentId: gstDetails?.gstTreatmentId || null,
      placeOfSupplyId: gstDetails?.placeOfSupplyId || null,
      gstin: gstDetails?.gstin || '',
      businessLegalName: gstDetails?.businessLegalName || '',
      businessTradeName: gstDetails?.businessTradeName || '',
      vPan: gstDetails?.vPan || '',
      vWebsite: gstDetails?.vWebsite || '',
      department: gstDetails?.department || '',
      designation: gstDetails?.designation || '',
    });
    dispatch(vendorGstTreatmentList() as any);
    dispatch(vendorGstStateCodeList() as any);
    setIsEditModalVisible(true);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await dispatch(updateVendorGstDetails(formData) as any).unwrap();
      await dispatch(getVendorGstDetails() as any).unwrap();
      await dispatch(getVendorProfile() as any).unwrap();
      setIsEditModalVisible(false);
      Alert.alert('Success', 'Details updated successfully');
    } catch (err) {
      console.log('Error updating details', err);
      Alert.alert('Error', 'Failed to update details');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getGstTreatmentName = (id: any) => {
    const t = gstTreatments.find((item: any) => String(item.id) === String(id));
    return t ? t.gstCategoryName : 'Select GST Treatment...';
  };

  const getPlaceOfSupplyName = (id: any) => {
    const p = gstStateCodes.find((item: any) => String(item.id) === String(id));
    return p ? p.label : 'Select Place of Supply...';
  };

  const filteredGstTreatments = gstTreatments.filter((t: any) =>
    t.gstCategoryName?.toLowerCase().includes(searchGstTreatment.toLowerCase())
  );
  const filteredPlaceOfSupplies = gstStateCodes.filter((p: any) =>
    p.label?.toLowerCase().includes(searchPlaceOfSupply.toLowerCase())
  );

  const textFields = [
    { label: 'GSTIN / UIN', name: 'gstin' },
    { label: 'Business Legal Name', name: 'businessLegalName' },
    { label: 'Business Trade Name', name: 'businessTradeName' },
    { label: 'PAN', name: 'vPan' },
    { label: 'Website URL', name: 'vWebsite' },
    { label: 'Department', name: 'department' },
    { label: 'Designation', name: 'designation' },
  ];

  return (
    <SafeAreaView className="flex-1 bg-[#fffbf7]" edges={['top', 'left', 'right']}>
      {/* Header Section */}
      <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-100 bg-white">
        <TouchableOpacity
          onPress={() => {
            if (navigation) {
              navigation.goBack();
            } else if (onNavigate) {
              onNavigate('overview');
            }
          }}
          className="p-1"
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#1e2530" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-[#1e2530]">Other Details</Text>
        <TouchableOpacity
          onPress={handleEdit}
          className="p-2 bg-orange-50 rounded-full border border-orange-100"
          activeOpacity={0.7}
        >
          <Feather name="edit-2" size={16} color="#f97316" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 35 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
          {/* Card Header */}
          <View className="flex-row items-center mb-4 pb-4 border-b border-gray-100">
            <View className="p-2.5 bg-orange-50 rounded-2xl mr-3">
              <MaterialCommunityIcons name="office-building" size={18} color="#f97316" />
            </View>
            <View>
              <Text className="text-base font-bold text-[#1e2530]">Other Details</Text>
              <Text className="text-xs text-gray-400 mt-0.5">GST & business info</Text>
            </View>
          </View>

          {/* Rows */}
          <DetailRow label="Vendor Type" value={details.vendorType} />
          <DetailRow label="Default Currency" value={details.defaultCurrency} />
          <DetailRow label="GST Treatment" value={details.gstTreatment} />
          <DetailRow label="Place of Supply" value={details.placeOfSupply} />
          <DetailRow label="Tax Preference" value={details.taxPreference} />
          <DetailRow label="Vendor Language" value={details.vendorLanguage} isLast={true} />

          {/* Edit Details Button */}
          <TouchableOpacity
            onPress={handleEdit}
            className="mt-6 bg-orange-500 rounded-2xl py-3.5 flex-row items-center justify-center shadow-sm"
            activeOpacity={0.8}
          >
            <Feather name="edit-2" size={14} color="#ffffff" />
            <Text className="text-xs font-bold text-white ml-2 tracking-wide">
              Edit Details
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Edit Modal */}
      <Modal visible={isEditModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-5 max-h-[90%] min-h-[50%]">
            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-lg font-bold text-[#1e2530]">Edit Information</Text>
              <TouchableOpacity onPress={() => setIsEditModalVisible(false)} className="p-2 bg-gray-100 rounded-full">
                <Ionicons name="close" size={20} color="#1e2530" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View className="space-y-4 mb-5">
                {/* GST Treatment Dropdown */}
                <View className="relative z-50">
                  <Text className="text-[11px] font-medium text-gray-700 mb-1">GST Treatment</Text>
                  <TouchableOpacity
                    onPress={() => setIsGstTreatmentDropOpen(true)}
                    className="w-full flex-row justify-between items-center rounded-lg border border-orange-100 bg-orange-50/40 px-3 py-2.5"
                  >
                    <Text className={`text-[12px] ${formData.gstTreatmentId ? 'text-gray-800' : 'text-gray-400'}`}>
                      {getGstTreatmentName(formData.gstTreatmentId)}
                    </Text>
                    <Feather name="chevron-down" size={16} color="#6b7280" />
                  </TouchableOpacity>

                  <Modal visible={isGstTreatmentDropOpen} transparent animationType="fade">
                    <TouchableOpacity
                      className="flex-1 justify-center bg-black/30 px-5"
                      activeOpacity={1}
                      onPress={() => setIsGstTreatmentDropOpen(false)}
                    >
                      <TouchableOpacity activeOpacity={1} className="bg-white rounded-2xl overflow-hidden max-h-[50%] shadow-lg">
                        <View className="p-3 border-b border-gray-100 flex-row items-center bg-gray-50">
                          <Feather name="search" size={16} color="#9ca3af" />
                          <TextInput
                            placeholder="Search GST Treatment..."
                            value={searchGstTreatment}
                            onChangeText={setSearchGstTreatment}
                            className="flex-1 ml-2 text-xs text-[#1e2530]"
                            placeholderTextColor="#9ca3af"
                            autoCapitalize="none"
                          />
                        </View>
                        <ScrollView keyboardShouldPersistTaps="handled">
                          {filteredGstTreatments.map((t: any, index: number) => (
                            <TouchableOpacity
                              key={index}
                              className="px-4 py-3 border-b border-gray-50 active:bg-orange-50"
                              onPress={() => {
                                setFormData({ ...formData, gstTreatmentId: t.id });
                                setIsGstTreatmentDropOpen(false);
                                setSearchGstTreatment('');
                              }}
                            >
                              <Text className="text-xs font-medium text-[#1e2530]">{t.gstCategoryName}</Text>
                            </TouchableOpacity>
                          ))}
                          {filteredGstTreatments.length === 0 && (
                            <View className="p-4 items-center">
                              <Text className="text-xs text-gray-400">No GST Treatments found</Text>
                            </View>
                          )}
                        </ScrollView>
                      </TouchableOpacity>
                    </TouchableOpacity>
                  </Modal>
                </View>

                {/* Place of Supply Dropdown */}
                <View className="relative">
                  <Text className="text-[11px] font-medium text-gray-700 mb-1">Place of Supply</Text>
                  <TouchableOpacity
                    onPress={() => setIsPlaceOfSupplyDropOpen(true)}
                    className="w-full flex-row justify-between items-center rounded-lg border border-orange-100 bg-orange-50/40 px-3 py-2.5"
                  >
                    <Text className={`text-[12px] ${formData.placeOfSupplyId ? 'text-gray-800' : 'text-gray-400'}`}>
                      {getPlaceOfSupplyName(formData.placeOfSupplyId)}
                    </Text>
                    <Feather name="chevron-down" size={16} color="#6b7280" />
                  </TouchableOpacity>

                  <Modal visible={isPlaceOfSupplyDropOpen} transparent animationType="fade">
                    <TouchableOpacity
                      className="flex-1 justify-center bg-black/30 px-5"
                      activeOpacity={1}
                      onPress={() => setIsPlaceOfSupplyDropOpen(false)}
                    >
                      <TouchableOpacity activeOpacity={1} className="bg-white rounded-2xl overflow-hidden max-h-[50%] shadow-lg">
                        <View className="p-3 border-b border-gray-100 flex-row items-center bg-gray-50">
                          <Feather name="search" size={16} color="#9ca3af" />
                          <TextInput
                            placeholder="Search Place of Supply..."
                            value={searchPlaceOfSupply}
                            onChangeText={setSearchPlaceOfSupply}
                            className="flex-1 ml-2 text-xs text-[#1e2530]"
                            placeholderTextColor="#9ca3af"
                            autoCapitalize="none"
                          />
                        </View>
                        <ScrollView keyboardShouldPersistTaps="handled">
                          {filteredPlaceOfSupplies.map((p: any, index: number) => (
                            <TouchableOpacity
                              key={index}
                              className="px-4 py-3 border-b border-gray-50 active:bg-orange-50"
                              onPress={() => {
                                setFormData({ ...formData, placeOfSupplyId: p.id });
                                setIsPlaceOfSupplyDropOpen(false);
                                setSearchPlaceOfSupply('');
                              }}
                            >
                              <Text className="text-[12px] text-gray-700">{p.label}</Text>
                            </TouchableOpacity>
                          ))}
                          {filteredPlaceOfSupplies.length === 0 && (
                            <View className="p-4 items-center">
                              <Text className="text-xs text-gray-400">No matching place of supply found</Text>
                            </View>
                          )}
                        </ScrollView>
                      </TouchableOpacity>
                    </TouchableOpacity>
                  </Modal>
                </View>

                {/* Text Fields */}
                {textFields.map((field, index) => (
                  <View key={index}>
                    <Text className="text-[11px] font-medium text-gray-700 mb-1">{field.label}</Text>
                    <TextInput
                      value={formData[field.name]}
                      onChangeText={(text) => setFormData({ ...formData, [field.name]: text })}
                      placeholder={`Enter ${field.label}`}
                      placeholderTextColor="#9ca3af"
                      className="w-full rounded-lg border border-orange-100 bg-orange-50/40 px-3 py-2.5 text-[12px] text-gray-800"
                    />
                  </View>
                ))}
              </View>

              <View className="flex-row justify-end mt-2 mb-4">
                <TouchableOpacity
                  onPress={handleSubmit}
                  disabled={isSubmitting}
                  className={`bg-orange-500 py-3 px-6 rounded-xl flex-row items-center ${isSubmitting ? 'opacity-70' : ''
                    }`}
                >
                  {isSubmitting && <ActivityIndicator size="small" color="#fff" className="mr-2" />}
                  <Text className="text-white font-bold">
                    {isSubmitting ? 'Saving...' : 'Save Information'}
                  </Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const DetailRow = ({ label, value, isLast = false }: { label: string; value: string; isLast?: boolean }) => (
  <View className={`flex-row justify-between items-center py-3.5 ${!isLast ? 'border-b border-gray-100' : ''}`}>
    <Text className="text-xs font-medium text-gray-400">{label}</Text>
    <Text className="text-xs font-bold text-[#1e2530] text-right flex-1 ml-4">{value}</Text>
  </View>
);
