//@ts-nocheck
import React, { useState, useEffect } from 'react';
import {
  Alert,
  BackHandler,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Modal,
  TextInput,
  ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
// import { Feather, Ionicons, MaterialCommunityIcons } from "./common/Icons";
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  launchImageLibrary,
  launchCamera,
  ImagePickerResponse,
} from 'react-native-image-picker';
import { useDispatch, useSelector } from 'react-redux';
import { performLogout, getVendorProfile, getVendorDocuments, uploadProfilePicture } from '../slice/authSlice';
import { getCustomerContact, updateCustomerContact } from '../slice/infoSlice';
import { getProfilePicUrl } from '../utils/axiosConfig';
import { BottomNavBar } from '../screens/tour/components/BottomNavBar';

interface MyProfileProps {
  onNavigate?: (screen: string) => void;
}

export default function MyProfile({ navigation, onNavigate }: any) {

  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [contactInfo, setContactInfo] = useState({
    vEmail: '',
    vAlternateEmail: '',
    vMobile: '',
    vAlternateNo: '',
    vWhatsapp: '',
  });
  const [isLoadingContact, setIsLoadingContact] = useState(false);
  const [isSavingContact, setIsSavingContact] = useState(false);

  const dispatch = useDispatch();
  const { user, profilePicture, uploadingProfilePic } = useSelector((state: any) => state.auth);
  const [imgLoadFailed, setImgLoadFailed] = useState(false);

  useEffect(() => {
    setImgLoadFailed(false);
  }, [profilePicture]);

  useEffect(() => {
    dispatch(getVendorProfile() as any);
    dispatch(getVendorDocuments() as any);
  }, [dispatch]);

  const handleBackPress = () => {
    const navState = navigation?.getState ? navigation.getState() : null;
    if (navState && navState.index > 0) {
      navigation.goBack();
      return;
    }

    Alert.alert(
      'Log Out',
      'Do you want to log out and return to the Login screen?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => dispatch(performLogout()),
        },
      ]
    );
  };

  useEffect(() => {
    const onHardwareBackPress = () => {
      handleBackPress();
      return true;
    };

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      onHardwareBackPress
    );

    return () => subscription.remove();
  }, [navigation, dispatch]);

  const handleEditPress = async () => {
    setIsEditModalVisible(true);
    setIsLoadingContact(true);
    try {
      const result = await dispatch(getCustomerContact() as any);
      if (result.payload && result.payload.data) {
        const data = result.payload.data;
        setContactInfo({
          vEmail: data.vEmail || '',
          vAlternateEmail: data.vAlternateEmail || '',
          vMobile: data.vMobile || '',
          vAlternateNo: data.vAlternateNo || '',
          vWhatsapp: data.vWhatsapp || '',
        });
      }
    } catch (error) {
      console.log('Error fetching contact info:', error);
      Alert.alert('Error', 'Failed to fetch contact info');
      setIsEditModalVisible(false);
    } finally {
      setIsLoadingContact(false);
    }
  };

  const handleSaveContactInfo = async () => {
    setIsSavingContact(true);
    try {
      const result = await dispatch(updateCustomerContact(contactInfo) as any);
      if (result.payload) {
        Alert.alert('Success', 'Contact info updated successfully');
        setIsEditModalVisible(false);
        dispatch(getVendorProfile() as any);
      }
    } catch (error) {
      console.log('Error updating contact info:', error);
      Alert.alert('Error', 'Failed to update contact info');
    } finally {
      setIsSavingContact(false);
    }
  };

  const calculateAge = (dob: string) => {
    if (!dob) return 'N/A';
    const birthDate = new Date(dob);
    if (isNaN(birthDate.getTime())) return 'N/A';
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age.toString();
  };

  const userInfo = {
    fullName: user?.vName || user?.sName || 'Partner User',
    email: user?.vEmail || user?.sEmail || 'partner@example.com',
    age: calculateAge(user?.vDob),
    nationality: 'Indian',
    phone: user?.vMobile || 'N/A',
    alternativeNumber: user?.vAlternateNo || 'N/A',
    clientId: user?.vUserName || user?.sUserName || 'SSTC101',
  };

  const handleLogout = () => {
    dispatch(performLogout());
  };

  const handleProcessImageResponse = async (response: ImagePickerResponse) => {
    if (response.didCancel) {
      console.log('User cancelled image picker');
    } else if (response.errorCode) {
      Alert.alert(
        'Error',
        'Image error: ' + (response.errorMessage || 'Failed to select image'),
      );
    } else if (
      response.assets &&
      response.assets.length > 0 &&
      response.assets[0].uri
    ) {
      const asset = response.assets[0];
      try {
        const resultAction = await dispatch(uploadProfilePicture(asset) as any);
        if (uploadProfilePicture.fulfilled.match(resultAction)) {
          Alert.alert('Success', 'Profile picture updated successfully!');
        } else {
          Alert.alert('Error', (resultAction.payload as string) || 'Failed to upload profile picture');
        }
      } catch (err: any) {
        Alert.alert('Error', err?.message || 'Failed to upload image');
      }
    }
  };

  // Function to handle image upload/selection with Camera or Gallery option
  const handleImagePick = () => {
    Alert.alert(
      'Profile Picture',
      'Choose an option to update your profile photo:',
      [
        {
          text: 'Take Photo',
          onPress: () => {
            try {
              launchCamera({ mediaType: 'photo', quality: 0.8 }, handleProcessImageResponse);
            } catch {
              Alert.alert('Notice', 'Camera is unavailable in this environment.');
            }
          },
        },
        {
          text: 'Choose from Gallery',
          onPress: () => {
            try {
              launchImageLibrary({ mediaType: 'photo', quality: 0.8 }, handleProcessImageResponse);
            } catch {
              Alert.alert('Notice', 'Gallery is unavailable in this environment.');
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  // Smooth horizontal gradient background matching exact reference design
  const renderGradientBg = () => {
    const steps = 60;
    // Exact gradient stops: Vibrant Deep Orange (#F9541B) -> Soft Golden Peach (#FDE3BE)
    const startR = 243,
      startG = 102,
      startB = 33;
    const endR = 254,
      endG = 215,
      endB = 170;

    return (
      <View style={StyleSheet.absoluteFill} className="flex-row">
        {Array.from({ length: steps }).map((_, i) => {
          const factor = i / (steps - 1);
          const r = Math.round(startR + (endR - startR) * factor);
          const g = Math.round(startG + (endG - startG) * factor);
          const b = Math.round(startB + (endB - startB) * factor);
          return (
            <View
              key={i}
              style={[
                styles.flex1,
                { backgroundColor: `rgb(${r}, ${g}, ${b})` },
              ]}
            />
          );
        })}
      </View>
    );
  };

  return (
    <SafeAreaView
      className="flex-1 bg-[#fffbf7]"
      edges={['top', 'left', 'right']}
    >
      {/* Header Section */}
      <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-100/60 bg-white">
        <TouchableOpacity
          onPress={handleBackPress}
          className="w-10 h-10 rounded-full border border-gray-100 bg-white items-center justify-center shadow-xs"
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={20} color="#1e2530" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-[#1e2530]">My Profile</Text>
        <TouchableOpacity
          onPress={handleEditPress}
          className="w-10 h-10 rounded-full border border-orange-100 bg-orange-50 items-center justify-center shadow-xs"
          activeOpacity={0.7}
        >
          <Feather name="edit-2" size={16} color="#f97316" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Profile Card with Premium Orange Gradient Effect */}
        <View className="rounded-3xl p-6 items-center shadow-md mb-6 relative overflow-hidden">
          {/* Render Gradient Layer */}
          {renderGradientBg()}

          {/* Avatar with Camera Badge */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleImagePick}
            disabled={uploadingProfilePic}
            className="relative mb-3"
          >
            <Image
              source={
                profilePicture && !imgLoadFailed
                  ? { uri: getProfilePicUrl(profilePicture) }
                  : require('../assets/images/myprofile.jpg')
              }
              onError={() => setImgLoadFailed(true)}
              className="w-24 h-24 rounded-full border-4 border-white/50"
              resizeMode="cover"
            />
            {uploadingProfilePic && (
              <View className="absolute inset-0 rounded-full bg-black/40 items-center justify-center">
                <ActivityIndicator size="small" color="#ffffff" />
              </View>
            )}
            <View
              className="absolute bottom-0 right-0 bg-white p-2 rounded-full shadow-md border border-orange-100 items-center justify-center"
            >
              <CameraIcon />
            </View>
          </TouchableOpacity>

          {/* User Name & Email */}
          <Text className="text-white text-xl font-bold tracking-wide text-center">
            {userInfo.fullName}
          </Text>
          <Text className="text-white/90 text-xs mt-0.5 mb-3.5 font-medium text-center">
            {userInfo.email}
          </Text>

          {/* Client ID Pill - White pill with emerald text and check icon */}
          <View className="bg-white px-4 py-1.5 rounded-full flex-row items-center shadow-sm">
            <MaterialCommunityIcons
              name="shield-check"
              size={16}
              color="#10b981"
            />
            <Text className="text-[#10b981] text-xs font-semibold ml-1.5">
              Client Id: <Text className="font-bold">{userInfo.clientId}</Text>
            </Text>
          </View>
        </View>

        {/* Personal Information Section */}
        <View className="mb-6">
          <View className="flex-row items-center mb-3">
            <View className="w-8 h-8 rounded-full bg-orange-50 items-center justify-center mr-2">
              <Feather name="user" size={16} color="#f97316" />
            </View>
            <Text className="text-base font-bold text-[#1e2530]">
              Personal Information
            </Text>
          </View>

          <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
            <ProfileRow label="Full Name" value={userInfo.fullName} />
            <ProfileRow label="Age" value={userInfo.age} />
            <ProfileRow label="Nationality" value={userInfo.nationality} isLast={true} />
          </View>
        </View>

        {/* Contact Details Section */}
        <View className="mb-6">
          <View className="flex-row items-center mb-3">
            <View className="w-8 h-8 rounded-full bg-orange-50 items-center justify-center mr-2">
              <Feather name="phone-call" size={16} color="#f97316" />
            </View>
            <Text className="text-base font-bold text-[#1e2530]">
              Contact Details
            </Text>
          </View>

          <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
            <ProfileRow label="Email" value={userInfo.email} />
            <ProfileRow label="Phone" value={userInfo.phone} />
            <ProfileRow
              label="Alternative Number"
              value={userInfo.alternativeNumber}
              isLast={true}
            />
          </View>
        </View>

        {/* Profile Settings & Details Section */}
        <View className="mb-6">
          <View className="flex-row items-center mb-3">
            <View className="w-8 h-8 rounded-full bg-orange-50 items-center justify-center mr-2">
              <Feather name="settings" size={16} color="#f97316" />
            </View>
            <Text className="text-base font-bold text-[#1e2530]">
              Profile & Account Details
            </Text>
          </View>

          <View className="bg-white rounded-3xl p-3 border border-gray-100 shadow-sm">
            <TouchableOpacity
              onPress={() => navigation?.navigate('AddressDetails')}
              className="flex-row items-center justify-between py-3.5 px-3 border-b border-gray-100"
              activeOpacity={0.7}
            >
              <View className="flex-row items-center">
                <View className="w-8 h-8 rounded-full bg-orange-50 items-center justify-center mr-3">
                  <Feather name="map-pin" size={16} color="#f97316" />
                </View>
                <View>
                  <Text className="text-sm font-bold text-[#1e2530]">Address Details</Text>
                  <Text className="text-xs text-gray-400">Billing & shipping address</Text>
                </View>
              </View>
              <Feather name="chevron-right" size={18} color="#9ca3af" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation?.navigate('OtherDetails')}
              className="flex-row items-center justify-between py-3.5 px-3 border-b border-gray-100"
              activeOpacity={0.7}
            >
              <View className="flex-row items-center">
                <View className="w-8 h-8 rounded-full bg-orange-50 items-center justify-center mr-3">
                  <Feather name="file-text" size={16} color="#f97316" />
                </View>
                <View>
                  <Text className="text-sm font-bold text-[#1e2530]">Other Details</Text>
                  <Text className="text-xs text-gray-400">GST, PAN & business info</Text>
                </View>
              </View>
              <Feather name="chevron-right" size={18} color="#9ca3af" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation?.navigate('ContactPersons')}
              className="flex-row items-center justify-between py-3.5 px-3 border-b border-gray-100"
              activeOpacity={0.7}
            >
              <View className="flex-row items-center">
                <View className="w-8 h-8 rounded-full bg-orange-50 items-center justify-center mr-3">
                  <Feather name="users" size={16} color="#f97316" />
                </View>
                <View>
                  <Text className="text-sm font-bold text-[#1e2530]">Contact Persons</Text>
                  <Text className="text-xs text-gray-400">Manage contact persons</Text>
                </View>
              </View>
              <Feather name="chevron-right" size={18} color="#9ca3af" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation?.navigate('RecordInfo')}
              className="flex-row items-center justify-between py-3.5 px-3 border-b border-gray-100"
              activeOpacity={0.7}
            >
              <View className="flex-row items-center">
                <View className="w-8 h-8 rounded-full bg-orange-50 items-center justify-center mr-3">
                  <Feather name="info" size={16} color="#f97316" />
                </View>
                <View>
                  <Text className="text-sm font-bold text-[#1e2530]">Record Info</Text>
                  <Text className="text-xs text-gray-400">Customer & vendor record info</Text>
                </View>
              </View>
              <Feather name="chevron-right" size={18} color="#9ca3af" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => navigation?.navigate('ChangePassword')}
              className="flex-row items-center justify-between py-3.5 px-3"
              activeOpacity={0.7}
            >
              <View className="flex-row items-center">
                <View className="w-8 h-8 rounded-full bg-orange-50 items-center justify-center mr-3">
                  <Feather name="lock" size={16} color="#f97316" />
                </View>
                <View>
                  <Text className="text-sm font-bold text-[#1e2530]">Change Password</Text>
                  <Text className="text-xs text-gray-400">Security settings</Text>
                </View>
              </View>
              <Feather name="chevron-right" size={18} color="#9ca3af" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.8}
          className="bg-red-50 py-4 rounded-2xl flex-row items-center justify-center border border-red-100 shadow-sm"
        >
          <Feather name="log-out" size={18} color="#ef4444" />
          <Text className="text-red-500 font-bold text-base ml-2">Log Out Securely</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Edit Contact Info Modal */}
      <Modal
        visible={isEditModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsEditModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/50">
          <View className="bg-white rounded-t-3xl p-6 h-[80%]">
            <View className="flex-row justify-between items-center mb-6">
              <Text className="text-lg font-bold text-[#1e2530]">Edit Contact Info</Text>
              <TouchableOpacity onPress={() => setIsEditModalVisible(false)} className="p-2">
                <Feather name="x" size={24} color="#1e2530" />
              </TouchableOpacity>
            </View>

            {isLoadingContact ? (
              <View className="flex-1 justify-center items-center">
                <ActivityIndicator size="large" color="#f97316" />
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 20 }}>
                {/* Email - ReadOnly */}
                <View className="mb-4">
                  <Text className="mb-1 font-medium text-gray-700 text-sm">Email</Text>
                  <TextInput
                    value={contactInfo.vEmail}
                    editable={false}
                    className="bg-gray-100 py-3 px-4 rounded-xl text-gray-500 text-sm"
                  />
                </View>

                {/* Alternate Email - ReadOnly */}
                <View className="mb-4">
                  <Text className="mb-1 font-medium text-gray-700 text-sm">Alternate Email</Text>
                  <TextInput
                    value={contactInfo.vAlternateEmail}
                    editable={false}
                    className="bg-gray-100 py-3 px-4 rounded-xl text-gray-500 text-sm"
                  />
                </View>

                <View className="h-px bg-gray-100 my-2" />

                {/* Mobile Number - ReadOnly */}
                <View className="mb-4">
                  <Text className="mb-1 font-medium text-gray-700 text-sm">Mobile Number</Text>
                  <TextInput
                    value={contactInfo.vMobile}
                    editable={false}
                    className="bg-gray-100 py-3 px-4 rounded-xl text-gray-500 text-sm"
                  />
                </View>

                {/* Alternate Number - Editable */}
                <View className="mb-4">
                  <Text className="mb-1 font-medium text-gray-700 text-sm">Alternate Number</Text>
                  <TextInput
                    value={contactInfo.vAlternateNo}
                    onChangeText={(text) => setContactInfo({ ...contactInfo, vAlternateNo: text })}
                    placeholder="Enter Alternate Number"
                    placeholderTextColor="#9ca3af"
                    keyboardType="phone-pad"
                    className="bg-white border border-gray-200 py-3 px-4 rounded-xl text-[#1e2530] text-sm focus:border-orange-500"
                  />
                </View>

                {/* WhatsApp Number - Editable */}
                <View className="mb-6">
                  <Text className="mb-1 font-medium text-gray-700 text-sm">WhatsApp Number</Text>
                  <TextInput
                    value={contactInfo.vWhatsapp}
                    onChangeText={(text) => setContactInfo({ ...contactInfo, vWhatsapp: text })}
                    placeholder="Enter WhatsApp Number"
                    placeholderTextColor="#9ca3af"
                    keyboardType="phone-pad"
                    className="bg-white border border-gray-200 py-3 px-4 rounded-xl text-[#1e2530] text-sm focus:border-orange-500"
                  />
                </View>

                <TouchableOpacity
                  onPress={handleSaveContactInfo}
                  disabled={isSavingContact}
                  className="bg-[#f97316] py-4 rounded-xl items-center shadow-md flex-row justify-center"
                >
                  {isSavingContact ? (
                    <ActivityIndicator size="small" color="#ffffff" className="mr-2" />
                  ) : null}
                  <Text className="text-white font-bold text-base">Save Changes</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Fixed Bottom Navigation Bar */}
      <BottomNavBar activeTab="profile" navigation={navigation} />
    </SafeAreaView>
  );
}

// Reusable Row Component for Clean Code Structure
const ProfileRow = ({
  label,
  value,
  isLast = false,
}: {
  label: string;
  value: string;
  isLast?: boolean;
}) => (
  <View
    className={`flex-row justify-between items-center py-3.5 ${!isLast ? 'border-b border-gray-100' : ''
      }`}
  >
    <Text className="text-xs font-medium text-gray-400">{label}</Text>
    <Text className="text-xs font-bold text-[#1e2530]">{value}</Text>
  </View>
);

// Small Camera Icon Helper
const CameraIcon = () => <Feather name="camera" size={12} color="#F36621" />;

const styles = StyleSheet.create({
  flex1: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 35,
  },
});
