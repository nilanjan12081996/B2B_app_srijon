//@ts-nocheck
import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
// import { Feather, Ionicons, MaterialCommunityIcons } from "../../../components/common/Icons";
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';

export default function RegistrationSuccess({
  onDashboard,
  onRegisterAnother,
}: {
  onDashboard: () => void;
  onRegisterAnother: () => void;
}) {
  return (
    <SafeAreaView
      className="flex-1 bg-[#fffbf7]"
      edges={['top', 'left', 'right']}
    >
      <ScrollView
        contentContainerStyle={{
          padding: 20,
          alignItems: 'center',
          justifyContent: 'center',
          flexGrow: 1,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Success Checkmark Circle */}
        <View className="w-24 h-24 rounded-full bg-emerald-50 border-2 border-emerald-400 items-center justify-center mb-6 shadow-sm">
          <Feather name="check" size={42} color="#10b981" />
        </View>

        <Text className="text-2xl font-bold text-[#1e2530] text-center mb-2">
          Profile Created Successfully!
        </Text>
        <Text className="text-xs text-gray-500 text-center mb-8 px-4">
          Your partner profile has been successfully registered with Snigdha
          Srijon Tours Private Limited.
        </Text>

        {/* Profile Overview Card (Commented out as requested) */}
        {/* <View className="w-full bg-white rounded-3xl p-5 border border-gray-100 shadow-sm mb-8">
          <Text className="text-[11px] font-bold text-orange-600 uppercase tracking-wider mb-3">
            PROFILE OVERVIEW
          </Text>

          <OverviewRow label="Agent Name" value="shivam" />
          <OverviewRow label="Email" value="shivamkumarwebdevel..." />
          <OverviewRow label="Vendor Type" value="Tour Operator" />
          <OverviewRow label="City" value="New Delhi" isLast={true} />
        </View> */}

        {/* Action Buttons */}
        <TouchableOpacity
          onPress={onDashboard}
          className="w-full bg-orange-500 rounded-2xl py-4 items-center justify-center shadow-sm mb-3.5"
          activeOpacity={0.8}
        >
          <Text className="text-xs font-bold text-white tracking-wide">
            Go to Login
          </Text>
        </TouchableOpacity>

        {/* <TouchableOpacity
          onPress={onRegisterAnother}
          className="w-full bg-white border border-orange-500 rounded-2xl py-4 items-center justify-center shadow-sm"
          activeOpacity={0.8}
        >
          <Text className="text-xs font-bold text-orange-600 tracking-wide">
            Register Another Profile
          </Text>
        </TouchableOpacity> */}
      </ScrollView>
    </SafeAreaView>
  );
}

const OverviewRow = ({
  label,
  value,
  isLast = false,
}: {
  label: string;
  value: string;
  isLast?: boolean;
}) => (
  <View
    className={`flex-row justify-between items-center py-3 ${!isLast ? 'border-b border-gray-100' : ''}`}
  >
    <Text className="text-xs font-medium text-gray-400">{label}</Text>
    <Text className="text-xs font-bold text-[#1e2530] text-right">{value}</Text>
  </View>
);
