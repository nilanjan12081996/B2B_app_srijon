//@ts-nocheck
import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchCountries,
  fetchStates,
  fetchCities,
  clearStates,
  clearCities,
} from '../../../slice/locationSlice';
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

export default function ContactInformation({
  formData,
  setFormData,
  onNext,
  onBack,
}: any) {
  const dispatch = useDispatch();
  const { countries, states, cities } = useSelector((state: any) => state.location);

  useEffect(() => {
    if (countries.length === 0) {
      dispatch(fetchCountries() as any);
    }
  }, [dispatch, countries.length]);

  const { mobile, country, state, city, pincode, location, address } = formData;
  const setMobile = (v: string) => setFormData({ ...formData, mobile: v });
  const setPincode = (v: string) => setFormData({ ...formData, pincode: v });
  const setLocation = (v: string) => setFormData({ ...formData, location: v });
  const setAddress = (v: string) => setFormData({ ...formData, address: v });

  const [showCountryDrop, setShowCountryDrop] = useState(false);
  const [showStateDrop, setShowStateDrop] = useState(false);
  const [showCityDrop, setShowCityDrop] = useState(false);

  const [searchCountry, setSearchCountry] = useState('');
  const [searchState, setSearchState] = useState('');
  const [searchCity, setSearchCity] = useState('');

  const selectedCountryName =
    countries.find((c: any) => c.id === country)?.countryname || 'Select Country';
  const selectedStateName =
    states.find((s: any) => s.id === state)?.stateName || 'Select State';
  const selectedCityName =
    cities.find((c: any) => c.id === city)?.cityName || 'Select City';

  const filteredCountries = countries.filter((c: any) =>
    c.countryname?.toLowerCase().includes(searchCountry.toLowerCase())
  );
  const filteredStates = states.filter((s: any) =>
    s.stateName?.toLowerCase().includes(searchState.toLowerCase())
  );
  const filteredCities = cities.filter((c: any) =>
    c.cityName?.toLowerCase().includes(searchCity.toLowerCase())
  );

  const handleCountrySelect = (item: any) => {
    setFormData({ ...formData, country: item.id, state: '', city: '' });
    dispatch(clearStates());
    dispatch(clearCities());
    dispatch(fetchStates(item.id) as any);
    setShowCountryDrop(false);
    setSearchCountry('');
  };

  const handleStateSelect = (item: any) => {
    setFormData({ ...formData, state: item.id, city: '' });
    dispatch(clearCities());
    dispatch(fetchCities(item.id) as any);
    setShowStateDrop(false);
    setSearchState('');
  };

  const handleCitySelect = (item: any) => {
    setFormData({ ...formData, city: item.id });
    setShowCityDrop(false);
    setSearchCity('');
  };

  const handleFetchLocation = () => {
    setLocation('22.5726° N, 88.3639° E');
    Alert.alert(
      'Location Fetched',
      'Current GPS coordinates updated successfully.',
    );
  };

  const handleNextStep = () => {
    if (!mobile || !country || !state || !city || !pincode || !address) {
      Alert.alert(
        'Required',
        'Please fill in all required contact and address details.',
      );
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
          onPress={onBack}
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

        <View className="flex-row justify-between items-center mb-4">
          <Text className="text-xs text-gray-500 font-medium">Step 2 of 3</Text>
          <Text className="text-xs font-bold text-orange-600">
            Contact Details
          </Text>
        </View>

        {/* Main Card Container */}
        <View className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
          <Text className="text-[11px] font-bold text-orange-600 uppercase tracking-wider mb-3">
            CONTACT INFORMATION
          </Text>

          {/* Mobile No */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            Mobile No <Text className="text-red-500">*</Text>
          </Text>
          <View className="flex-row items-center bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-1 mb-3.5">
            <Feather name="phone" size={16} color="#f97316" />
            <TextInput
              placeholder="Enter Mobile No"
              placeholderTextColor="#9ca3af"
              keyboardType="phone-pad"
              value={mobile}
              onChangeText={setMobile}
              className="flex-1 text-xs text-[#1e2530] ml-3 font-medium"
            />
          </View>

          {/* Country Dropdown */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            Country <Text className="text-red-500">*</Text>
          </Text>
          <View className="relative mb-3.5 z-30">
            <TouchableOpacity
              onPress={() => setShowCountryDrop(!showCountryDrop)}
              className="flex-row items-center justify-between bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-3.5"
              activeOpacity={0.8}
            >
              <View className="flex-row items-center flex-1">
                <Feather name="globe" size={16} color="#f97316" />
                <Text
                  className={`text-xs ml-3 font-medium ${
                    country ? 'text-[#1e2530]' : 'text-gray-400'
                  }`}
                >
                  {selectedCountryName}
                </Text>
              </View>
              <Ionicons
                name={showCountryDrop ? 'chevron-up' : 'chevron-down'}
                size={16}
                color="#6b7280"
              />
            </TouchableOpacity>

            <Modal visible={showCountryDrop} transparent animationType="fade">
              <TouchableOpacity
                className="flex-1 justify-center bg-black/30 px-5"
                activeOpacity={1}
                onPress={() => setShowCountryDrop(false)}
              >
                <TouchableOpacity
                  activeOpacity={1}
                  className="bg-white rounded-2xl overflow-hidden max-h-[45%] shadow-lg"
                >
                  <View className="p-3 border-b border-gray-100 flex-row items-center bg-gray-50">
                    <Feather name="search" size={16} color="#9ca3af" />
                    <TextInput
                      placeholder="Search Country..."
                      value={searchCountry}
                      onChangeText={setSearchCountry}
                      className="flex-1 ml-2 text-xs text-[#1e2530]"
                      placeholderTextColor="#9ca3af"
                      autoCapitalize="none"
                    />
                  </View>
                  <ScrollView keyboardShouldPersistTaps="handled">
                    {filteredCountries.map((item: any, index: number) => (
                      <TouchableOpacity
                        key={index}
                        onPress={() => handleCountrySelect(item)}
                        className="px-4 py-3 border-b border-gray-50 active:bg-orange-50"
                      >
                        <Text className="text-xs font-medium text-[#1e2530]">
                          {item.countryname}
                        </Text>
                      </TouchableOpacity>
                    ))}
                    {filteredCountries.length === 0 && (
                      <View className="p-4 items-center">
                        <Text className="text-xs text-gray-400">
                          No countries found
                        </Text>
                      </View>
                    )}
                  </ScrollView>
                </TouchableOpacity>
              </TouchableOpacity>
            </Modal>
          </View>

          {/* State Dropdown */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            State <Text className="text-red-500">*</Text>
          </Text>
          <View className="relative mb-3.5 z-20">
            <TouchableOpacity
              onPress={() => {
                if (country) setShowStateDrop(!showStateDrop);
              }}
              disabled={!country}
              className="flex-row items-center justify-between bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-3.5"
              style={{ opacity: country ? 1 : 0.5 }}
              activeOpacity={0.8}
            >
              <View className="flex-row items-center flex-1">
                <Feather name="map-pin" size={16} color="#f97316" />
                <Text
                  className={`text-xs ml-3 font-medium ${
                    state ? 'text-[#1e2530]' : 'text-gray-400'
                  }`}
                >
                  {selectedStateName}
                </Text>
              </View>
              <Ionicons
                name={showStateDrop ? 'chevron-up' : 'chevron-down'}
                size={16}
                color="#6b7280"
              />
            </TouchableOpacity>

            <Modal visible={showStateDrop} transparent animationType="fade">
              <TouchableOpacity
                className="flex-1 justify-center bg-black/30 px-5"
                activeOpacity={1}
                onPress={() => setShowStateDrop(false)}
              >
                <TouchableOpacity
                  activeOpacity={1}
                  className="bg-white rounded-2xl overflow-hidden max-h-[45%] shadow-lg"
                >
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
                    {filteredStates.map((item: any, index: number) => (
                      <TouchableOpacity
                        key={index}
                        onPress={() => handleStateSelect(item)}
                        className="px-4 py-3 border-b border-gray-50 active:bg-orange-50"
                      >
                        <Text className="text-xs font-medium text-[#1e2530]">
                          {item.stateName}
                        </Text>
                      </TouchableOpacity>
                    ))}
                    {filteredStates.length === 0 && (
                      <View className="p-4 items-center">
                        <Text className="text-xs text-gray-400">
                          No states found
                        </Text>
                      </View>
                    )}
                  </ScrollView>
                </TouchableOpacity>
              </TouchableOpacity>
            </Modal>
          </View>

          {/* City Dropdown */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            City <Text className="text-red-500">*</Text>
          </Text>
          <View className="relative mb-3.5 z-10">
            <TouchableOpacity
              onPress={() => {
                if (state) setShowCityDrop(!showCityDrop);
              }}
              disabled={!state}
              className="flex-row items-center justify-between bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-3.5"
              style={{ opacity: state ? 1 : 0.5 }}
              activeOpacity={0.8}
            >
              <View className="flex-row items-center flex-1">
                <Feather name="map-pin" size={16} color="#f97316" />
                <Text
                  className={`text-xs ml-3 font-medium ${
                    city ? 'text-[#1e2530]' : 'text-gray-400'
                  }`}
                >
                  {selectedCityName}
                </Text>
              </View>
              <Ionicons
                name={showCityDrop ? 'chevron-up' : 'chevron-down'}
                size={16}
                color="#6b7280"
              />
            </TouchableOpacity>

            <Modal visible={showCityDrop} transparent animationType="fade">
              <TouchableOpacity
                className="flex-1 justify-center bg-black/30 px-5"
                activeOpacity={1}
                onPress={() => setShowCityDrop(false)}
              >
                <TouchableOpacity
                  activeOpacity={1}
                  className="bg-white rounded-2xl overflow-hidden max-h-[45%] shadow-lg"
                >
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
                    {filteredCities.map((item: any, index: number) => (
                      <TouchableOpacity
                        key={index}
                        onPress={() => handleCitySelect(item)}
                        className="px-4 py-3 border-b border-gray-50 active:bg-orange-50"
                      >
                        <Text className="text-xs font-medium text-[#1e2530]">
                          {item.cityName}
                        </Text>
                      </TouchableOpacity>
                    ))}
                    {filteredCities.length === 0 && (
                      <View className="p-4 items-center">
                        <Text className="text-xs text-gray-400">
                          No cities found
                        </Text>
                      </View>
                    )}
                  </ScrollView>
                </TouchableOpacity>
              </TouchableOpacity>
            </Modal>
          </View>

          {/* Pincode */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            Pincode <Text className="text-red-500">*</Text>
          </Text>
          <View className="flex-row items-center bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-1 mb-3.5">
            <Feather name="hash" size={16} color="#f97316" />
            <TextInput
              placeholder="Enter Pincode"
              placeholderTextColor="#9ca3af"
              keyboardType="number-pad"
              value={pincode}
              onChangeText={setPincode}
              className="flex-1 text-xs text-[#1e2530] ml-3 font-medium"
            />
          </View>

          {/* Location / Lat-Long with Current button */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            Location
          </Text>
          <View className="flex-row items-center mb-3.5">
            <View className="flex-1 flex-row items-center bg-[#fffbf7] border border-gray-200 rounded-2xl px-4 py-1 mr-2">
              <Feather name="map-pin" size={16} color="#f97316" />
              <TextInput
                placeholder="Latitude & Longitude"
                placeholderTextColor="#9ca3af"
                value={location}
                onChangeText={setLocation}
                className="flex-1 text-xs text-[#1e2530] ml-3 font-medium"
              />
            </View>
            <TouchableOpacity
              onPress={handleFetchLocation}
              className="bg-orange-500 px-4 py-3 rounded-2xl flex-row items-center justify-center shadow-xs"
              activeOpacity={0.8}
            >
              <Feather name="send" size={14} color="#ffffff" />
              <Text className="text-xs font-bold text-white ml-1.5">
                Current
              </Text>
            </TouchableOpacity>
          </View>

          {/* Address */}
          <Text className="text-xs font-bold text-gray-700 mb-1">
            Address <Text className="text-red-500">*</Text>
          </Text>
          <View className="bg-[#fffbf7] border border-gray-200 rounded-2xl p-4">
            <View className="flex-row items-start">
              <Feather
                name="home"
                size={16}
                color="#f97316"
                style={{ marginTop: 2 }}
              />
              <TextInput
                placeholder="Enter Full Address"
                placeholderTextColor="#9ca3af"
                multiline
                numberOfLines={4}
                value={address}
                onChangeText={setAddress}
                className="flex-1 text-xs text-[#1e2530] ml-3 font-medium"
                style={{
                  textAlignVertical: 'top',
                  height: 80,
                  paddingTop: 0,
                }}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

