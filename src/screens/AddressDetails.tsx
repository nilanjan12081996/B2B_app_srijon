//@ts-nocheck
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import { useDispatch, useSelector } from 'react-redux';
import { getVendorProfile, getVendorAddress } from '../slice/authSlice';
import { fetchStates, fetchCities } from '../slice/locationSlice';
import { updateVendorAddress } from '../slice/infoSlice';

interface AddressDetailsProps {
  onNavigate?: (screen: string) => void;
  navigation?: any;
}

export default function AddressDetails({ onNavigate, navigation }: AddressDetailsProps) {
  const dispatch = useDispatch();
  const { address, user, loading } = useSelector((state: any) => state.auth);
  const { states, cities } = useSelector((state: any) => state.location);

  // State for managing addresses
  const [addresses, setAddresses] = useState({
    billing: 'Loading...',
    shipping: 'Loading...',
  });

  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [formData, setFormData] = useState<any>({
    vAddress: '',
    stateId: null,
    cityId: null,
    vPincode: '',
  });

  const [isStateDropdownOpen, setIsStateDropdownOpen] = useState(false);
  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState(false);
  const [searchState, setSearchState] = useState('');
  const [searchCity, setSearchCity] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    dispatch(getVendorAddress() as any);
  }, [dispatch]);

  useEffect(() => {
    if (address) {
      const parts = [
        user?.stateName,
        user?.cityName,
        user?.countryName,
        address.vPincode
      ].filter(item => item && item !== '' && item !== 'null');
      
      const fullAddress = parts.length > 0 ? parts.join(', ') : 'Not provided';
      setAddresses({
        billing: fullAddress,
        shipping: fullAddress,
      });
    } else {
      setAddresses({
        billing: 'Not provided',
        shipping: 'Not provided',
      });
    }
  }, [address, user]);

  const handleEditAddress = () => {
    setFormData({
      vAddress: address?.vAddress || '',
      stateId: address?.stateId || null,
      cityId: address?.cityId || null,
      vPincode: address?.vPincode || '',
    });
    dispatch(fetchStates(address?.countryId || user?.countryId || 105) as any);
    if (address?.stateId) dispatch(fetchCities(address.stateId) as any);
    setIsEditModalVisible(true);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const payload = {
        ...formData,
        countryId: address?.countryId || user?.countryId || 105,
      };
      await dispatch(updateVendorAddress(payload) as any).unwrap();
      await dispatch(getVendorAddress() as any).unwrap();
      await dispatch(getVendorProfile() as any).unwrap();
      setIsEditModalVisible(false);
      Alert.alert('Success', 'Address updated successfully');
    } catch (err) {
      console.log('Error updating address', err);
      Alert.alert('Error', 'Failed to update address');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStateName = (id: any) => {
    const s = states.find((st: any) => String(st.id) === String(id));
    return s ? s.stateName : 'Select State...';
  };

  const getCityName = (id: any) => {
    const c = cities.find((ct: any) => String(ct.id) === String(id));
    return c ? c.cityName : 'Select City...';
  };

  const filteredStates = states.filter((s: any) => s.stateName?.toLowerCase().includes(searchState.toLowerCase()));
  const filteredCities = cities.filter((c: any) => c.cityName?.toLowerCase().includes(searchCity.toLowerCase()));

  return (
    <SafeAreaView
      className="flex-1 bg-[#fffbf7]"
      edges={['top', 'left', 'right']}
    >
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
        <Text className="text-lg font-bold text-[#1e2530]">
          Address Details
        </Text>
        <View className="p-2" />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Outer Card Container */}
        <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
          {/* Card Top Title Section */}
          <View className="flex-row items-start mb-4 pb-4 border-b border-gray-100">
            <View className="p-2 bg-orange-50 rounded-full mr-3">
              <Feather name="map-pin" size={18} color="#f97316" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold text-[#1e2530]">
                Address Details
              </Text>
              <Text className="text-xs text-gray-400 mt-0.5">
                Billing & shipping
              </Text>
            </View>
          </View>

          {/* Billing Address Sub-card */}
          <View className="bg-[#fffbf7] rounded-2xl p-4 mb-3.5 border border-orange-100/60 relative">
            <View className="flex-row justify-between items-start mb-1">
              <Text className="text-xs font-bold text-orange-600 tracking-wide">
                Billing Address
              </Text>
              <TouchableOpacity
                onPress={handleEditAddress}
                className="p-1"
                activeOpacity={0.7}
              >
                <Feather name="edit-2" size={14} color="#1e2530" />
              </TouchableOpacity>
            </View>
            <Text className="text-xs text-gray-600 font-medium leading-5">
              {addresses.billing}
            </Text>
          </View>

          {/* Shipping Address Sub-card */}
          <View className="bg-[#fffbf7] rounded-2xl p-4 mb-5 border border-orange-100/60">
            <View className="flex-row justify-between items-start mb-1">
              <Text className="text-xs font-bold text-orange-600 tracking-wide">
                Shipping Address
              </Text>
            </View>
            <Text className="text-xs text-gray-600 font-medium leading-5">
              {addresses.shipping}
            </Text>
          </View>

        </View>
      </ScrollView>

      {/* Edit Address Modal */}
      <Modal visible={isEditModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-5 min-h-[50%]">
            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-lg font-bold text-[#1e2530]">Edit Address</Text>
              <TouchableOpacity onPress={() => setIsEditModalVisible(false)} className="p-2 bg-gray-100 rounded-full">
                <Ionicons name="close" size={20} color="#1e2530" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View className="space-y-4 mb-5">

                {/* Address Line 1 */}
                <View>
                  <Text className="text-[11px] font-medium text-gray-700 mb-1">Address Line 1</Text>
                  <TextInput
                    value={formData.vAddress}
                    onChangeText={(text) => setFormData({ ...formData, vAddress: text })}
                    placeholder="Enter address"
                    placeholderTextColor="#9ca3af"
                    className="w-full rounded-lg border border-orange-100 bg-orange-50/40 px-3 py-2.5 text-[12px] text-gray-800"
                  />
                </View>

                {/* State Dropdown */}
                <View className="relative z-50">
                  <Text className="text-[11px] font-medium text-gray-700 mb-1">State</Text>
                  <TouchableOpacity
                    onPress={() => setIsStateDropdownOpen(true)}
                    className="w-full flex-row justify-between items-center rounded-lg border border-orange-100 bg-orange-50/40 px-3 py-2.5"
                  >
                    <Text className={`text-[12px] ${formData.stateId ? 'text-gray-800' : 'text-gray-400'}`}>
                      {getStateName(formData.stateId)}
                    </Text>
                    <Feather name="chevron-down" size={16} color="#6b7280" />
                  </TouchableOpacity>
                  <Modal visible={isStateDropdownOpen} transparent animationType="fade">
                    <TouchableOpacity 
                      className="flex-1 justify-center bg-black/30 px-5" 
                      activeOpacity={1} 
                      onPress={() => setIsStateDropdownOpen(false)}
                    >
                      <TouchableOpacity activeOpacity={1} className="bg-white rounded-2xl overflow-hidden max-h-[50%] shadow-lg">
                        <View className="p-3 border-b border-gray-100 flex-row items-center bg-gray-50">
                          <Feather name="search" size={16} color="#9ca3af" />
                          <TextInput
                            placeholder="Search State..."
                            value={searchState}
                            onChangeText={setSearchState}
                            className="flex-1 ml-2 text-xs text-[#1e2530]"
                            placeholderTextColor="#9ca3af"
                            autoCapitalize="none"
                          />
                        </View>
                        <ScrollView keyboardShouldPersistTaps="handled">
                          {filteredStates.map((st: any, index: number) => (
                            <TouchableOpacity
                              key={index}
                              className="px-4 py-3 border-b border-gray-50 active:bg-orange-50"
                              onPress={() => {
                                setFormData({ ...formData, stateId: st.id, cityId: null });
                                setIsStateDropdownOpen(false);
                                setSearchState('');
                                dispatch(fetchCities(st.id) as any);
                              }}
                            >
                              <Text className="text-xs font-medium text-[#1e2530]">{st.stateName}</Text>
                            </TouchableOpacity>
                          ))}
                          {filteredStates.length === 0 && (
                            <View className="p-4 items-center">
                              <Text className="text-xs text-gray-400">No states found</Text>
                            </View>
                          )}
                        </ScrollView>
                      </TouchableOpacity>
                    </TouchableOpacity>
                  </Modal>
                </View>

                {/* City Dropdown */}
                <View className="relative">
                  <Text className="text-[11px] font-medium text-gray-700 mb-1">City</Text>
                  <TouchableOpacity
                    onPress={() => setIsCityDropdownOpen(true)}
                    disabled={!formData.stateId}
                    className={`w-full flex-row justify-between items-center rounded-lg border border-orange-100 px-3 py-2.5 ${!formData.stateId ? 'bg-gray-100' : 'bg-orange-50/40'}`}
                  >
                    <Text className={`text-[12px] ${formData.cityId ? 'text-gray-800' : 'text-gray-400'}`}>
                      {getCityName(formData.cityId)}
                    </Text>
                    <Feather name="chevron-down" size={16} color="#6b7280" />
                  </TouchableOpacity>
                  <Modal visible={isCityDropdownOpen} transparent animationType="fade">
                    <TouchableOpacity 
                      className="flex-1 justify-center bg-black/30 px-5" 
                      activeOpacity={1} 
                      onPress={() => setIsCityDropdownOpen(false)}
                    >
                      <TouchableOpacity activeOpacity={1} className="bg-white rounded-2xl overflow-hidden max-h-[50%] shadow-lg">
                        <View className="p-3 border-b border-gray-100 flex-row items-center bg-gray-50">
                          <Feather name="search" size={16} color="#9ca3af" />
                          <TextInput
                            placeholder="Search City..."
                            value={searchCity}
                            onChangeText={setSearchCity}
                            className="flex-1 ml-2 text-xs text-[#1e2530]"
                            placeholderTextColor="#9ca3af"
                            autoCapitalize="none"
                          />
                        </View>
                        <ScrollView keyboardShouldPersistTaps="handled">
                          {filteredCities.map((ct: any, index: number) => (
                            <TouchableOpacity
                              key={index}
                              className="px-4 py-3 border-b border-gray-50 active:bg-orange-50"
                              onPress={() => {
                                setFormData({ ...formData, cityId: ct.id });
                                setIsCityDropdownOpen(false);
                                setSearchCity('');
                              }}
                            >
                              <Text className="text-[12px] text-gray-700">{ct.cityName}</Text>
                            </TouchableOpacity>
                          ))}
                          {filteredCities.length === 0 && (
                            <View className="p-4 items-center">
                              <Text className="text-xs text-gray-400">No cities found</Text>
                            </View>
                          )}
                        </ScrollView>
                      </TouchableOpacity>
                    </TouchableOpacity>
                  </Modal>
                </View>

                {/* Zip Code */}
                <View>
                  <Text className="text-[11px] font-medium text-gray-700 mb-1">Zip Code</Text>
                  <TextInput
                    value={formData.vPincode}
                    onChangeText={(text) => setFormData({ ...formData, vPincode: text })}
                    placeholder="Zip code"
                    placeholderTextColor="#9ca3af"
                    keyboardType="number-pad"
                    className="w-full rounded-lg border border-orange-100 bg-orange-50/40 px-3 py-2.5 text-[12px] text-gray-800"
                  />
                </View>
              </View>

              <View className="flex-row justify-end mt-2 mb-4">
                <TouchableOpacity
                  onPress={handleSubmit}
                  disabled={isSubmitting}
                  className={`bg-orange-500 py-3 px-6 rounded-xl flex-row items-center ${isSubmitting ? 'opacity-70' : ''}`}
                >
                  {isSubmitting && <ActivityIndicator size="small" color="#fff" className="mr-2" />}
                  <Text className="text-white font-bold">
                    {isSubmitting ? 'Saving...' : 'Save Address'}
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

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 35,
  },
});
