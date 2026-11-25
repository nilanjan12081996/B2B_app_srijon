import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import { performLogout } from '../../../../slice/authSlice';
import {
  fetchAllCities,
  fetchHotelDetailsWithRooms,
} from '../../../../slice/tourSlice';
import { RootState } from '../../../../store';
import { FILE_PATH } from '../../../../utils/axiosConfig';
import {
  InputField,
  PickerField,
  Suggestions,
} from '../../components/FieldComponents';
import { Header } from '../../components/Header';
import { fmtDate, inr, DEFAULT_HOTEL_ROOM } from '../../components/helpers';
import { C, shadow } from '../../components/theme';
import { HotelRoomConfig } from '../../components/types';
import { CalendarSheet } from '../../sheets/CalendarSheet';
import { MenuSheet } from '../../sheets/MenuSheet';
import { PaxSheet } from '../../sheets/PaxSheet';
import { StepperSheet } from '../../sheets/StepperSheet';

type MealPlanKey = 'EP' | 'CP' | 'MAP' | 'AP';

const MEAL_PLANS: Array<{
  key: MealPlanKey;
  label: string;
  badge: string;
  benefit: string;
}> = [
  {
    key: 'EP',
    label: 'Room only',
    badge: 'EP (Room Only)',
    benefit: 'Room Only',
  },
  {
    key: 'CP',
    label: 'With Breakfast',
    badge: 'CP (Breakfast)',
    benefit: 'Breakfast included',
  },
  {
    key: 'MAP',
    label: 'Breakfast & Dinner',
    badge: 'MAP (Bkf + Dinner)',
    benefit: 'Breakfast & Dinner included',
  },
  {
    key: 'AP',
    label: 'All Meals',
    badge: 'AP (All Meals)',
    benefit: 'Breakfast, Lunch & Dinner included',
  },
];

const parseRoomAmenities = (amenitiesString?: any): string[] => {
  if (!amenitiesString || amenitiesString === '[]' || amenitiesString === '')
    return [];
  try {
    let parsedData =
      typeof amenitiesString === 'string'
        ? JSON.parse(amenitiesString)
        : amenitiesString;
    if (typeof parsedData === 'string') {
      parsedData = JSON.parse(parsedData);
    }
    const finalValue: string[] = [];

    // Browser logic: parsedData[0]?.checkedFacilities with dropdown details
    if (
      Array.isArray(parsedData) &&
      parsedData.length > 0 &&
      parsedData[0]?.checkedFacilities
    ) {
      const facilitiesObj = parsedData[0].checkedFacilities;
      const dropdowns = parsedData[0].dropdowns || {};

      for (const category in facilitiesObj) {
        if (Array.isArray(facilitiesObj[category])) {
          facilitiesObj[category].forEach((itemName: string) => {
            const details: string[] = [];
            const lowerItem = String(itemName).toLowerCase();

            // Toiletries check
            if (
              lowerItem.includes('toiletries') &&
              Array.isArray(dropdowns.toiletries) &&
              dropdowns.toiletries.length > 0
            ) {
              details.push(dropdowns.toiletries.join(', '));
            }
            // Heater check
            else if (lowerItem.includes('heater')) {
              if (dropdowns.heater) details.push(dropdowns.heater);
              if (dropdowns.heaterType) details.push(dropdowns.heaterType);
            }
            // Wi-Fi check
            else if (lowerItem.includes('wifi') || lowerItem.includes('wi-fi')) {
              if (dropdowns.wifi) details.push(dropdowns.wifi);
              if (dropdowns.wifiArea) details.push(dropdowns.wifiArea);
            }
            // AC check
            else if (
              lowerItem.includes('air condition') ||
              lowerItem === 'ac'
            ) {
              if (dropdowns.airConditionType)
                details.push(dropdowns.airConditionType);
              if (dropdowns.airConditionControl)
                details.push(dropdowns.airConditionControl);
            }
            // General check
            else {
              const ccKey =
                itemName.charAt(0).toLowerCase() +
                itemName.slice(1).replace(/ ([a-zA-Z])/g, (_, p1) =>
                  p1.toUpperCase()
                );
              if (dropdowns[ccKey]) {
                if (
                  Array.isArray(dropdowns[ccKey]) &&
                  dropdowns[ccKey].length > 0
                ) {
                  details.push(dropdowns[ccKey].join(', '));
                } else if (
                  typeof dropdowns[ccKey] === 'string' &&
                  dropdowns[ccKey].trim() !== ''
                ) {
                  details.push(dropdowns[ccKey]);
                }
              }
            }

            if (details.length > 0) {
              finalValue.push(`${itemName} (${details.join(' | ')})`);
            } else {
              finalValue.push(itemName);
            }
          });
        }
      }
      return finalValue;
    }

    // Direct array fallback
    if (Array.isArray(parsedData)) {
      parsedData.forEach((item: any) => {
        if (typeof item === 'string' && item.trim()) {
          finalValue.push(item.trim());
        } else if (item && typeof item === 'object') {
          const val = item.name || item.title || item.facilityName || '';
          if (val) finalValue.push(String(val).trim());
        }
      });
      return finalValue;
    }

    return finalValue;
  } catch (e) {
    console.error('Error parsing room amenities:', e);
    return [];
  }
};

const resolveImageUrl = (thumb?: string | null, folder?: string) => {
  if (!thumb || typeof thumb !== 'string' || !thumb.trim()) return '';
  const trimmed = thumb.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  let base = FILE_PATH || 'http://10.0.2.2:3001/images/';
  if (!base.endsWith('/')) base += '/';
  if (folder && !trimmed.startsWith(folder + '/')) {
    return `${base}${folder}/${trimmed}`;
  }
  return `${base}${trimmed}`;
};

export default function HotelRoomsScreen({ navigation, route }: any) {
  const dispatch = useDispatch();
  const {
    allCity,
    hotelDetailsData,
    isHotelDetailsLoading,
  } = useSelector((state: RootState) => state.tour);

  const item = route?.params?.item;
  const hotelId = route?.params?.hotelId ?? item?.id;
  const fromTab = route?.params?.fromTab || route?.params?.targetTab || 'hotels';

  const [destination, setDestination] = useState(
    route?.params?.destination || item?.raw?.cityName || ''
  );
  const [focused, setFocused] = useState(false);

  const [checkIn, setCheckIn] = useState<Date>(() =>
    route?.params?.checkIn ? new Date(route.params.checkIn) : new Date()
  );
  const [checkOut, setCheckOut] = useState<Date>(() =>
    route?.params?.checkOut
      ? new Date(route.params.checkOut)
      : new Date(Date.now() + 86400000)
  );
  const [guests, setGuests] = useState<number>(route?.params?.guests ?? 2);
  const [hotelRooms, setHotelRooms] = useState<HotelRoomConfig[]>(() =>
    route?.params?.hotelRooms && Array.isArray(route.params.hotelRooms)
      ? route.params.hotelRooms
      : [{ ...DEFAULT_HOTEL_ROOM }]
  );
  const [selectedMealPlan, setSelectedMealPlan] = useState<MealPlanKey>('EP');
  const mealPlanScrollRef = useRef<any>(null);

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [stepperOpen, setStepperOpen] = useState(false);
  const [paxOpen, setPaxOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Room amenities modal state (matching browser)
  const [roomAmenityModal, setRoomAmenityModal] = useState(false);
  const [activeRoomAmenities, setActiveRoomAmenities] = useState<string[]>([]);
  const [activeRoomTitle, setActiveRoomTitle] = useState<string>('');

  useEffect(() => {
    if (hotelId) {
      dispatch(fetchHotelDetailsWithRooms(hotelId) as any);
    }
    if (!allCity || allCity.length === 0) {
      dispatch(fetchAllCities() as any);
    }
  }, [dispatch, hotelId, allCity]);

  const isCorrectData = useMemo(
    () =>
      !!hotelDetailsData &&
      hotelId != null &&
      Number(hotelDetailsData.id) === Number(hotelId),
    [hotelDetailsData, hotelId]
  );

  const activeHotel = isCorrectData ? hotelDetailsData : null;
  const hotelTitle = activeHotel?.hotelName || item?.title || item?.name || 'Hotel';

  const cityList = useMemo(() => {
    if (allCity && allCity.length > 0) {
      return Array.from(
        new Set(
          allCity
            .map((c: any) => c.cityName)
            .filter((name: any): name is string => typeof name === 'string' && name.trim().length > 0)
        )
      );
    }
    return [];
  }, [allCity]);

  // Tax calculation matching browser logic
  const gstRate = useMemo(() => {
    const isWestBengal =
      String(activeHotel?.stateName || '')
        .trim()
        .toLowerCase() === 'west bengal';
    const selectedTaxRate = isWestBengal
      ? activeHotel?.interStateTaxRate
      : activeHotel?.intraStateTaxRate;
    const hasValidGst =
      selectedTaxRate !== null &&
      selectedTaxRate !== undefined &&
      selectedTaxRate !== '' &&
      !isNaN(Number(selectedTaxRate));
    return hasValidGst ? Number(selectedTaxRate) : 12;
  }, [activeHotel]);

  // Grouped rooms matching browser logic
  const groupedRooms: any[] = useMemo(() => {
    const rawRooms = Array.isArray(activeHotel?.rooms) ? activeHotel.rooms : [];
    if (rawRooms.length === 0) return [];

    const groupMap: Record<string, any> = {};
    rawRooms.forEach((room: any) => {
      const roomName = (room.roomType || '').trim();
      const roomView = (room.hRoomView || '').trim();
      const key = `${roomName}_${roomView}`.toLowerCase();

      if (!groupMap[key]) {
        groupMap[key] = { ...room, COUNT: 1 };
      } else {
        groupMap[key].COUNT += 1;
      }
    });

    return Object.values(groupMap);
  }, [activeHotel?.rooms]);

  // Available meal plan options for this hotel
  const availableMealPlans = useMemo(() => {
    const list: typeof MEAL_PLANS = [MEAL_PLANS[0]]; // EP is always available
    if (activeHotel?.isCP === 'Y') list.push(MEAL_PLANS[1]);
    if (activeHotel?.isMAP === 'Y') list.push(MEAL_PLANS[2]);
    if (activeHotel?.isAP === 'Y') list.push(MEAL_PLANS[3]);
    return list;
  }, [activeHotel]);

  const activePlanMeta = useMemo(() => {
    return (
      MEAL_PLANS.find(p => p.key === selectedMealPlan) || MEAL_PLANS[0]
    );
  }, [selectedMealPlan]);

  // Calculate pricing for a room based on meal plan and total guests matching browser logic
  const calculateRoomPricing = useCallback(
    (room: any) => {
      const acPrice = room.applicableFare?.priceAC
        ? Number(room.applicableFare.priceAC)
        : Number(room.hRoomDefaultPriceAc || 0);
      const nonAcPrice = room.applicableFare?.priceNonAC
        ? Number(room.applicableFare.priceNonAC)
        : Number(room.hRoomDefaultPriceNonAc || 0);
      const singleRoomPrice =
        (acPrice > nonAcPrice ? acPrice : nonAcPrice) ||
        acPrice ||
        nonAcPrice ||
        0;

      const totalRoomsCount = hotelRooms.length > 0 ? hotelRooms.length : 1;
      const totalGuestsForMeals =
        hotelRooms.reduce((total, r) => {
          return total + (Number(r.adults) || 0) + (Number(r.children) || 0);
        }, 0) || Math.max(guests, 1);

      const baseRoomPrice = singleRoomPrice * totalRoomsCount;

      const bkfCharge =
        Number(activeHotel?.minBreakfastCharge || 0) * totalGuestsForMeals;
      const lunchCharge =
        Number(activeHotel?.minLunchCharge || 0) * totalGuestsForMeals;
      const dinCharge =
        Number(activeHotel?.minDinnerCharge || 0) * totalGuestsForMeals;

      let finalPrice = baseRoomPrice;
      if (selectedMealPlan === 'CP') {
        finalPrice += bkfCharge;
      } else if (selectedMealPlan === 'MAP') {
        finalPrice += bkfCharge + dinCharge;
      } else if (selectedMealPlan === 'AP') {
        finalPrice += bkfCharge + dinCharge + lunchCharge;
      }

      const discount = 20; // 20% standard discount from browser code
      const strikePrice =
        finalPrice > 0 ? Math.round(finalPrice + (finalPrice * discount) / 100) : 0;
      const tax = finalPrice > 0 ? Math.round((finalPrice * gstRate) / 100) : 0;

      return {
        price: finalPrice,
        perRoomPrice: singleRoomPrice,
        strikePrice,
        tax,
      };
    },
    [activeHotel, guests, hotelRooms, selectedMealPlan, gstRate]
  );

  // Room Image Resolver
  const getRoomImageUrl = useCallback(
    (room: any) => {
      if (room.roomImage) {
        try {
          const parsed =
            typeof room.roomImage === 'string'
              ? JSON.parse(room.roomImage)
              : room.roomImage;
          if (Array.isArray(parsed)) {
            const approved = parsed.filter(img => img.isApproved === 'Y');
            if (approved.length > 0 && approved[0].imageName) {
              return resolveImageUrl(approved[0].imageName, 'hotelRoom');
            }
          }
        } catch (e) {
          // ignore
        }
      }

      if (activeHotel?.roomImage) {
        try {
          const parsed =
            typeof activeHotel.roomImage === 'string'
              ? JSON.parse(activeHotel.roomImage)
              : activeHotel.roomImage;
          if (Array.isArray(parsed)) {
            const match = parsed.find(
              img =>
                img.isApproved === 'Y' &&
                (img.imageType === room.hRoomName ||
                  img.imageType === room.hRoomDesc ||
                  img.imageType === room.roomType)
            );
            if (match && match.imageName) {
              return resolveImageUrl(match.imageName, 'hotelRoom');
            }
          }
        } catch (e) {
          // ignore
        }
      }

      if (activeHotel?.mainImg) {
        return resolveImageUrl(activeHotel.mainImg, 'hotel');
      }

      if (item?.image) {
        return item.image;
      }

      return '';
    },
    [activeHotel, item?.image]
  );

  const handleSearch = useCallback(() => {
    Keyboard.dismiss();
    const q = destination.trim();
    if (q) {
      navigation.navigate('Home', {
        searchDestination: q,
        targetTab: fromTab,
        tab: fromTab,
        searchTs: Date.now(),
        checkIn: checkIn?.toISOString(),
        checkOut: checkOut?.toISOString(),
        guests: guests,
        hotelRooms: hotelRooms,
      });
    } else {
      Alert.alert(
        'Hotel Search',
        `Checking availability for ${guests} ${
          guests === 1 ? 'Guest' : 'Guests'
        } (${fmtDate(checkIn)} - ${fmtDate(checkOut)}).`
      );
    }
  }, [destination, guests, checkIn, checkOut, fromTab, hotelRooms, navigation]);

  const handleBookRoom = useCallback(
    (room: any, pricing: { price: number; tax: number }) => {
      navigation.navigate('HotelBooking', {
        serviceType: 'Hotel',
        hotelId: hotelId,
        hotelName: hotelTitle,
        address: activeHotel?.address || item?.address || '',
        roomData: room,
        planName: activePlanMeta.benefit || 'Room Only',
        basePrice: pricing.price,
        taxAmount: pricing.tax || 0,
        hotelGstData: {
          intraStateTaxRate: activeHotel?.intraStateTaxRate,
          interStateTaxRate: activeHotel?.interStateTaxRate,
          stateId: activeHotel?.stateId,
        },
        cityId: activeHotel?.cityId || item?.cityId || '',
        hotelData: activeHotel || item || {},
        passedRooms: hotelRooms,
        dateIn: fmtDate(checkIn),
        dateOut: fmtDate(checkOut),
        checkInRaw: checkIn instanceof Date ? checkIn.toISOString() : checkIn,
        checkOutRaw: checkOut instanceof Date ? checkOut.toISOString() : checkOut,
        guests: guests,
      });
    },
    [activePlanMeta, navigation, hotelId, hotelTitle, activeHotel, item, hotelRooms, checkIn, checkOut, guests]
  );

  const handleLogout = useCallback(() => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => dispatch(performLogout() as any),
        },
      ],
      { cancelable: true }
    );
  }, [dispatch]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <Header onMenuPress={() => setMenuOpen(true)} />

      {/* Sub-header Back Bar */}
      <View style={styles.subHeader}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={8}
        >
          <Feather name="arrow-left" size={18} color={C.text} />
          <Text style={styles.subHeaderTitle}>Select Room</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. Top Search Card */}
        <View style={styles.searchCard}>
          <InputField
            icon="search-outline"
            label="Where"
            placeholder="Search destination"
            value={destination}
            onChangeText={setDestination}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 250)}
          />

          {focused && cityList.length > 0 && (
            <Suggestions
              query={destination}
              suggestions={cityList}
              onPick={p => {
                setDestination(p);
                setFocused(false);
                Keyboard.dismiss();
              }}
            />
          )}

          <View style={styles.row}>
            <PickerField
              style={{ flex: 1 }}
              icon="calendar-outline"
              label="Check in"
              value={fmtDate(checkIn)}
              onPress={() => setCalendarOpen(true)}
            />
            <PickerField
              style={{ flex: 1 }}
              icon="calendar-outline"
              label="Check out"
              value={fmtDate(checkOut)}
              onPress={() => setCalendarOpen(true)}
            />
          </View>

          <PickerField
            icon="people-outline"
            label="Travellers"
            value={
              hotelRooms.length > 1
                ? `${guests} Guests · ${hotelRooms.length} Rooms`
                : `${guests} ${guests === 1 ? 'Guest' : 'Guests'}`
            }
            onPress={() => setPaxOpen(true)}
          />

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleSearch}
            style={styles.searchBtn}
          >
            <Feather
              name="search"
              size={16}
              color="#fff"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.searchBtnText}>Search</Text>
          </TouchableOpacity>
        </View>

        {/* 2. Optional Meal Plan Selector Chips (with clear visual swipe indicator) */}
        {availableMealPlans.length > 1 && (
          <View style={styles.mealPlanSection}>
            <View style={styles.mealPlanHeaderRow}>
              <Text style={styles.mealPlanHeading}>SELECT MEAL PLAN:</Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  mealPlanScrollRef.current?.scrollToEnd({ animated: true });
                }}
                style={styles.swipeHintBadge}
              >
                <Text style={styles.swipeHintText}>Slide for more</Text>
                <Feather
                  name="chevron-right"
                  size={13}
                  color="#EA580C"
                  style={{ marginLeft: 2 }}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.mealPlanScrollWrapper}>
              <ScrollView
                ref={mealPlanScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.mealPlanChipsContainer}
              >
                {availableMealPlans.map(plan => {
                  const isSelected = selectedMealPlan === plan.key;
                  return (
                    <TouchableOpacity
                      key={plan.key}
                      activeOpacity={0.8}
                      onPress={() => setSelectedMealPlan(plan.key)}
                      style={[
                        styles.mealPlanChip,
                        isSelected && styles.mealPlanChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.mealPlanChipText,
                          isSelected && styles.mealPlanChipTextActive,
                        ]}
                      >
                        {plan.badge}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  mealPlanScrollRef.current?.scrollToEnd({ animated: true });
                }}
                style={styles.mealPlanScrollArrow}
              >
                <Feather name="arrow-right" size={13} color="#EA580C" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* 3. Rooms List */}
        {isHotelDetailsLoading && groupedRooms.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={C.primary} />
            <Text style={styles.loadingText}>Loading available rooms...</Text>
          </View>
        ) : groupedRooms.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="bed-outline" size={48} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No Rooms Available</Text>
            <Text style={styles.emptySub}>
              There are no rooms listed for this property at the moment.
            </Text>
          </View>
        ) : (
          <View style={styles.roomsList}>
            {groupedRooms.map((room, idx) => {
              const pricing = calculateRoomPricing(room);
              const roomImage = getRoomImageUrl(room);

              const roomTitle = (
                room.hRoomName ||
                room.hRoomDesc ||
                room.roomType ||
                'Room'
              ).trim();

              const roomSize =
                room.hRoomSize &&
                room.hRoomSize !== 'NA' &&
                String(room.hRoomSize).trim()
                  ? `${room.hRoomSize} Sq Ft`
                  : 'Size not provided';

              const roomView =
                room.hRoomView &&
                room.hRoomView !== 'NA' &&
                String(room.hRoomView).trim()
                  ? String(room.hRoomView).trim()
                  : 'No View';

              const bedType =
                room.hRoomBedType &&
                room.hRoomBedType !== 'NA' &&
                String(room.hRoomBedType).trim()
                  ? String(room.hRoomBedType).trim()
                  : 'Bed details pending';

              const maxCap = Number(room.hRoomMaxOccuChildAdult || 0);
              const maxGuestsNum =
                maxCap > 0
                  ? maxCap
                  : Number(room.hRoomMaxOccuAdult || 0) +
                    Number(room.hRoomMaxOccuChild || 0);

              const maxGuestsText =
                maxGuestsNum > 0
                  ? `Max ${maxGuestsNum} Guests`
                  : 'Occupancy pending';

              const occParts: string[] = [];
              if (
                room.hRoomMaxOccuAdult != null &&
                Number(room.hRoomMaxOccuAdult) > 0
              )
                occParts.push(
                  `${room.hRoomMaxOccuAdult} adult${
                    Number(room.hRoomMaxOccuAdult) > 1 ? 's' : ''
                  }`
                );
              if (
                room.hRoomMaxOccuChild != null &&
                Number(room.hRoomMaxOccuChild) > 0
              )
                occParts.push(
                  `${room.hRoomMaxOccuChild} child${
                    Number(room.hRoomMaxOccuChild) > 1 ? 'ren' : ''
                  }`
                );
              if (
                room.hRoomMaxOccuInfant != null &&
                Number(room.hRoomMaxOccuInfant) > 0
              )
                occParts.push(
                  `${room.hRoomMaxOccuInfant} infant${
                    Number(room.hRoomMaxOccuInfant) > 1 ? 's' : ''
                  }`
                );

              const occupancySummary =
                occParts.length > 0
                  ? occParts.join(' · ')
                  : room.hRoomMaxOccuAdult != null
                  ? `Adult: ${room.hRoomMaxOccuAdult || 0} · Child: ${
                      room.hRoomMaxOccuChild || 0
                    } · Infant: ${room.hRoomMaxOccuInfant || 0}`
                  : 'Confirm room specifications before booking';

              const countBadgeText =
                room.COUNT != null && Number(room.COUNT) > 0
                  ? `${room.COUNT} Rooms Available`
                  : 'Check availability';

              const roomAmenities = parseRoomAmenities(room.amnBasic);

              return (
                <View key={room.id || idx} style={styles.roomCard}>
                  {/* Card Image with Badge */}
                  <View style={styles.cardImageContainer}>
                    {roomImage ? (
                      <Image
                        source={{ uri: roomImage }}
                        style={styles.cardImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.cardImagePlaceholder}>
                        <Ionicons
                          name="image-outline"
                          size={38}
                          color="#94A3B8"
                        />
                        <Text style={styles.cardImagePlaceholderText}>
                          Room Image
                        </Text>
                      </View>
                    )}

                    {/* Top-Left Available Count Badge */}
                    <View style={styles.availBadge}>
                      <Text style={styles.availBadgeText}>
                        {countBadgeText}
                      </Text>
                    </View>
                  </View>

                  {/* Card Body */}
                  <View style={styles.cardBody}>
                    {/* Header Row */}
                    <View style={styles.cardHeaderRow}>
                      <Text style={styles.cardRoomTitle}>{roomTitle}</Text>
                      <Text style={styles.cardMealType}>
                        {activePlanMeta.label}
                      </Text>
                    </View>

                    {/* Specs Grid (2 columns) */}
                    <View style={styles.specsRow}>
                      <View style={styles.specCell}>
                        <Feather
                          name="maximize-2"
                          size={13}
                          color="#64748B"
                          style={{ marginRight: 6 }}
                        />
                        <Text style={styles.specCellText}>{roomSize}</Text>
                      </View>
                      <View style={styles.specCell}>
                        <Ionicons
                          name="grid-outline"
                          size={13}
                          color="#64748B"
                          style={{ marginRight: 6 }}
                        />
                        <Text style={styles.specCellText}>{roomView}</Text>
                      </View>
                    </View>

                    <View style={[styles.specsRow, { marginTop: 6 }]}>
                      <View style={styles.specCell}>
                        <Ionicons
                          name="bed-outline"
                          size={14}
                          color="#64748B"
                          style={{ marginRight: 6 }}
                        />
                        <Text style={styles.specCellText}>{bedType}</Text>
                      </View>
                      <View style={styles.specCell}>
                        <Ionicons
                          name="people-outline"
                          size={14}
                          color="#64748B"
                          style={{ marginRight: 6 }}
                        />
                        <Text style={styles.specCellText}>{maxGuestsText}</Text>
                      </View>
                    </View>

                    {/* Occupancy Subtitle */}
                    <Text style={styles.occupancyLine}>
                      {occupancySummary}
                    </Text>

                    {/* Room Amenities (if available, matching browser) */}
                    {roomAmenities.length > 0 && (
                      <View style={styles.roomAmenitiesContainer}>
                        <Text style={styles.roomAmenitiesHeading}>
                          Room Amenities
                        </Text>
                        <View style={styles.roomAmenitiesGrid}>
                          {roomAmenities.slice(0, 4).map((amenity, aIdx) => (
                            <View key={aIdx} style={styles.roomAmenityCell}>
                              <Feather
                                name="check"
                                size={12}
                                color="#16A34A"
                                style={{ marginRight: 4, marginTop: 1 }}
                              />
                              <Text
                                style={styles.roomAmenityText}
                                numberOfLines={1}
                              >
                                {amenity}
                              </Text>
                            </View>
                          ))}
                        </View>

                        {/* Show more amenities button (matching browser) */}
                        {roomAmenities.length > 4 && (
                          <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() => {
                              setActiveRoomAmenities(roomAmenities);
                              setActiveRoomTitle(roomTitle);
                              setRoomAmenityModal(true);
                            }}
                            style={styles.showMoreAmenitiesBtn}
                          >
                            <Text style={styles.showMoreAmenitiesText}>
                              + Show {roomAmenities.length - 4} more
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    )}

                    {/* Booking Plan Inclusions Card (Separated from Room Amenities, matching browser) */}
                    <View style={styles.planCardContainer}>
                      <Text style={styles.planCardTitle}>
                        {roomTitle} - {activePlanMeta.benefit}
                      </Text>
                      <View style={styles.planBenefitsList}>
                        <View style={styles.planBenefitRow}>
                          <Text style={styles.bulletDot}>•</Text>
                          <Text style={styles.planBenefitText}>
                            {activePlanMeta.benefit}
                          </Text>
                        </View>
                        <View style={styles.planBenefitRow}>
                          <Text style={styles.bulletDot}>•</Text>
                          <Text style={styles.planBenefitText}>
                            15% longstay discount included
                          </Text>
                        </View>
                        <View style={styles.planBenefitRow}>
                          <Text style={styles.bulletDot}>•</Text>
                          <Text style={styles.planBenefitText}>
                            Non-Refundable
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Price Divider */}
                    <View style={styles.cardDivider} />

                    {/* Price Section */}
                    {pricing.strikePrice > pricing.price ? (
                      <Text style={styles.cardStrikePrice}>
                        {inr(pricing.strikePrice)}
                      </Text>
                    ) : null}

                    <Text style={styles.cardMainPrice}>
                      {inr(pricing.price)}
                    </Text>

                    <View style={styles.cardPriceMetaRow}>
                      <Text style={styles.cardPriceLabel}>
                        {hotelRooms.length > 1
                          ? `${hotelRooms.length} Rooms rate`
                          : 'Room rate'}
                      </Text>
                      <Text style={styles.cardPriceTax}>
                        +{inr(pricing.tax)} Taxes & Fees
                      </Text>
                    </View>

                    {/* BOOK NOW Button */}
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => handleBookRoom(room, pricing)}
                      style={styles.cardBookBtn}
                    >
                      <Text style={styles.cardBookBtnText}>BOOK NOW</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Calendar Sheet */}
      <CalendarSheet
        visible={calendarOpen}
        mode="range"
        title="Select stay dates"
        start={checkIn}
        end={checkOut}
        onApply={(s, e) => {
          setCheckIn(s);
          if (e) setCheckOut(e);
          setCalendarOpen(false);
        }}
        onClose={() => setCalendarOpen(false)}
      />

      {/* Pax Sheet */}
      <PaxSheet
        visible={paxOpen}
        rooms={hotelRooms}
        onApply={(rooms, totalGuests) => {
          setHotelRooms(rooms);
          setGuests(totalGuests);
        }}
        onClose={() => setPaxOpen(false)}
      />

      {/* Menu Sheet */}
      <MenuSheet
        visible={menuOpen}
        favCount={0}
        onClose={() => setMenuOpen(false)}
        onSaved={() => navigation.goBack()}
        onProfile={() => navigation.navigate('MyProfile')}
        onLogout={handleLogout}
      />

      {/* Room Amenities Modal (matching browser) */}
      <Modal
        visible={roomAmenityModal}
        transparent
        animationType="fade"
        onRequestClose={() => setRoomAmenityModal(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setRoomAmenityModal(false)}
          style={styles.modalOverlay}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={e => e.stopPropagation()}
            style={styles.amenityModalBox}
          >
            <View style={styles.amenityModalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.amenityModalTitle}>Room Amenities</Text>
                {activeRoomTitle ? (
                  <Text style={styles.amenityModalSub}>{activeRoomTitle}</Text>
                ) : null}
              </View>
              <TouchableOpacity
                onPress={() => setRoomAmenityModal(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ maxHeight: 380 }}
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.amenityModalList}>
                {activeRoomAmenities.map((amenity, idx) => (
                  <View key={idx} style={styles.amenityModalItem}>
                    <Feather
                      name="check"
                      size={15}
                      color="#16A34A"
                      style={{ marginRight: 8, marginTop: 2 }}
                    />
                    <Text style={styles.amenityModalText}>{amenity}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  subHeader: {
    backgroundColor: C.header,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.borderSoft,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  subHeaderTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: C.text,
    marginLeft: 12,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 36,
  },

  // 1. Search Card
  searchCard: {
    backgroundColor: '#fff',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 12,
    ...shadow,
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  searchBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: C.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: C.primary,
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  searchBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },

  // 2. Meal Plan Selector
  mealPlanSection: {
    marginBottom: 16,
  },
  mealPlanHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  mealPlanHeading: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  swipeHintBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  swipeHintText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EA580C',
  },
  mealPlanScrollWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mealPlanScrollArrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
    borderWidth: 1,
    borderColor: '#FED7AA',
    elevation: 2,
    shadowColor: '#EA580C',
    shadowOpacity: 0.15,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  mealPlanChipsContainer: {
    gap: 8,
    paddingRight: 4,
  },
  mealPlanChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  mealPlanChipActive: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  mealPlanChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#475569',
  },
  mealPlanChipTextActive: {
    color: '#fff',
  },

  // 3. Loading / Empty States
  loadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  loadingText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: C.primary,
    marginTop: 10,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 32,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },

  // 4. Room Cards matching screenshot
  roomsList: {
    gap: 20,
  },
  roomCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    ...shadow,
  },
  cardImageContainer: {
    position: 'relative',
    width: '100%',
    height: 195,
    backgroundColor: '#F1F5F9',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardImagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  cardImagePlaceholderText: {
    fontSize: 12.5,
    color: '#94A3B8',
    fontWeight: '600',
    marginTop: 6,
  },
  availBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 5,
    ...shadow,
    elevation: 3,
  },
  availBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E293B',
  },

  // Card Body
  cardBody: {
    padding: 16,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  cardRoomTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.5,
    flex: 1,
  },
  cardMealType: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500',
    marginLeft: 8,
  },
  specsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  specCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 6,
  },
  specCellText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
    flexShrink: 1,
  },
  occupancyLine: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 8,
    marginBottom: 8,
  },
  roomAmenitiesContainer: {
    marginTop: 6,
    marginBottom: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  roomAmenitiesHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  roomAmenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  roomAmenityCell: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '50%',
    marginBottom: 4,
    paddingRight: 4,
  },
  roomAmenityText: {
    fontSize: 11.5,
    color: '#475569',
    fontWeight: '500',
    flex: 1,
  },
  showMoreAmenitiesBtn: {
    marginTop: 6,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  showMoreAmenitiesText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#2563EB',
    textDecorationLine: 'underline',
  },

  // Booking Plan Inclusions Card (Separated from Room Amenities)
  planCardContainer: {
    marginTop: 10,
    marginBottom: 6,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  planCardTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  planBenefitsList: {
    gap: 4,
  },
  planBenefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bulletDot: {
    fontSize: 14,
    color: '#64748B',
    marginRight: 6,
    lineHeight: 16,
  },
  planBenefitText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  cardStrikePrice: {
    fontSize: 12.5,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  cardMainPrice: {
    fontSize: 25,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  cardPriceMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  cardPriceLabel: {
    fontSize: 11,
    color: '#64748B',
  },
  cardPriceTax: {
    fontSize: 11,
    color: '#64748B',
  },
  cardBookBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    shadowColor: '#EA580C',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  cardBookBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },

  // Modal styles (matching browser room amenity popup)
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  amenityModalBox: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 20,
    ...shadow,
    elevation: 8,
  },
  amenityModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 12,
    marginBottom: 12,
  },
  amenityModalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  amenityModalSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  amenityModalList: {
    gap: 8,
  },
  amenityModalItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  amenityModalText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
    flex: 1,
    lineHeight: 18,
  },
});

