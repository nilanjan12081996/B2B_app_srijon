import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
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
  BottomSheet,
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

const formatInrDecimal = (n: number | null | undefined) => {
  const num = Number(n);
  if (n == null || isNaN(num) || num <= 0) return 'NA';
  return inr(num);
};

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

export default function HomestayDetailScreen({ navigation, route }: any) {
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
    route?.params?.checkIn
      ? new Date(route.params.checkIn)
      : new Date()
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

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [paxOpen, setPaxOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [amenitiesModalOpen, setAmenitiesModalOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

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

  // Gallery Photos
  const galleryPhotos = useMemo(() => {
    const list: string[] = [];
    if (activeHomestay?.photos) {
      try {
        const parsed =
          typeof activeHomestay.photos === 'string'
            ? JSON.parse(activeHomestay.photos)
            : activeHomestay.photos;
        if (Array.isArray(parsed)) {
          parsed.forEach((p: any) => {
            if (typeof p === 'string' && p.trim()) {
              list.push(resolveImageUrl(p, 'hotel'));
            } else if (p && typeof p === 'object' && p.image) {
              list.push(resolveImageUrl(p.image, 'hotel'));
            }
          });
        }
      } catch (e) {
        // ignore
      }
    }

    if (activeHomestay?.mainImg) {
      list.unshift(resolveImageUrl(activeHomestay.mainImg, 'hotel'));
    }

    if (item?.image && !list.includes(item.image)) {
      list.unshift(item.image);
    }

    const unique = Array.from(new Set(list.filter(Boolean)));
    return unique;
  }, [activeHomestay, item?.image]);

  const amenitiesWithDetails = useMemo(() => {
    const raw =
      activeHomestay?.amnBasic ||
      activeHomestay?.amenities ||
      activeHomestay?.facilities;
    return extractAmenitiesWithDetails(raw);
  }, [activeHomestay]);

  const gstRate = useMemo(() => {
    const rate =
      Number(activeHomestay?.interStateTaxRate) ||
      Number(activeHomestay?.intraStateTaxRate) ||
      12;
    return rate > 0 ? rate : 12;
  }, [activeHomestay]);

  // Lowest Room details calculation
  const lowestRoomDetails = useMemo(() => {
    const roomData = activeHomestay?.rooms || [];
    const hasRooms = Array.isArray(roomData) && roomData.length > 0;

    if (!hasRooms) {
      return {
        hasRooms: false,
        title: 'NA',
        fits: 'NA',
        size: 'NA',
        view: 'NA',
        bed: 'NA',
        meal: 'NA',
        price: null,
        tax: null,
        strikePrice: null,
      };
    }

    const totalRoomsCount = hotelRooms.length > 0 ? hotelRooms.length : 1;
    let minPrice = Infinity;
    let cheapestRoom: any = null;
    let cheapestSinglePrice = 0;

    roomData.forEach((r: any) => {
      const acPrice = r.applicableFare?.priceAC
        ? Number(r.applicableFare.priceAC)
        : Number(r.hRoomDefaultPriceAc || 0);
      const nonAcPrice = r.applicableFare?.priceNonAC
        ? Number(r.applicableFare.priceNonAC)
        : Number(r.hRoomDefaultPriceNonAc || 0);
      const singlePrice =
        (acPrice > nonAcPrice ? acPrice : nonAcPrice) || acPrice || nonAcPrice || 0;
      const basePrice = singlePrice * totalRoomsCount;

      if (basePrice > 0 && basePrice < minPrice) {
        minPrice = basePrice;
        cheapestSinglePrice = singlePrice;
        cheapestRoom = r;
      }
    });

    const targetRoom = cheapestRoom || roomData[0];
    const baseRoomPrice =
      minPrice !== Infinity
        ? minPrice
        : Number(item?.price) > 0
        ? Number(item?.price) * totalRoomsCount
        : null;

    const finalTax =
      baseRoomPrice != null ? Math.round((baseRoomPrice * gstRate) / 100) : null;
    const finalStrike =
      baseRoomPrice != null ? Math.round(baseRoomPrice * 1.2) : null;

    const adultCount =
      targetRoom?.hRoomMaxOccuAdult != null &&
      targetRoom?.hRoomMaxOccuAdult !== ''
        ? Number(targetRoom.hRoomMaxOccuAdult)
        : 0;
    const childCount =
      targetRoom?.hRoomMaxOccuChild != null &&
      targetRoom?.hRoomMaxOccuChild !== ''
        ? Number(targetRoom.hRoomMaxOccuChild)
        : 0;
    const infantCount =
      targetRoom?.hRoomMaxOccuInfant != null &&
      targetRoom?.hRoomMaxOccuInfant !== ''
        ? Number(targetRoom.hRoomMaxOccuInfant)
        : 0;

    const fitsText = `Fits ${adultCount} Adult${adultCount > 1 ? 's' : ''}${
      childCount > 0 ? ` & ${childCount} Child` : ''
    }${infantCount > 0 ? ` & ${infantCount} Infant` : ''}`;

    const rawType = (
      targetRoom?.roomType ||
      targetRoom?.roomName ||
      targetRoom?.hRoomName ||
      'Standard'
    ).trim();

    const titleText = rawType.toLowerCase().endsWith('room')
      ? rawType
      : `${rawType} Room`;

    return {
      hasRooms: true,
      title: titleText,
      fits: fitsText,
      room: targetRoom,
      size:
        targetRoom?.hRoomSize && String(targetRoom.hRoomSize).trim()
          ? `${targetRoom.hRoomSize} sq.ft`
          : 'NA',
      view:
        targetRoom?.hRoomView && String(targetRoom.hRoomView).trim()
          ? String(targetRoom.hRoomView).trim()
          : 'NA',
      bed:
        targetRoom?.hRoomBedType && String(targetRoom.hRoomBedType).trim()
          ? String(targetRoom.hRoomBedType).trim()
          : 'NA',
      meal:
        targetRoom?.mealPlan && String(targetRoom.mealPlan).trim()
          ? String(targetRoom.mealPlan).trim()
          : 'Room Only (No Meals Included)',
      price: baseRoomPrice,
      singleRoomPrice: cheapestSinglePrice,
      tax: finalTax,
      strikePrice: finalStrike,
    };
  }, [activeHomestay?.rooms, gstRate, item?.price, hotelRooms]);

  const homestayTitle =
    activeHomestay?.hotelName && String(activeHomestay.hotelName).trim()
      ? String(activeHomestay.hotelName).trim()
      : item?.title && String(item.title).trim()
      ? String(item.title).trim()
      : 'NA';

  const hostedByName =
    activeHomestay?.hotelOwnerName && String(activeHomestay.hotelOwnerName).trim()
      ? String(activeHomestay.hotelOwnerName).trim()
      : activeHomestay?.contactPerson && String(activeHomestay.contactPerson).trim()
      ? String(activeHomestay.contactPerson).trim()
      : homestayTitle;

  const checkInFormatted =
    activeHomestay?.checkInTimeH != null && String(activeHomestay.checkInTimeH).trim()
      ? `${activeHomestay.checkInTimeH}:${activeHomestay.checkInTimeM || '00'} ${
          Number(activeHomestay.checkInTimeH) >= 12 ? 'pm' : 'am'
        }`
      : 'NA';

  const checkOutFormatted =
    activeHomestay?.checkOutTimeH != null && String(activeHomestay.checkOutTimeH).trim()
      ? `${activeHomestay.checkOutTimeH}:${activeHomestay.checkOutTimeM || '00'} ${
          Number(activeHomestay.checkOutTimeH) >= 12 ? 'pm' : 'am'
        }`
      : 'NA';

  const homestayDescription =
    activeHomestay?.desc && String(activeHomestay.desc).trim()
      ? String(activeHomestay.desc).trim()
      : item?.detail && String(item.detail).trim()
      ? String(item.detail).trim()
      : 'NA';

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

  const handleNext = useCallback(() => {
    if (!lowestRoomDetails.hasRooms) {
      Alert.alert('Notice', 'No rooms are available for this homestay.');
      return;
    }
    navigation.navigate('HomestayRooms', {
      homestayId,
      item,
      checkIn: checkIn.toISOString(),
      checkOut: checkOut.toISOString(),
      guests,
      destination,
      fromTab,
      hotelRooms,
    });
  }, [navigation, homestayId, item, checkIn, checkOut, guests, destination, fromTab, hotelRooms, lowestRoomDetails.hasRooms]);

  const handleBookNow = useCallback(() => {
    if (!lowestRoomDetails.hasRooms || lowestRoomDetails.price == null) {
      Alert.alert('Notice', 'No rooms available for booking at this time.');
      return;
    }
    navigation.navigate('HotelBooking', {
      serviceType: 'Homestay',
      hotelId: homestayId,
      hotelName: homestayTitle,
      address: activeHomestay?.address || item?.address || '',
      roomData: lowestRoomDetails.room || {},
      planName: lowestRoomDetails.meal || 'Room Only',
      basePrice: lowestRoomDetails.price,
      taxAmount: lowestRoomDetails.tax || 0,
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
  }, [lowestRoomDetails, homestayTitle, navigation, homestayId, activeHomestay, item, hotelRooms, checkIn, checkOut, guests]);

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
          <Text style={styles.subHeaderTitle}>Homestay Details</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. Search Box */}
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

        {/* 2. Photo Carousel */}
        <View style={styles.carouselContainer}>
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={e => {
              const x = e.nativeEvent.contentOffset.x;
              const w = e.nativeEvent.layoutMeasurement.width;
              if (w > 0) {
                setCurrentImageIndex(Math.round(x / w));
              }
            }}
            scrollEventThrottle={16}
          >
            {galleryPhotos.map((uri, idx) => (
              <Image
                key={idx}
                source={{ uri }}
                style={styles.carouselImage}
                resizeMode="cover"
              />
            ))}
          </ScrollView>

          {galleryPhotos.length > 1 && (
            <>
              <View style={styles.arrowLeft}>
                <Feather name="chevron-left" size={16} color="#EA580C" />
              </View>
              <View style={styles.arrowRight}>
                <Feather name="chevron-right" size={16} color="#EA580C" />
              </View>
              <View style={styles.dotIndicator}>
                <Text style={styles.dotIndicatorText}>
                  {currentImageIndex + 1} / {galleryPhotos.length}
                </Text>
              </View>
            </>
          )}
        </View>

        {/* 3. Homestay Info */}
        <View style={styles.infoSection}>
          <Text style={styles.hostedByText}>
            HOSTED BY {hostedByName.toUpperCase()}
          </Text>
          <Text style={styles.homestayTitleText}>{homestayTitle}</Text>

          <View style={styles.timingRow}>
            <Ionicons
              name="calendar-outline"
              size={15}
              color="#EA580C"
              style={{ marginRight: 6 }}
            />
            <Text style={styles.timingText}>
              Check In :{' '}
              <Text style={styles.timingVal}>{checkInFormatted}</Text> | Check
              Out : <Text style={styles.timingVal}>{checkOutFormatted}</Text>
            </Text>
          </View>

          {activeHomestay?.starRating || activeHomestay?.hotelPhone ? (
            <View style={styles.starRow}>
              <Text style={styles.starText}>
                {activeHomestay?.starRating
                  ? `Star Rating: ${activeHomestay.starRating}`
                  : ''}
                {activeHomestay?.starRating && activeHomestay?.hotelPhone
                  ? ' · '
                  : ''}
                {activeHomestay?.hotelPhone
                  ? `Phone: ${activeHomestay.hotelPhone}`
                  : ''}
              </Text>
            </View>
          ) : null}

          <Text style={styles.descText}>{homestayDescription}</Text>
        </View>

        {/* 4. Lowest Room Card OR "No room available" Card */}
        {lowestRoomDetails.hasRooms ? (
          <View style={styles.roomCard}>
            <View style={styles.roomCardHeader}>
              <Text style={styles.roomTitle}>{lowestRoomDetails.title}</Text>
              <Text style={styles.fitsText}>{lowestRoomDetails.fits}</Text>
            </View>

            {/* Room Specs */}
            <View style={styles.specsGrid}>
              <View style={styles.specItem}>
                <Feather
                  name="maximize-2"
                  size={14}
                  color="#64748B"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.specText}>{lowestRoomDetails.size}</Text>
              </View>
              <View style={styles.specItem}>
                <Ionicons
                  name="grid-outline"
                  size={14}
                  color="#64748B"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.specText}>{lowestRoomDetails.view}</Text>
              </View>
            </View>

            <View style={[styles.specsGrid, { marginTop: 8 }]}>
              <View style={styles.specItem}>
                <Ionicons
                  name="bed-outline"
                  size={15}
                  color="#64748B"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.specText}>{lowestRoomDetails.bed}</Text>
              </View>
              <View style={styles.specItem}>
                <Ionicons
                  name="restaurant-outline"
                  size={14}
                  color="#64748B"
                  style={{ marginRight: 6 }}
                />
                <Text style={styles.specText} numberOfLines={1}>
                  {lowestRoomDetails.meal}
                </Text>
              </View>
            </View>

            <View style={styles.priceDivider} />

            {/* Pricing */}
            {lowestRoomDetails.strikePrice != null &&
            lowestRoomDetails.price != null &&
            lowestRoomDetails.strikePrice > lowestRoomDetails.price ? (
              <Text style={styles.strikePrice}>
                {formatInrDecimal(lowestRoomDetails.strikePrice)}
              </Text>
            ) : null}

            <Text style={styles.mainPrice}>
              {lowestRoomDetails.price != null
                ? formatInrDecimal(lowestRoomDetails.price)
                : 'NA'}
            </Text>

            <View style={styles.priceMetaRow}>
              <Text style={styles.priceMetaLabel}>
                {hotelRooms.length > 1
                  ? `${hotelRooms.length} Rooms rate`
                  : 'Room rate'}
              </Text>
              <Text style={styles.priceMetaTax}>
                {lowestRoomDetails.tax != null
                  ? `+${formatInrDecimal(lowestRoomDetails.tax)} Taxes & Fees`
                  : 'NA'}
              </Text>
            </View>

            {/* Book Now Button */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleBookNow}
              disabled={lowestRoomDetails.price == null}
              style={[
                styles.bookNowBtn,
                lowestRoomDetails.price == null && { opacity: 0.5 },
              ]}
            >
              <Text style={styles.bookNowBtnText}>BOOK NOW</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* "No room available" Card matching user request */
          <View style={styles.noRoomCard}>
            <View style={styles.noRoomIconCircle}>
              <Feather name="alert-circle" size={26} color="#EA580C" />
            </View>
            <Text style={styles.noRoomTitle}>No room available</Text>
            <Text style={styles.noRoomSub}>
              Currently there are no rooms available for this homestay. Please check other dates or explore nearby stays.
            </Text>
          </View>
        )}

        {/* 5. What this place offers */}
        <View style={styles.amenitiesSection}>
          <Text style={styles.amenitiesHeading}>What this place offers</Text>

          {amenitiesWithDetails.length > 0 ? (
            <>
              <View style={styles.amenitiesGrid}>
                {amenitiesWithDetails.slice(0, 6).map((itemStr, idx) => (
                  <View key={idx} style={styles.amenityRow}>
                    <Feather
                      name="check"
                      size={15}
                      color="#16a34a"
                      style={{ marginRight: 8 }}
                    />
                    <Text style={styles.amenityText} numberOfLines={1}>
                      {itemStr}
                    </Text>
                  </View>
                ))}
              </View>

              {amenitiesWithDetails.length > 6 && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setAmenitiesModalOpen(true)}
                  style={styles.showAllAmenitiesBtn}
                >
                  <Text style={styles.showAllAmenitiesText}>
                    Show all {amenitiesWithDetails.length} amenities
                  </Text>
                </TouchableOpacity>
              )}
            </>
          ) : (
            <Text style={styles.noAmenitiesText}>
              No specific amenities listed for this property.
            </Text>
          )}
        </View>

        <View style={{ height: 90 }} />
      </ScrollView>

      {/* 6. Bottom Action Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.goBack()}
          style={styles.cancelBtn}
        >
          <Text style={styles.cancelBtnText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleNext}
          disabled={!lowestRoomDetails.hasRooms}
          style={[
            styles.nextBtn,
            !lowestRoomDetails.hasRooms && { opacity: 0.5 },
          ]}
        >
          <Text style={styles.nextBtnText}>Next</Text>
        </TouchableOpacity>
      </View>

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

      {/* All Amenities BottomSheet */}
      <BottomSheet
        visible={amenitiesModalOpen}
        title="What this place offers"
        onClose={() => setAmenitiesModalOpen(false)}
      >
        <ScrollView
          style={{ maxHeight: 440 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 10 }}
        >
          {amenitiesWithDetails.map((itemStr, idx) => (
            <View key={idx} style={styles.modalAmenityRow}>
              <Feather
                name="check-circle"
                size={16}
                color="#16a34a"
                style={{ marginRight: 10 }}
              />
              <Text style={styles.modalAmenityText}>{itemStr}</Text>
            </View>
          ))}
        </ScrollView>
      </BottomSheet>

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
    paddingBottom: 30,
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

  // Carousel
  carouselContainer: {
    position: 'relative',
    marginTop: 18,
    borderRadius: 20,
    overflow: 'hidden',
    height: 220,
    backgroundColor: '#F1F5F9',
  },
  carouselImage: {
    width: 380,
    height: 220,
  },
  arrowLeft: {
    position: 'absolute',
    left: 12,
    top: '45%',
    backgroundColor: '#fff',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  arrowRight: {
    position: 'absolute',
    right: 12,
    top: '45%',
    backgroundColor: '#fff',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  dotIndicator: {
    position: 'absolute',
    bottom: 10,
    right: 14,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  dotIndicatorText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },

  // Info Section
  infoSection: {
    marginTop: 18,
  },
  hostedByText: {
    color: '#EA580C',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  homestayTitleText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 4,
  },
  timingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  timingText: {
    fontSize: 13,
    color: '#64748B',
  },
  timingVal: {
    color: '#334155',
    fontWeight: '500',
  },
  starRow: {
    marginTop: 6,
  },
  starText: {
    fontSize: 12,
    color: '#64748B',
  },
  descText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 20,
    marginTop: 10,
  },

  // Lowest Room Card
  roomCard: {
    marginTop: 20,
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    ...shadow,
  },
  roomCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  roomTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    textTransform: 'uppercase',
  },
  fitsText: {
    fontSize: 12,
    color: '#64748B',
  },
  specsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  specItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  specText: {
    fontSize: 13,
    color: '#475569',
  },
  priceDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 14,
  },
  strikePrice: {
    fontSize: 13,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  mainPrice: {
    fontSize: 26,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },
  priceMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 14,
  },
  priceMetaLabel: {
    fontSize: 11,
    color: '#94A3B8',
  },
  priceMetaTax: {
    fontSize: 11,
    color: '#64748B',
  },
  bookNowBtn: {
    backgroundColor: '#EA580C',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  bookNowBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // "No room available" Card
  noRoomCard: {
    marginTop: 20,
    backgroundColor: '#FFF7ED',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noRoomIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFEDD5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  noRoomTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#9A3412',
    marginBottom: 6,
  },
  noRoomSub: {
    fontSize: 13,
    color: '#7C2D12',
    textAlign: 'center',
    lineHeight: 18,
  },

  // Amenities
  amenitiesSection: {
    marginTop: 24,
  },
  amenitiesHeading: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 12,
  },
  amenitiesGrid: {
    gap: 10,
  },
  amenityRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  amenityText: {
    fontSize: 13,
    color: '#475569',
  },
  showAllAmenitiesBtn: {
    backgroundColor: '#EA580C',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 14,
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
  },
  showAllAmenitiesText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  noAmenitiesText: {
    fontSize: 13,
    color: '#94A3B8',
    fontStyle: 'italic',
  },

  // Modal Amenities
  modalAmenityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalAmenityText: {
    fontSize: 14,
    color: '#334155',
    flex: 1,
  },

  // Bottom Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    gap: 12,
    ...shadow,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#EA580C',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#EA580C',
    fontSize: 14,
    fontWeight: '600',
  },
  nextBtn: {
    flex: 1,
    backgroundColor: '#EA580C',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  nextBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});

