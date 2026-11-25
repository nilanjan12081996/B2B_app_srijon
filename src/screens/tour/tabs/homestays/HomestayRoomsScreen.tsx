import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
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

type MealPlanKey = 'EP' | 'CP' | 'MAP' | 'AP';

const MEAL_PLANS: Array<{
  key: MealPlanKey;
  label: string;
  badge: string;
  benefit: string;
}> = [
  {
    key: 'EP',
    label: 'Room Only',
    badge: 'Room only',
    benefit: 'Room Only',
  },
  {
    key: 'CP',
    label: 'CP (Breakfast)',
    badge: 'With Breakfast',
    benefit: 'Room with Breakfast',
  },
  {
    key: 'MAP',
    label: 'MAP (Bkf + Dinner)',
    badge: 'Bkf + Dinner',
    benefit: 'Room with Breakfast & Dinner',
  },
  {
    key: 'AP',
    label: 'AP (All Meals)',
    badge: 'All Meals',
    benefit: 'Room with Breakfast, Lunch & Dinner',
  },
];

const resolveImageUrl = (path?: string, folder?: string): string => {
  if (!path) return '';
  const trimmed = String(path).trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }
  let base = FILE_PATH || 'http://10.0.2.2:3001/images/';
  if (!base.endsWith('/')) base += '/';
  if (folder && !trimmed.startsWith(folder + '/')) {
    return `${base}${folder}/${trimmed}`;
  }
  return `${base}${trimmed}`;
};

const extractAmenitiesWithDetails = (jsonString: any): string[] => {
  if (!jsonString || jsonString === '[]' || jsonString === '') return [];
  try {
    const parsedData =
      typeof jsonString === 'string' ? JSON.parse(jsonString) : jsonString;
    const finalValue: string[] = [];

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
            const lowerItem = itemName.toLowerCase();

            if (
              lowerItem.includes('toiletries') &&
              dropdowns.toiletries?.length > 0
            ) {
              details.push(dropdowns.toiletries.join(', '));
            } else if (lowerItem.includes('heater')) {
              if (dropdowns.heater) details.push(dropdowns.heater);
              if (dropdowns.heaterType) details.push(dropdowns.heaterType);
            } else if (
              lowerItem.includes('wifi') ||
              lowerItem.includes('wi-fi')
            ) {
              if (dropdowns.wifi) details.push(dropdowns.wifi);
              if (dropdowns.wifiArea) details.push(dropdowns.wifiArea);
            } else if (
              lowerItem.includes('air condition') ||
              lowerItem === 'ac'
            ) {
              if (dropdowns.airConditionType)
                details.push(dropdowns.airConditionType);
              if (dropdowns.airConditionControl)
                details.push(dropdowns.airConditionControl);
            } else if (lowerItem.includes('mineral water')) {
              if (dropdowns.mineralWater) details.push(dropdowns.mineralWater);
            } else if (
              lowerItem.includes('tv') ||
              lowerItem.includes('television')
            ) {
              if (dropdowns.tv) details.push(dropdowns.tv);
              if (dropdowns.tvType) details.push(dropdowns.tvType);
            }

            if (details.length > 0) {
              finalValue.push(`${itemName} (${details.join(', ')})`);
            } else {
              finalValue.push(itemName);
            }
          });
        }
      }
    } else if (Array.isArray(parsedData)) {
      parsedData.forEach(item => {
        if (typeof item === 'string' && item.trim()) {
          finalValue.push(item.trim());
        } else if (item && typeof item === 'object') {
          Object.values(item).forEach(v => {
            if (Array.isArray(v)) {
              v.forEach(sub => {
                if (typeof sub === 'string' && sub.trim())
                  finalValue.push(sub.trim());
              });
            } else if (typeof v === 'string' && v.trim()) {
              finalValue.push(v.trim());
            }
          });
        }
      });
    }

    return finalValue;
  } catch (e) {
    return [];
  }
};

export default function HomestayRoomsScreen({ navigation, route }: any) {
  const dispatch = useDispatch();
  const {
    allCity,
    hotelDetailsData,
    isHotelDetailsLoading,
  } = useSelector((state: RootState) => state.tour);

  const item = route?.params?.item;
  const homestayId = route?.params?.homestayId ?? route?.params?.hotelId ?? item?.id;
  const fromTab = 'homestays';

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
  const [paxOpen, setPaxOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Room amenities modal state
  const [roomAmenityModal, setRoomAmenityModal] = useState(false);
  const [activeRoomAmenities, setActiveRoomAmenities] = useState<string[]>([]);
  const [activeRoomTitle, setActiveRoomTitle] = useState<string>('');

  useEffect(() => {
    if (homestayId) {
      dispatch(fetchHotelDetailsWithRooms(homestayId) as any);
    }
    if (!allCity || allCity.length === 0) {
      dispatch(fetchAllCities() as any);
    }
  }, [dispatch, homestayId, allCity]);

  const isCorrectData = useMemo(
    () =>
      !!hotelDetailsData &&
      homestayId != null &&
      Number(hotelDetailsData.id) === Number(homestayId),
    [hotelDetailsData, homestayId]
  );

  const activeHomestay = isCorrectData ? hotelDetailsData : null;
  const homestayTitle = activeHomestay?.hotelName || item?.title || item?.name || 'Homestay';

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
    return [
      'Jayanti',
      'Darjeeling',
      'Yuksom',
      'Kalimpong',
      'Mirik',
      'Kurseong',
      'Gangtok',
      'Pelling',
      'Siliguri',
      'Lachen',
      'Lachung',
    ];
  }, [allCity]);

  const gstRate = useMemo(() => {
    const rate =
      Number(activeHomestay?.interStateTaxRate) ||
      Number(activeHomestay?.intraStateTaxRate) ||
      12;
    return rate > 0 ? rate : 12;
  }, [activeHomestay]);

  // Group rooms matching browser logic (room.roomType + room.hRoomView)
  const groupedRooms = useMemo(() => {
    const rawRooms: any[] = activeHomestay?.rooms || [];
    if (!Array.isArray(rawRooms) || rawRooms.length === 0) return [];

    const map = new Map<string, any[]>();
    rawRooms.forEach(room => {
      const roomKey = `${(room.roomType || room.hRoomName || 'Standard').trim()}__${(
        room.hRoomView || 'No View'
      ).trim()}`.toLowerCase();

      if (!map.has(roomKey)) {
        map.set(roomKey, []);
      }
      map.get(roomKey)!.push(room);
    });

    const groups: any[] = [];
    map.forEach((roomsArray, key) => {
      const primaryRoom = roomsArray[0];
      const count = roomsArray.length;
      groups.push({
        key,
        primaryRoom,
        roomsCount: count,
        allRoomsInGroup: roomsArray,
      });
    });

    return groups;
  }, [activeHomestay?.rooms]);

  // Available meal plan options
  const availableMealPlans = useMemo(() => {
    const list: typeof MEAL_PLANS = [MEAL_PLANS[0]];
    if (activeHomestay?.isCP === 'Y') list.push(MEAL_PLANS[1]);
    if (activeHomestay?.isMAP === 'Y') list.push(MEAL_PLANS[2]);
    if (activeHomestay?.isAP === 'Y') list.push(MEAL_PLANS[3]);
    return list;
  }, [activeHomestay]);

  const activePlanMeta = useMemo(() => {
    return (
      MEAL_PLANS.find(p => p.key === selectedMealPlan) || MEAL_PLANS[0]
    );
  }, [selectedMealPlan]);

  // Calculate pricing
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
        Number(activeHomestay?.minBreakfastCharge || 0) * totalGuestsForMeals;
      const lunchCharge =
        Number(activeHomestay?.minLunchCharge || 0) * totalGuestsForMeals;
      const dinCharge =
        Number(activeHomestay?.minDinnerCharge || 0) * totalGuestsForMeals;

      let finalPrice = baseRoomPrice;
      if (selectedMealPlan === 'CP') {
        finalPrice += bkfCharge;
      } else if (selectedMealPlan === 'MAP') {
        finalPrice += bkfCharge + dinCharge;
      } else if (selectedMealPlan === 'AP') {
        finalPrice += bkfCharge + dinCharge + lunchCharge;
      }

      const discount = 20;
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
    [activeHomestay, guests, hotelRooms, selectedMealPlan, gstRate]
  );

  const getRoomOccupancyText = useCallback((room: any) => {
    const adult =
      room.hRoomMaxOccuAdult != null && room.hRoomMaxOccuAdult !== ''
        ? Number(room.hRoomMaxOccuAdult)
        : 2;
    const child =
      room.hRoomMaxOccuChild != null && room.hRoomMaxOccuChild !== ''
        ? Number(room.hRoomMaxOccuChild)
        : 0;
    const infant =
      room.hRoomMaxOccuInfant != null && room.hRoomMaxOccuInfant !== ''
        ? Number(room.hRoomMaxOccuInfant)
        : 0;

    const parts: string[] = [];
    if (adult > 0) parts.push(`${adult} adult${adult > 1 ? 's' : ''}`);
    if (child > 0) parts.push(`${child} child${child > 1 ? 'ren' : ''}`);
    if (infant > 0) parts.push(`${infant} infant${infant > 1 ? 's' : ''}`);

    return parts.length > 0 ? parts.join(' · ') : '2 adults';
  }, []);

  const getRoomImage = useCallback(
    (room: any) => {
      if (room.roomImg) {
        return resolveImageUrl(room.roomImg, 'hotelRoom');
      }

      if (room.photos) {
        try {
          const parsed =
            typeof room.photos === 'string'
              ? JSON.parse(room.photos)
              : room.photos;
          if (Array.isArray(parsed) && parsed.length > 0) {
            const first = parsed[0];
            const imgPath = typeof first === 'string' ? first : first?.image;
            if (imgPath) return resolveImageUrl(imgPath, 'hotelRoom');
          }
        } catch (e) {
          // ignore
        }
      }

      if (activeHomestay?.mainImg) {
        return resolveImageUrl(activeHomestay.mainImg, 'hotel');
      }

      if (item?.image) {
        return item.image;
      }

      return '';
    },
    [activeHomestay, item?.image]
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
        'Homestay Search',
        `Checking availability for ${guests} ${
          guests === 1 ? 'Guest' : 'Guests'
        } (${fmtDate(checkIn)} - ${fmtDate(checkOut)}).`
      );
    }
  }, [destination, guests, checkIn, checkOut, fromTab, hotelRooms, navigation]);

  const handleBookRoom = useCallback(
    (room: any, pricing: { price: number; tax: number }) => {
      navigation.navigate('HotelBooking', {
        serviceType: 'Homestay',
        hotelId: homestayId,
        hotelName: homestayTitle,
        address: activeHomestay?.address || item?.address || '',
        roomData: room,
        planName: activePlanMeta.benefit || 'Room Only',
        basePrice: pricing.price,
        taxAmount: pricing.tax || 0,
        hotelGstData: {
          intraStateTaxRate: activeHomestay?.intraStateTaxRate,
          interStateTaxRate: activeHomestay?.interStateTaxRate,
          stateId: activeHomestay?.stateId,
        },
        cityId: activeHomestay?.cityId || item?.cityId || '',
        hotelData: activeHomestay || item || {},
        passedRooms: hotelRooms,
        dateIn: fmtDate(checkIn),
        dateOut: fmtDate(checkOut),
        checkInRaw: checkIn instanceof Date ? checkIn.toISOString() : checkIn,
        checkOutRaw: checkOut instanceof Date ? checkOut.toISOString() : checkOut,
        guests: guests,
      });
    },
    [activePlanMeta, navigation, homestayId, homestayTitle, activeHomestay, item, hotelRooms, checkIn, checkOut, guests]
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

        {/* 2. Meal Plan Selector Chips (with clear visual swipe indicator) */}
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
                contentContainerStyle={styles.mealPlanScrollContent}
              >
                {availableMealPlans.map(plan => {
                  const isSelected = selectedMealPlan === plan.key;
                  return (
                    <TouchableOpacity
                      key={plan.key}
                      activeOpacity={0.8}
                      onPress={() => setSelectedMealPlan(plan.key)}
                      style={[
                        styles.mealChip,
                        isSelected && styles.mealChipSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.mealChipText,
                          isSelected && styles.mealChipTextSelected,
                        ]}
                      >
                        {plan.label}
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
                style={styles.scrollArrowIndicator}
                hitSlop={8}
              >
                <Feather name="arrow-right" size={13} color="#EA580C" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* 3. Room Cards List OR "No rooms available" state */}
        {groupedRooms.length > 0 ? (
          <View style={styles.roomCardsList}>
            {groupedRooms.map(group => {
              const room = group.primaryRoom;
              const pricing = calculateRoomPricing(room);
              const roomImg = getRoomImage(room);
              const roomTitle = (
                room.roomType ||
                room.hRoomName ||
                room.hRoomDesc ||
                'Standard Room'
              ).trim();

              const roomAmenities = extractAmenitiesWithDetails(room.amnBasic);
              const occupancySubtitle = getRoomOccupancyText(room);

              return (
                <View key={group.key} style={styles.roomCard}>
                  {/* Room Image with Badge */}
                  <View style={styles.roomImageContainer}>
                    {roomImg ? (
                      <Image
                        source={{ uri: roomImg }}
                        style={styles.roomImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.imagePlaceholder}>
                        <Feather name="image" size={32} color="#CBD5E1" />
                      </View>
                    )}

                    <View style={styles.availableBadge}>
                      <Text style={styles.availableBadgeText}>
                        {group.roomsCount}{' '}
                        {group.roomsCount === 1 ? 'Room' : 'Rooms'} Available
                      </Text>
                    </View>
                  </View>

                  {/* Room Details Body */}
                  <View style={styles.roomCardBody}>
                    <View style={styles.titleRow}>
                      <Text style={styles.roomCardTitle} numberOfLines={1}>
                        {roomTitle}
                      </Text>
                      <Text style={styles.planBadgeText}>
                        {activePlanMeta.badge}
                      </Text>
                    </View>

                    {/* Specifications Grid */}
                    <View style={styles.specsRow}>
                      <View style={styles.specCell}>
                        <Feather
                          name="maximize-2"
                          size={13}
                          color="#64748B"
                          style={{ marginRight: 5 }}
                        />
                        <Text style={styles.specCellText}>
                          {room.hRoomSize
                            ? `${room.hRoomSize} Sq Ft`
                            : 'Size not provided'}
                        </Text>
                      </View>

                      <View style={styles.specCell}>
                        <Ionicons
                          name="grid-outline"
                          size={13}
                          color="#64748B"
                          style={{ marginRight: 5 }}
                        />
                        <Text style={styles.specCellText}>
                          {room.hRoomView || 'No View'}
                        </Text>
                      </View>
                    </View>

                    <View style={[styles.specsRow, { marginTop: 6 }]}>
                      <View style={styles.specCell}>
                        <Ionicons
                          name="bed-outline"
                          size={14}
                          color="#64748B"
                          style={{ marginRight: 5 }}
                        />
                        <Text style={styles.specCellText}>
                          {room.hRoomBedType || 'Double Bed'}
                        </Text>
                      </View>

                      <View style={styles.specCell}>
                        <Ionicons
                          name="people-outline"
                          size={14}
                          color="#64748B"
                          style={{ marginRight: 5 }}
                        />
                        <Text style={styles.specCellText}>
                          Max {room.hRoomMaxOccuAdult || 2} Guests
                        </Text>
                      </View>
                    </View>

                    {occupancySubtitle ? (
                      <Text style={styles.occupancySub}>
                        {occupancySubtitle}
                      </Text>
                    ) : null}

                    {/* Separated Plan Inclusions */}
                    <View style={styles.planCardContainer}>
                      <Text style={styles.planCardHeader}>
                        {roomTitle} - {activePlanMeta.benefit}
                      </Text>
                      <View style={styles.checklist}>
                        <View style={styles.checkItem}>
                          <Feather
                            name="check"
                            size={14}
                            color="#16a34a"
                            style={{ marginRight: 8, marginTop: 1 }}
                          />
                          <Text style={styles.checkItemText}>
                            {activePlanMeta.label}
                          </Text>
                        </View>
                        <View style={styles.checkItem}>
                          <Feather
                            name="check"
                            size={14}
                            color="#16a34a"
                            style={{ marginRight: 8, marginTop: 1 }}
                          />
                          <Text style={styles.checkItemText}>
                            15% Longstay Discount Included
                          </Text>
                        </View>
                        <View style={styles.checkItem}>
                          <Feather
                            name="check"
                            size={14}
                            color="#16a34a"
                            style={{ marginRight: 8, marginTop: 1 }}
                          />
                          <Text style={styles.checkItemText}>Non-Refundable</Text>
                        </View>
                      </View>
                    </View>

                    {/* Room Amenities Section */}
                    {roomAmenities.length > 0 && (
                      <View style={styles.roomAmenitiesSection}>
                        <Text style={styles.roomAmenitiesHeading}>
                          Room Amenities
                        </Text>
                        <View style={styles.amenitiesTwoCol}>
                          {roomAmenities.slice(0, 4).map((amenity, idx) => (
                            <View key={idx} style={styles.roomAmenityItem}>
                              <Feather
                                name="check"
                                size={12}
                                color="#16a34a"
                                style={{ marginRight: 6 }}
                              />
                              <Text
                                style={styles.roomAmenityItemText}
                                numberOfLines={1}
                              >
                                {amenity}
                              </Text>
                            </View>
                          ))}
                        </View>

                        {roomAmenities.length > 4 && (
                          <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => {
                              setActiveRoomTitle(roomTitle);
                              setActiveRoomAmenities(roomAmenities);
                              setRoomAmenityModal(true);
                            }}
                            style={styles.moreAmenitiesBtn}
                          >
                            <Text style={styles.moreAmenitiesText}>
                              + Show {roomAmenities.length - 4} more
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    )}

                    <View style={styles.divider} />

                    {/* Pricing */}
                    <View style={styles.pricingRow}>
                      <View style={{ flex: 1 }}>
                        {pricing.strikePrice > pricing.price ? (
                          <Text style={styles.strikePrice}>
                            {inr(pricing.strikePrice)}
                          </Text>
                        ) : null}
                        <Text style={styles.mainPrice}>
                          {inr(pricing.price)}
                        </Text>
                        <View style={styles.roomRateRow}>
                          <Text style={styles.roomRateLabel}>
                            {hotelRooms.length > 1
                              ? `${hotelRooms.length} Rooms rate`
                              : 'Room rate'}
                          </Text>
                          <Text style={styles.taxLabel}>
                            +{inr(pricing.tax)} Taxes & Fees
                          </Text>
                        </View>
                      </View>

                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => handleBookRoom(room, pricing)}
                        style={styles.bookNowBtn}
                      >
                        <Text style={styles.bookNowBtnText}>BOOK NOW</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          /* "No rooms available" state matching user request */
          <View style={styles.noRoomsContainer}>
            <View style={styles.noRoomsIconCircle}>
              <Feather name="home" size={32} color="#EA580C" />
            </View>
            <Text style={styles.noRoomsTitle}>No rooms available</Text>
            <Text style={styles.noRoomsSub}>
              There are currently no rooms available for this homestay. Please check other dates or explore nearby options.
            </Text>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={styles.noRoomsBackBtn}
            >
              <Text style={styles.noRoomsBackText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Room Amenities Modal */}
      <Modal
        visible={roomAmenityModal}
        transparent
        animationType="fade"
        onRequestClose={() => setRoomAmenityModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {activeRoomTitle} - Amenities
              </Text>
              <TouchableOpacity
                onPress={() => setRoomAmenityModal(false)}
                hitSlop={8}
                style={styles.modalCloseBtn}
              >
                <Feather name="x" size={18} color="#1E293B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={{ maxHeight: 360, marginTop: 10 }}
            >
              {activeRoomAmenities.map((amenity, idx) => (
                <View key={idx} style={styles.modalAmenityRow}>
                  <Feather
                    name="check-circle"
                    size={15}
                    color="#16a34a"
                    style={{ marginRight: 10 }}
                  />
                  <Text style={styles.modalAmenityRowText}>{amenity}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#fff',
  },
  subHeader: {
    backgroundColor: '#fff',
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

  // Search Card
  searchCard: {
    backgroundColor: '#fff',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    gap: 12,
    ...shadow,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  searchBtn: {
    backgroundColor: '#EA580C',
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },

  // Meal Plan Section
  mealPlanSection: {
    marginTop: 18,
    marginBottom: 6,
  },
  mealPlanHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  mealPlanHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    letterSpacing: 0.6,
  },
  swipeHintBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  swipeHintText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EA580C',
  },
  mealPlanScrollWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  mealPlanScrollContent: {
    gap: 8,
    paddingRight: 32,
    paddingVertical: 2,
  },
  scrollArrowIndicator: {
    position: 'absolute',
    right: 0,
    top: 2,
    bottom: 2,
    width: 26,
    backgroundColor: '#FFF7ED',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#FED7AA',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  mealChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  mealChipSelected: {
    backgroundColor: '#EA580C',
    borderColor: '#EA580C',
  },
  mealChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  mealChipTextSelected: {
    color: '#FFFFFF',
  },

  // Room Cards List
  roomCardsList: {
    marginTop: 14,
    gap: 20,
  },
  roomCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    ...shadow,
  },
  roomImageContainer: {
    position: 'relative',
    height: 180,
    backgroundColor: '#F1F5F9',
  },
  roomImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E2E8F0',
  },
  availableBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  availableBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
  },
  roomCardBody: {
    padding: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  roomCardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
    marginRight: 8,
    textTransform: 'uppercase',
  },
  planBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  specsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  specCell: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  specCellText: {
    fontSize: 12,
    color: '#475569',
  },
  occupancySub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 6,
  },

  // Plan Card Container
  planCardContainer: {
    marginTop: 14,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
  },
  planCardHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  checklist: {
    gap: 6,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkItemText: {
    fontSize: 12,
    color: '#334155',
    lineHeight: 18,
  },

  // Room Amenities
  roomAmenitiesSection: {
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  roomAmenitiesHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 8,
  },
  amenitiesTwoCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roomAmenityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
  },
  roomAmenityItemText: {
    fontSize: 12,
    color: '#475569',
    flex: 1,
  },
  moreAmenitiesBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  moreAmenitiesText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2563EB',
  },

  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 14,
  },
  pricingRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  strikePrice: {
    fontSize: 12,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  mainPrice: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
  },
  roomRateRow: {
    marginTop: 1,
  },
  roomRateLabel: {
    fontSize: 10,
    color: '#94A3B8',
  },
  taxLabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  bookNowBtn: {
    backgroundColor: '#EA580C',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookNowBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // "No rooms available" state
  noRoomsContainer: {
    marginTop: 24,
    backgroundColor: '#FFF7ED',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noRoomsIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  noRoomsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#9A3412',
    marginBottom: 8,
  },
  noRoomsSub: {
    fontSize: 13,
    color: '#7C2D12',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  noRoomsBackBtn: {
    backgroundColor: '#EA580C',
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 10,
  },
  noRoomsBackText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },

  // Modal Backdrop & Content
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 18,
    ...shadow,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
    marginRight: 8,
  },
  modalCloseBtn: {
    padding: 4,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  modalAmenityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  modalAmenityRowText: {
    fontSize: 13,
    color: '#334155',
    flex: 1,
  },
});

