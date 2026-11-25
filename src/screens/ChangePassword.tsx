//@ts-nocheck
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
// import { Feather, Ionicons, MaterialCommunityIcons } from "./common/Icons";
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import { useDispatch } from 'react-redux';
import { changePassword } from '../slice/authSlice';

export default function ChangePassword({ navigation }: any) {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const dispatch = useDispatch();

  const handleUpdatePassword = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all password fields.');
      return;
    }

    const isLengthValid = newPassword.length >= 8;
    const isComplexityValid = /[A-Za-z]/.test(newPassword) && /[0-9]/.test(newPassword);
    const hasNoSpaces = newPassword.length > 0 && !/\s/.test(newPassword);

    if (!isLengthValid || !isComplexityValid || !hasNoSpaces) {
      Alert.alert('Error', 'Please ensure your new password meets all the requirements.');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const resultAction = await dispatch(
        changePassword({ oldPassword, newPassword, confirmPassword }) as any
      );
      if (changePassword.fulfilled.match(resultAction)) {
        Alert.alert('Success', 'Password updated successfully!');
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        Alert.alert('Error', resultAction.payload as string || 'Failed to update password');
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView
      className="flex-1 bg-[#fffbf7]"
      edges={['top', 'left', 'right']}
    >
      {/* Header Section */}
      <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-100 bg-white">
        <TouchableOpacity
          onPress={() => {
            if (navigation && navigation.goBack) {
              navigation.goBack();
            }
          }}
          className="p-1"
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#1e2530" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-[#1e2530]">
          Change Password
        </Text>
        <View className="w-6" /> {/* Spacer */}
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 35 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Icon and Subtitle */}
        <View className="items-center mb-6">
          <View className="w-16 h-16 rounded-full bg-orange-50 items-center justify-center mb-2.5 border border-orange-100">
            <Feather name="shield" size={28} color="#f97316" />
          </View>
          <Text className="text-xs font-medium text-gray-500">
            Update your password
          </Text>
        </View>

        {/* Inputs Card Container */}
        <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm mb-6">
          {/* Old Password */}
          <Text className="text-xs font-bold text-gray-600 mb-1.5">
            Old Password
          </Text>
          <View className="flex-row items-center bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-3 mb-4">
            <Feather name="lock" size={16} color="#9ca3af" />
            <TextInput
              secureTextEntry={!showOld}
              placeholder="Enter old password"
              placeholderTextColor="#9ca3af"
              value={oldPassword}
              onChangeText={setOldPassword}
              className="flex-1 text-xs text-[#1e2530] ml-3 font-medium"
            />
            <TouchableOpacity onPress={() => setShowOld(!showOld)}>
              <Feather
                name={showOld ? 'eye' : 'eye-off'}
                size={16}
                color="#9ca3af"
              />
            </TouchableOpacity>
          </View>

          {/* New Password */}
          <Text className="text-xs font-bold text-gray-600 mb-1.5">
            New Password
          </Text>
          <View className="flex-row items-center bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-3 mb-4">
            <Feather name="lock" size={16} color="#9ca3af" />
            <TextInput
              secureTextEntry={!showNew}
              placeholder="Enter new password"
              placeholderTextColor="#9ca3af"
              value={newPassword}
              onChangeText={setNewPassword}
              className="flex-1 text-xs text-[#1e2530] ml-3 font-medium"
            />
            <TouchableOpacity onPress={() => setShowNew(!showNew)}>
              <Feather
                name={showNew ? 'eye' : 'eye-off'}
                size={16}
                color="#9ca3af"
              />
            </TouchableOpacity>
          </View>

          {/* Confirm Password */}
          <Text className="text-xs font-bold text-gray-600 mb-1.5">
            Confirm Password
          </Text>
          <View className="flex-row items-center bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-3">
            <Feather name="lock" size={16} color="#9ca3af" />
            <TextInput
              secureTextEntry={!showConfirm}
              placeholder="Confirm new password"
              placeholderTextColor="#9ca3af"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              className="flex-1 text-xs text-[#1e2530] ml-3 font-medium"
            />
            <TouchableOpacity onPress={() => setShowConfirm(!showConfirm)}>
              <Feather
                name={showConfirm ? 'eye' : 'eye-off'}
                size={16}
                color="#9ca3af"
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Password Requirements Section */}
        <View className="mb-6 px-1">
          <Text className="text-xs font-bold text-[#1e2530] mb-2.5">
            Password Requirements
          </Text>
          <RequirementItem
            text="8+ characters"
            checked={newPassword.length >= 8}
          />
          <RequirementItem
            text="Letters, numbers & symbols"
            checked={/[A-Za-z]/.test(newPassword) && /[0-9]/.test(newPassword)}
          />
          <RequirementItem
            text="No spaces"
            checked={newPassword.length > 0 && !/\s/.test(newPassword)}
          />
        </View>

        {/* Update Password Button */}
        <TouchableOpacity
          onPress={handleUpdatePassword}
          disabled={loading}
          className={`bg-orange-500 rounded-2xl py-4 items-center justify-center shadow-sm mb-4 ${loading ? 'opacity-70' : ''}`}
          activeOpacity={0.8}
        >
          <Text className="text-xs font-bold text-white tracking-wide">
            {loading ? 'Updating...' : 'Update Password'}
          </Text>
        </TouchableOpacity>

        {/* <Text className="text-center text-[10px] text-gray-400">
          Last changed: 20/08/2026
        </Text> */}
      </ScrollView>
    </SafeAreaView>
  );
}

const RequirementItem = ({
  text,
  checked,
}: {
  text: string;
  checked: boolean;
}) => (
  <View className="flex-row items-center mb-2">
    <View
      className={`w-3.5 h-3.5 rounded-full items-center justify-center mr-2 border ${checked ? 'bg-orange-500 border-orange-500' : 'border-gray-300 bg-white'}`}
    >
      {checked && <Feather name="check" size={8} color="#ffffff" />}
    </View>
    <Text
      className={`text-xs ${checked ? 'text-[#1e2530] font-semibold' : 'text-gray-400'}`}
    >
      {text}
    </Text>
  </View>
);
