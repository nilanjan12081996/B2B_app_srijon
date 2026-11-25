//@ts-nocheck
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

export default function BusinessInformation({
  formData,
  setFormData,
  onNext,
  navigation,
}: any) {
  const {
    vendorType = 'B2B',
    vendorName = '',
    businessLegalName = '',
    ownerName = '',
    dob = '',
    email = '',
    password = '',
    confirmPassword = '',
  } = formData;

  const setVendorType = (v: string) => setFormData({ ...formData, vendorType: v });
  const setVendorName = (v: string) => setFormData({ ...formData, vendorName: v });
  const setBusinessLegalName = (v: string) => setFormData({ ...formData, businessLegalName: v });
  const setOwnerName = (v: string) => setFormData({ ...formData, ownerName: v });
  const setDob = (v: string) => setFormData({ ...formData, dob: v });
  const setEmail = (v: string) => setFormData({ ...formData, email: v });
  const setPassword = (v: string) => setFormData({ ...formData, password: v });
  const setConfirmPassword = (v: string) => setFormData({ ...formData, confirmPassword: v });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // DOB States
  const [showDayDrop, setShowDayDrop] = useState(false);
  const [showMonthDrop, setShowMonthDrop] = useState(false);
  const [showYearDrop, setShowYearDrop] = useState(false);

  const [dobDay, setDobDay] = useState(dob ? dob.split('-')[2] : '');
  const [dobMonth, setDobMonth] = useState(dob ? dob.split('-')[1] : '');
  const [dobYear, setDobYear] = useState(dob ? dob.split('-')[0] : '');

  useEffect(() => {
    if (dobDay && dobMonth && dobYear) {
      setDob(`${dobYear}-${dobMonth}-${dobDay}`);
    }
  }, [dobDay, dobMonth, dobYear]);

  const handleNextStep = () => {
    if (!vendorName || !ownerName || !email || !password || !confirmPassword) {
      Alert.alert('Required', 'Please fill in all mandatory fields.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    onNext();
  };

  return (
    <SafeAreaView
      className="flex-1 bg-[#fffbf7]"
      edges={['top', 'left', 'right']}
    >
      {/* Header Section */}
      <View className="flex-row items-center justify-between px-5 py-4 bg-transparent">
        <TouchableOpacity
          onPress={() => navigation?.goBack()}
          className="p-2 bg-orange-500 rounded-full shadow-sm"
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={18} color="#ffffff" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleNextStep}
          className="p-2 bg-orange-500 rounded-full shadow-sm"
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-forward" size={18} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 35 }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-xl font-bold text-[#1e2530] mb-3">
          Profile Registration
        </Text>

        {/* Steps indicator */}
        <View className="flex-row justify-between items-center mb-4">
          <Text className="text-xs text-gray-500 font-medium">Step 1 of 3</Text>
          <Text className="text-xs font-bold text-orange-600">
            Business & Account Details
          </Text>
        </View>

        {/* Customer Type Selection Card */}
        <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm mb-4">
          <Text className="text-[11px] font-bold text-orange-600 uppercase tracking-wider mb-3">
            CUSTOMER TYPE <Text className="text-red-500">*</Text>
          </Text>
          <View className="flex-row items-center space-x-3">
            <TouchableOpacity
              onPress={() => setVendorType('B2B')}
              className={`flex-1 flex-row items-center justify-center py-3 px-3 rounded-2xl border ${
                vendorType === 'B2B'
                  ? 'bg-orange-50 border-orange-500'
                  : 'bg-[#fffbf7] border-gray-200'
              }`}
              activeOpacity={0.8}
            >
              <Ionicons
                name={vendorType === 'B2B' ? 'radio-button-on' : 'radio-button-off'}
                size={18}
                color={vendorType === 'B2B' ? '#ea580c' : '#9ca3af'}
              />
              <Text
                className={`text-xs font-bold ml-2 ${
                  vendorType === 'B2B' ? 'text-orange-600' : 'text-gray-700'
                }`}
              >
                B2B Partner
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setVendorType('COR')}
              className={`flex-1 flex-row items-center justify-center py-3 px-3 rounded-2xl border ml-2 ${
                vendorType === 'COR'
                  ? 'bg-orange-50 border-orange-500'
                  : 'bg-[#fffbf7] border-gray-200'
              }`}
              activeOpacity={0.8}
            >
              <Ionicons
                name={vendorType === 'COR' ? 'radio-button-on' : 'radio-button-off'}
                size={18}
                color={vendorType === 'COR' ? '#ea580c' : '#9ca3af'}
              />
              <Text
                className={`text-xs font-bold ml-2 ${
                  vendorType === 'COR' ? 'text-orange-600' : 'text-gray-700'
                }`}
              >
                Corporate
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Main Card Container */}
        <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
          <Text className="text-[11px] font-bold text-orange-600 uppercase tracking-wider mb-3">
            BUSINESS INFORMATION
          </Text>

          {/* Travel Agent Name */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            Travel Agent Name <Text className="text-red-500">*</Text>
          </Text>
          <View className="flex-row items-center bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-1 mb-3.5">
            <Feather name="user" size={16} color="#f97316" />
            <TextInput
              placeholder="Enter Agent Name"
              placeholderTextColor="#9ca3af"
              value={vendorName}
              onChangeText={setVendorName}
              className="flex-1 text-xs text-[#1e2530] ml-3 font-medium"
            />
          </View>

          {/* Business Legal Name */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            Business Legal Name
          </Text>
          <View className="flex-row items-center bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-1 mb-3.5">
            <MaterialCommunityIcons
              name="office-building"
              size={16}
              color="#f97316"
            />
            <TextInput
              placeholder="Optional"
              placeholderTextColor="#9ca3af"
              value={businessLegalName}
              onChangeText={setBusinessLegalName}
              className="flex-1 text-xs text-[#1e2530] ml-3 font-medium"
            />
          </View>

          {/* Owner Name */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            Owner Name <Text className="text-red-500">*</Text>
          </Text>
          <View className="flex-row items-center bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-1 mb-3.5">
            <Feather name="user" size={16} color="#f97316" />
            <TextInput
              placeholder="Enter Owner Name"
              placeholderTextColor="#9ca3af"
              value={ownerName}
              onChangeText={setOwnerName}
              className="flex-1 text-xs text-[#1e2530] ml-3 font-medium"
            />
          </View>

          {/* Date of Birth */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            Date of Birth
          </Text>
          <View className="flex-row items-center justify-between mb-5">
            {/* Day */}
            <TouchableOpacity
              onPress={() => setShowDayDrop(true)}
              className="flex-1 flex-row items-center justify-between bg-[#fffbf7] border border-gray-200 rounded-xl px-3 py-3"
            >
              <Text className={`text-xs ${dobDay ? 'text-[#1e2530]' : 'text-gray-400'}`}>
                {dobDay || 'DD'}
              </Text>
              <Ionicons name="chevron-down" size={14} color="#6b7280" />
            </TouchableOpacity>

            {/* Month */}
            <TouchableOpacity
              onPress={() => setShowMonthDrop(true)}
              className="flex-1 flex-row items-center justify-between bg-[#fffbf7] border border-gray-200 rounded-xl px-3 py-3 mx-2"
            >
              <Text className={`text-xs ${dobMonth ? 'text-[#1e2530]' : 'text-gray-400'}`}>
                {dobMonth || 'MM'}
              </Text>
              <Ionicons name="chevron-down" size={14} color="#6b7280" />
            </TouchableOpacity>

            {/* Year */}
            <TouchableOpacity
              onPress={() => setShowYearDrop(true)}
              className="flex-1 flex-row items-center justify-between bg-[#fffbf7] border border-gray-200 rounded-xl px-3 py-3"
            >
              <Text className={`text-xs ${dobYear ? 'text-[#1e2530]' : 'text-gray-400'}`}>
                {dobYear || 'YYYY'}
              </Text>
              <Ionicons name="chevron-down" size={14} color="#6b7280" />
            </TouchableOpacity>
          </View>

          {/* DOB Modals */}
          {/* Day Modal */}
          <Modal visible={showDayDrop} transparent animationType="fade">
            <TouchableOpacity
              className="flex-1 justify-center bg-black/30 px-5"
              activeOpacity={1}
              onPress={() => setShowDayDrop(false)}
            >
              <TouchableOpacity
                activeOpacity={1}
                className="bg-white rounded-2xl overflow-hidden max-h-[45%]"
              >
                <ScrollView keyboardShouldPersistTaps="handled">
                  {Array.from({ length: 31 }, (_, i) => (i + 1).toString().padStart(2, '0')).map(
                    (day) => (
                      <TouchableOpacity
                        key={day}
                        onPress={() => {
                          setDobDay(day);
                          setShowDayDrop(false);
                        }}
                        className="px-4 py-3.5 border-b border-gray-50 active:bg-orange-50"
                      >
                        <Text className="text-xs font-medium text-center text-[#1e2530]">
                          {day}
                        </Text>
                      </TouchableOpacity>
                    )
                  )}
                </ScrollView>
              </TouchableOpacity>
            </TouchableOpacity>
          </Modal>

          {/* Month Modal */}
          <Modal visible={showMonthDrop} transparent animationType="fade">
            <TouchableOpacity
              className="flex-1 justify-center bg-black/30 px-5"
              activeOpacity={1}
              onPress={() => setShowMonthDrop(false)}
            >
              <TouchableOpacity
                activeOpacity={1}
                className="bg-white rounded-2xl overflow-hidden max-h-[45%]"
              >
                <ScrollView keyboardShouldPersistTaps="handled">
                  {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map(
                    (month, idx) => {
                      const monthNames = [
                        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
                      ];
                      return (
                        <TouchableOpacity
                          key={month}
                          onPress={() => {
                            setDobMonth(month);
                            setShowMonthDrop(false);
                          }}
                          className="px-4 py-3.5 border-b border-gray-50 active:bg-orange-50"
                        >
                          <Text className="text-xs font-medium text-center text-[#1e2530]">
                            {monthNames[idx]} ({month})
                          </Text>
                        </TouchableOpacity>
                      );
                    }
                  )}
                </ScrollView>
              </TouchableOpacity>
            </TouchableOpacity>
          </Modal>

          {/* Year Modal */}
          <Modal visible={showYearDrop} transparent animationType="fade">
            <TouchableOpacity
              className="flex-1 justify-center bg-black/30 px-5"
              activeOpacity={1}
              onPress={() => setShowYearDrop(false)}
            >
              <TouchableOpacity
                activeOpacity={1}
                className="bg-white rounded-2xl overflow-hidden max-h-[45%]"
              >
                <ScrollView keyboardShouldPersistTaps="handled">
                  {Array.from({ length: 100 }, (_, i) =>
                    (new Date().getFullYear() - 18 - i).toString()
                  ).map((year) => (
                    <TouchableOpacity
                      key={year}
                      onPress={() => {
                        setDobYear(year);
                        setShowYearDrop(false);
                      }}
                      className="px-4 py-3.5 border-b border-gray-50 active:bg-orange-50"
                    >
                      <Text className="text-xs font-medium text-center text-[#1e2530]">
                        {year}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </TouchableOpacity>
            </TouchableOpacity>
          </Modal>

          <Text className="text-[11px] font-bold text-orange-600 uppercase tracking-wider mb-3 mt-1">
            ACCOUNT CREDENTIALS
          </Text>

          {/* Email */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            Email <Text className="text-red-500">*</Text>
          </Text>
          <View className="flex-row items-center bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-1 mb-3.5">
            <Feather name="mail" size={16} color="#f97316" />
            <TextInput
              placeholder="Enter Email ID"
              placeholderTextColor="#9ca3af"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              className="flex-1 text-xs text-[#1e2530] ml-3 font-medium"
            />
          </View>

          {/* Password */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            Password <Text className="text-red-500">*</Text>
          </Text>
          <View className="flex-row items-center bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-1 mb-3.5">
            <Feather name="lock" size={16} color="#f97316" />
            <TextInput
              secureTextEntry={!showPassword}
              placeholder="Create Password"
              placeholderTextColor="#9ca3af"
              value={password}
              onChangeText={setPassword}
              className="flex-1 text-xs text-[#1e2530] ml-3 font-medium"
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              <Feather
                name={showPassword ? 'eye' : 'eye-off'}
                size={16}
                color="#9ca3af"
              />
            </TouchableOpacity>
          </View>

          {/* Confirm Password */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            Confirm Password <Text className="text-red-500">*</Text>
          </Text>
          <View className="flex-row items-center bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-1">
            <Feather name="lock" size={16} color="#f97316" />
            <TextInput
              secureTextEntry={!showConfirmPassword}
              placeholder="Confirm Password"
              placeholderTextColor="#9ca3af"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              className="flex-1 text-xs text-[#1e2530] ml-3 font-medium"
            />
            <TouchableOpacity
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              <Feather
                name={showConfirmPassword ? 'eye' : 'eye-off'}
                size={16}
                color="#9ca3af"
              />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
