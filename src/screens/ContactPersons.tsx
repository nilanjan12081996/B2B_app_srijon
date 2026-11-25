//@ts-nocheck
import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Alert, Modal, TextInput, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import { useDispatch, useSelector } from 'react-redux';
import { getVendorProfile } from '../slice/authSlice';
import { getVendorContactPerson, updateVendorContactPerson } from '../slice/infoSlice';

interface ContactPersonsProps {
  onNavigate?: (screen: string) => void;
  navigation?: any;
}

export default function ContactPersons({ onNavigate, navigation }: ContactPersonsProps) {
  const dispatch = useDispatch();
  const { user } = useSelector((state: any) => state.auth);
  const { contactPersonData, contactPersonLoading } = useSelector((state: any) => state.info);

  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [contactName, setContactName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    dispatch(getVendorContactPerson() as any);
  }, [dispatch]);

  const displayContactName = user?.contactPerson || 'No Contact Person';
  const initials = displayContactName.charAt(0).toUpperCase();

  const handleEdit = () => {
    setContactName(contactPersonData?.contactPerson || user?.contactPerson || '');
    setIsEditModalVisible(true);
  };

  const handleSubmit = async () => {
    if (!contactName.trim()) {
      Alert.alert('Error', 'Full Name is required');
      return;
    }
    setIsSubmitting(true);
    try {
      await dispatch(updateVendorContactPerson({ contactPerson: contactName }) as any).unwrap();
      await dispatch(getVendorContactPerson() as any).unwrap();
      await dispatch(getVendorProfile() as any).unwrap();
      setIsEditModalVisible(false);
      Alert.alert('Success', 'Contact person updated successfully');
    } catch (err) {
      console.log('Error updating contact person', err);
      Alert.alert('Error', 'Failed to update contact person');
    } finally {
      setIsSubmitting(false);
    }
  };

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
        <Text className="text-lg font-bold text-[#1e2530]">Contact Persons</Text>
        <TouchableOpacity
          onPress={handleEdit}
          className="p-2 bg-orange-50 rounded-full border border-orange-100"
          activeOpacity={0.7}
        >
          <Feather name="edit-2" size={16} color="#f97316" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 35 }} showsVerticalScrollIndicator={false}>
        <Text className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 px-1">Primary Contact</Text>

        <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm mb-3.5 relative">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center flex-1">
              {/* Initials Avatar */}
              <View className="w-11 h-11 rounded-2xl bg-orange-100 items-center justify-center mr-3.5">
                <Text className="text-sm font-bold text-orange-600">{initials}</Text>
              </View>

              <View className="flex-1">
                <Text className="text-sm font-bold text-[#1e2530]">
                  {contactPersonLoading ? 'Loading...' : displayContactName}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={handleEdit} className="p-2 bg-orange-50 rounded-full">
              <Feather name="edit-2" size={14} color="#f97316" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Edit Modal */}
      <Modal visible={isEditModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-5 max-h-[90%] min-h-[40%]">
            <View className="flex-row justify-between items-center mb-5">
              <Text className="text-lg font-bold text-[#1e2530]">Edit Contact Person</Text>
              <TouchableOpacity onPress={() => setIsEditModalVisible(false)} className="p-2 bg-gray-100 rounded-full">
                <Ionicons name="close" size={20} color="#1e2530" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <View className="space-y-4 mb-5">
                <View>
                  <Text className="text-[11px] font-medium text-gray-700 mb-1">
                    Full Name <Text className="text-red-500">*</Text>
                  </Text>
                  <TextInput
                    value={contactName}
                    onChangeText={setContactName}
                    placeholder={contactPersonLoading ? 'Loading...' : 'Full Name'}
                    placeholderTextColor="#9ca3af"
                    editable={!contactPersonLoading}
                    className="w-full rounded-lg border border-orange-100 bg-orange-50/40 px-3 py-2.5 text-[12px] text-gray-800"
                  />
                </View>
              </View>

              <View className="flex-row justify-end mt-2 mb-4">
                <TouchableOpacity
                  onPress={() => setIsEditModalVisible(false)}
                  className="bg-gray-200 py-3 px-6 rounded-xl mr-2"
                >
                  <Text className="text-gray-600 font-bold">Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleSubmit}
                  disabled={isSubmitting || contactPersonLoading}
                  className={`bg-orange-500 py-3 px-6 rounded-xl flex-row items-center ${(isSubmitting || contactPersonLoading) ? 'opacity-70' : ''}`}
                >
                  {isSubmitting && <ActivityIndicator size="small" color="#fff" className="mr-2" />}
                  <Text className="text-white font-bold">{isSubmitting ? 'Saving...' : 'Save Information'}</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
