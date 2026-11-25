//@ts-nocheck
import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useSelector } from 'react-redux';

export default function RecordInfo({ navigation }: any) {
  const { user } = useSelector((state: any) => state.auth);

  const vendorId = user?.vUserName || user?.sUserName || 'SSTC101';
  // Assuming createdAt is returned by API, otherwise fallback to a static date
  const createdOn = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-GB')
    : '04/08/2023';
  const createdBy = user?.createdBy || '22002';

  return (
    <SafeAreaView className="flex-1 bg-[#fffbf7]" edges={['top', 'left', 'right']}>
      {/* Header Section */}
      <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-100 bg-white shadow-sm z-10">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="p-1"
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color="#1e2530" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-[#1e2530]">Record Info</Text>
        <View className="w-6 h-6" /> {/* Placeholder for alignment */}
      </View>

      <ScrollView className="flex-1 p-4" showsVerticalScrollIndicator={false}>
        <View className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-6">
          {/* Card Header */}
          <View className="flex-row items-center mb-6 pb-4 border-b border-gray-50">
            <View className="w-8 h-8 rounded-lg bg-orange-50 items-center justify-center mr-3">
              <MaterialCommunityIcons name="office-building" size={18} color="#f97316" />
            </View>
            <View>
              <Text className="text-sm font-bold text-[#1e2530]">Record Info</Text>
              <Text className="text-xs text-gray-500">Customer details</Text>
            </View>
          </View>

          {/* Data Rows */}
          <View className="flex-row justify-between items-center py-3 border-b border-gray-50">
            <Text className="text-[13px] text-gray-500">Vendor ID</Text>
            <Text className="text-[13px] font-bold text-[#1e2530]">{vendorId}</Text>
          </View>

          <View className="flex-row justify-between items-center py-3 border-b border-gray-50">
            <Text className="text-[13px] text-gray-500">Created On</Text>
            <Text className="text-[13px] font-bold text-[#1e2530]">{createdOn}</Text>
          </View>

          <View className="flex-row justify-between items-center py-3 border-b border-gray-50">
            <Text className="text-[13px] text-gray-500">Created By</Text>
            <Text className="text-[13px] font-bold text-[#1e2530]">{createdBy}</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
