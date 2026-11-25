import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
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
  fetchReviewsByProperty,
  fetchPropertyRatingSummary,
  checkReviewEligibility,
  submitReview,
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
import { StepperSheet } from '../../sheets/StepperSheet';

const formatInrDecimal = (n: number | null | undefined) => {
  const num = Number(n);
  if (n == null || isNaN(num) || num <= 0) return 'NA';
  return inr(Math.round(num));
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
            } else {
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

export default function HotelDetailScreen({ navigation, route }: any) {
  const dispatch = useDispatch();
  const {
    allCity,
    hotelDetailsData,
    isHotelDetailsLoading,
    reviewsData,
    ratingSummary,
    eligibilityData,
    isSubmittingReview,
  } = useSelector((state: RootState) => state.tour);

  const item = route?.params?.item;
  const hotelId = route?.params?.hotelId ?? item?.id;
  const fromTab = route?.params?.fromTab || route?.params?.targetTab || 'hotels';
  const propertyType = fromTab === 'homestays' || fromTab === 'homestay' ? 'homestay' : 'hotel';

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
  const [stepperOpen, setStepperOpen] = useState(false);
  const [paxOpen, setPaxOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [amenitiesModalOpen, setAmenitiesModalOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  // Review states
  const [rateModal, setRateModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    if (hotelId) {
      dispatch(fetchHotelDetailsWithRooms(hotelId) as any);
      dispatch(
        fetchReviewsByProperty({
          property_id: hotelId,
          property_type: propertyType,
        }) as any
      );
      dispatch(
        fetchPropertyRatingSummary({
          property_id: hotelId,
          property_type: propertyType,
        }) as any
      );
      dispatch(
        checkReviewEligibility({
          property_id: hotelId,
          property_type: propertyType,
        }) as any
      );
    }
    if (!allCity || allCity.length === 0) {
      dispatch(fetchAllCities() as any);
    }
  }, [dispatch, hotelId, allCity, propertyType]);

  const isCorrectData = useMemo(
    () =>
      !!hotelDetailsData &&
      hotelId != null &&
      Number(hotelDetailsData.id) === Number(hotelId),
    [hotelDetailsData, hotelId]
  );

  const activeHotel = isCorrectData ? hotelDetailsData : null;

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

  // Gallery images from API
  const galleryImages = useMemo(() => {
    const combinedUrls: string[] = [];

    if (activeHotel?.mainImg) {
      const url = resolveImageUrl(activeHotel.mainImg, 'hotel');
      if (url) combinedUrls.push(url);
    }

    if (activeHotel?.roomImage) {
      try {
        const imageList =
          typeof activeHotel.roomImage === 'string'
            ? JSON.parse(activeHotel.roomImage)
            : activeHotel.roomImage;
        if (Array.isArray(imageList)) {
          const approved = imageList.filter(img => img.isApproved === 'Y');
          approved.forEach(img => {
            if (img.imageName) {
              const url = resolveImageUrl(img.imageName, 'hotelRoom');
              if (url) combinedUrls.push(url);
            }
          });
        }
      } catch (e) {
        // fallback ignored
      }
    }

    if (combinedUrls.length === 0 && item?.image) {
      combinedUrls.push(item.image);
    }

    return combinedUrls;
  }, [activeHotel, item?.image]);

  const activeImageUrl =
    galleryImages.length > 0
      ? galleryImages[currentImageIndex % galleryImages.length]
      : null;

  const handlePrevImage = useCallback(() => {
    if (galleryImages.length <= 1) return;
    setCurrentImageIndex(prev =>
      prev === 0 ? galleryImages.length - 1 : prev - 1
    );
  }, [galleryImages.length]);

  const handleNextImage = useCallback(() => {
    if (galleryImages.length <= 1) return;
    setCurrentImageIndex(prev =>
      prev === galleryImages.length - 1 ? 0 : prev + 1
    );
  }, [galleryImages.length]);

  // Amenities from backend
  const amenities = useMemo(() => {
    const contentStr = activeHotel?.amenitiesContent || activeHotel?.content;
    return extractAmenitiesWithDetails(contentStr);
  }, [activeHotel]);

  // Tax calculation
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

  // Room & Lowest room price calculation
  const roomData: any[] = useMemo(() => {
    return Array.isArray(activeHotel?.rooms) ? activeHotel.rooms : [];
  }, [activeHotel]);

  const lowestRoomDetails = useMemo(() => {
    if (!roomData || roomData.length === 0) {
      return {
        hasRooms: false,
        room: null,
        title: 'NA',
        fits: 'NA',
        size: 'NA',
        view: 'NA',
        bed: 'NA',
        meal: 'NA',
        occupancyText: 'NA',
        price: null,
        singleRoomPrice: null,
        tax: null,
        strikePrice: null,
      };
    }

    const totalRoomsCount = hotelRooms.length > 0 ? hotelRooms.length : 1;
    let minPrice = Infinity;
    let cheapestRoom: any = null;
    let cheapestSinglePrice = 0;

    roomData.forEach(r => {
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
      item?.raw?.roomType ||
      'Standard'
    ).trim();

    const roomTitle = rawType
      ? rawType.toLowerCase().endsWith('room')
        ? rawType
        : `${rawType} Room`
      : 'Standard Room';

    const sizeStr =
      targetRoom?.hRoomSize &&
      targetRoom.hRoomSize !== 'NA' &&
      String(targetRoom.hRoomSize).trim()
        ? `${targetRoom.hRoomSize} sq.ft`
        : 'NA';

    const viewStr =
      targetRoom?.hRoomView &&
      targetRoom.hRoomView !== 'NA' &&
      String(targetRoom.hRoomView).trim()
        ? String(targetRoom.hRoomView).trim()
        : 'NA';

    const bedStr =
      targetRoom?.hRoomBedType &&
      targetRoom.hRoomBedType !== 'NA' &&
      String(targetRoom.hRoomBedType).trim()
        ? String(targetRoom.hRoomBedType).trim()
        : 'NA';

    const mealStr =
      targetRoom?.mealPlan ||
      (targetRoom ? 'Room Only (No Meals Included)' : 'NA');

    return {
      hasRooms: true,
      room: targetRoom,
      title: roomTitle,
      fits: fitsText,
      size: sizeStr,
      view: viewStr,
      bed: bedStr,
      meal: mealStr,
      occupancyText: '',
      price: baseRoomPrice,
      singleRoomPrice: cheapestSinglePrice,
      tax: finalTax,
      strikePrice: finalStrike,
    };
  }, [roomData, item, gstRate, hotelRooms]);

  const hotelTitle = activeHotel?.hotelName || item?.title || 'NA';
  const cityName = activeHotel?.cityName || item?.raw?.cityName || '';

  const hostName = activeHotel?.hostName
    ? String(activeHotel.hostName).trim().toUpperCase()
    : activeHotel?.hotelName
    ? String(activeHotel.hotelName).trim().toUpperCase()
    : 'NA';

  const checkInFormatted =
    activeHotel?.checkInTimeH != null && String(activeHotel.checkInTimeH).trim()
      ? `${activeHotel.checkInTimeH}:${activeHotel.checkInTimeM || '00'} ${
          Number(activeHotel.checkInTimeH) >= 12 ? 'pm' : 'am'
        }`
      : 'NA';

  const checkOutFormatted =
    activeHotel?.checkOutTimeH != null && String(activeHotel.checkOutTimeH).trim()
      ? `${activeHotel.checkOutTimeH}:${activeHotel.checkOutTimeM || '00'} ${
          Number(activeHotel.checkOutTimeH) >= 12 ? 'pm' : 'am'
        }`
      : 'NA';

  const hotelDescription =
    activeHotel?.desc && String(activeHotel.desc).trim()
      ? String(activeHotel.desc).trim()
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
        'Hotel Search',
        `Checking availability for ${guests} ${
          guests === 1 ? 'Guest' : 'Guests'
        } (${fmtDate(checkIn)} - ${fmtDate(checkOut)}).`
      );
    }
  }, [destination, guests, checkIn, checkOut, fromTab, hotelRooms, navigation]);

  const handleNext = useCallback(() => {
    if (!lowestRoomDetails.hasRooms) {
      Alert.alert('Notice', 'No rooms are available for this hotel.');
      return;
    }
    navigation.navigate('HotelRooms', {
      hotelId,
      item,
      checkIn: checkIn.toISOString(),
      checkOut: checkOut.toISOString(),
      guests,
      destination,
      fromTab,
      hotelRooms,
    });
  }, [navigation, hotelId, item, checkIn, checkOut, guests, destination, fromTab, hotelRooms, lowestRoomDetails.hasRooms]);

  const handleBookNow = useCallback(() => {
    if (lowestRoomDetails.price == null) {
      Alert.alert('Notice', 'No rooms available for booking at this time.');
      return;
    }
    navigation.navigate('HotelBooking', {
      serviceType: 'Hotel',
      hotelId: hotelId,
      hotelName: hotelTitle,
      address: activeHotel?.address || item?.address || '',
      roomData: lowestRoomDetails.room || {},
      planName: lowestRoomDetails.meal || 'Room Only',
      basePrice: lowestRoomDetails.price,
      taxAmount: lowestRoomDetails.tax || 0,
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
  }, [lowestRoomDetails, hotelTitle, navigation, hotelId, activeHotel, item, hotelRooms, checkIn, checkOut, guests]);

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

  const displayedAmenities = useMemo(
    () => amenities.slice(0, 6),
    [amenities]
  );

  const getRatingText = (rating: any) => {
    const num = parseFloat(String(rating));
    if (num >= 4.5) return 'Excellent';
    if (num >= 4.0) return 'Very Good';
    if (num >= 3.0) return 'Average';
    if (num >= 2.0) return 'Poor';
    return 'Bad';
  };

  const formatReviewDate = (d: any) => {
    if (!d) return '';
    try {
      const dt = new Date(d);
      if (isNaN(dt.getTime())) return '';
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${dt.getDate()} ${months[dt.getMonth()]} ${dt.getFullYear()}`;
    } catch (e) {
      return '';
    }
  };

  const handleReviewSubmit = async () => {
    if (!reviewRating) {
      Alert.alert('Required', 'Please select a star rating.');
      return;
    }
    const payload = {
      property_id: hotelId,
      property_type: propertyType,
      star: reviewRating,
      comment: reviewComment,
    };

    try {
      await dispatch(submitReview(payload) as any).unwrap();
      Alert.alert('Success', 'Review submitted successfully!');
      setRateModal(false);
      setReviewRating(0);
      setReviewComment('');
      dispatch(
        fetchReviewsByProperty({
          property_id: hotelId,
          property_type: propertyType,
        }) as any
      );
      dispatch(
        fetchPropertyRatingSummary({
          property_id: hotelId,
          property_type: propertyType,
        }) as any
      );
      dispatch(
        checkReviewEligibility({
          property_id: hotelId,
          property_type: propertyType,
        }) as any
      );
    } catch (error: any) {
      Alert.alert('Review Failed', error || 'Failed to submit review.');
    }
  };

  const renderReviewsSection = () => {
    const totalRatings = Number(ratingSummary?.totalReviews) || 0;
    const avgRating =
      totalRatings > 0
        ? parseFloat(String(ratingSummary?.averageRating || 0)).toFixed(1)
        : '0.0';

    return (
      <View style={styles.reviewsContainer}>
        {/* Rating Overview Card */}
        {ratingSummary && totalRatings > 0 ? (
          <View style={styles.ratingCard}>
            <Text style={styles.sectionHeaderTitle}>Rating & Overview</Text>
            <View style={styles.ratingHeaderRow}>
              <View style={styles.ratingBadge}>
                <Text style={styles.ratingBadgeValue}>{avgRating}</Text>
                <View style={styles.ratingBadgeStarRow}>
                  <Ionicons name="star" size={10} color="#ffffff" />
                  <Text style={styles.ratingBadgeMax}>/ 5</Text>
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.ratingCategoryText}>
                  {getRatingText(avgRating)}
                </Text>
                <Text style={styles.ratingSubText}>
                  Based on {totalRatings} {totalRatings === 1 ? 'Rating' : 'Ratings'}
                </Text>
              </View>
            </View>

            <View style={styles.reviewDivider} />

            {/* Breakdown bars */}
            <View>
              {[5, 4, 3, 2, 1].map(star => {
                const count = Number(
                  ratingSummary?.breakdown?.[star] ??
                  ratingSummary?.breakdown?.[String(star)] ??
                  0
                );
                const percentage = totalRatings > 0 ? Math.round((count / totalRatings) * 100) : 0;
                return (
                  <View key={star} style={styles.breakdownRow}>
                    <Text style={styles.breakdownLabel}>{getRatingText(star)}</Text>
                    <View style={styles.breakdownBarTrack}>
                      <View
                        style={[styles.breakdownBarFill, { width: `${percentage}%` }]}
                      />
                    </View>
                    <Text style={styles.breakdownPercent}>{percentage}%</Text>
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Guest Reviews Card */}
        <View style={styles.guestReviewsCard}>
          <View style={styles.guestReviewsHeader}>
            <Text style={styles.sectionHeaderTitle}>
              {reviewsData?.totalReviews > 0
                ? `${reviewsData.totalReviews} Guest Reviews`
                : 'Guest Reviews'}
            </Text>
            {eligibilityData?.eligible && (
              <TouchableOpacity
                onPress={() => setRateModal(true)}
                activeOpacity={0.8}
                style={styles.writeReviewBtn}
              >
                <Feather name="edit-3" size={12} color="#EA580C" style={{ marginRight: 4 }} />
                <Text style={styles.writeReviewBtnText}>Write Review</Text>
              </TouchableOpacity>
            )}
          </View>

          {reviewsData?.reviews && reviewsData.reviews.length > 0 ? (
            <View>
              {reviewsData.reviews.map((rev: any, index: number) => {
                const starCount = Math.max(1, Math.min(5, Number(rev.star) || 5));
                const isLast = index === reviewsData.reviews.length - 1;
                return (
                  <View
                    key={rev.id || index}
                    style={[styles.reviewItem, !isLast && styles.reviewItemBorder]}
                  >
                    <View style={styles.reviewerRow}>
                      <View style={styles.reviewerLeft}>
                        <View style={styles.reviewerAvatar}>
                          <Text style={styles.reviewerAvatarText}>
                            {(rev.customerName || 'G').charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <Text style={styles.reviewerName}>
                          {rev.customerName || 'Guest User'}
                        </Text>
                      </View>
                      <Text style={styles.reviewDate}>
                        {formatReviewDate(rev.created_at || rev.createdAt)}
                      </Text>
                    </View>

                    {/* Star row */}
                    <View style={styles.reviewStarsRow}>
                      {[1, 2, 3, 4, 5].map(s => (
                        <Ionicons
                          key={s}
                          name={s <= starCount ? 'star' : 'star-outline'}
                          size={13}
                          color={s <= starCount ? '#F59E0B' : '#D1D5DB'}
                          style={{ marginRight: 2 }}
                        />
                      ))}
                    </View>

                    {/* Comment */}
                    {rev.comment ? (
                      <Text style={styles.reviewComment}>{rev.comment}</Text>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.noReviewsBox}>
              <Ionicons name="chatbox-outline" size={32} color="#CBD5E1" />
              <Text style={styles.noReviewsTitle}>No reviews yet</Text>
              <Text style={styles.noReviewsSubtitle}>
                Be the first to share your experience with this property!
              </Text>
              {eligibilityData?.eligible && (
                <TouchableOpacity
                  onPress={() => setRateModal(true)}
                  activeOpacity={0.85}
                  style={styles.firstReviewBtn}
                >
                  <Text style={styles.firstReviewBtnText}>Write a Review</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <Header onMenuPress={() => setMenuOpen(true)} />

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

        {/* 2. Hotel Image Gallery Slider */}
        <View style={styles.carouselContainer}>
          {activeImageUrl ? (
            <Image
              source={{ uri: activeImageUrl }}
              style={styles.carouselImage}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.placeholderBox}>
              <Ionicons name="image-outline" size={42} color="#94A3B8" />
              <Text style={styles.placeholderText}>NA</Text>
            </View>
          )}

          {galleryImages.length > 1 && (
            <>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handlePrevImage}
                style={styles.arrowBtnLeft}
                hitSlop={8}
              >
                <Feather name="chevron-left" size={20} color="#C2410C" />
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleNextImage}
                style={styles.arrowBtnRight}
                hitSlop={8}
              >
                <Feather name="chevron-right" size={20} color="#C2410C" />
              </TouchableOpacity>
            </>
          )}

          {isHotelDetailsLoading && !activeHotel && (
            <View style={styles.imageLoadingOverlay}>
              <ActivityIndicator size="small" color="#fff" />
            </View>
          )}
        </View>

        {/* 3. Hotel Info */}
        <View style={styles.hotelInfoSection}>
          <Text style={styles.hostText}>Hosted by {hostName}</Text>
          <Text style={styles.hotelTitleText}>
            {cityName && !hotelTitle.includes(cityName)
              ? `${hotelTitle}, ${cityName}`
              : hotelTitle}
          </Text>

          <View style={styles.checkInOutRow}>
            <Ionicons
              name="calendar-outline"
              size={15}
              color={C.primary}
              style={{ marginRight: 6 }}
            />
            <Text style={styles.checkInOutText}>
              <Text style={styles.boldLabel}>Check In : </Text>
              {checkInFormatted}
              {' | '}
              <Text style={styles.boldLabel}>Check Out : </Text>
              {checkOutFormatted}
            </Text>
          </View>

          <Text style={styles.hotelDescText}>{hotelDescription}</Text>
        </View>

        {/* 4. Room Card OR "No room available" Card */}
        {lowestRoomDetails.hasRooms ? (
          <View style={styles.roomCard}>
            <View style={styles.roomCardHeader}>
              <Text style={styles.roomTitle}>{lowestRoomDetails.title}</Text>
              <Text style={styles.fitsText}>{lowestRoomDetails.fits}</Text>
            </View>

            {/* 2-column specs */}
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
                lowestRoomDetails.price == null && styles.disabledBtn,
              ]}
            >
              <Text style={styles.bookNowBtnText}>
                {lowestRoomDetails.price != null ? 'BOOK NOW' : 'No Rooms Available'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.noRoomCard}>
            <View style={styles.noRoomIconCircle}>
              <Feather name="alert-circle" size={26} color="#EA580C" />
            </View>
            <Text style={styles.noRoomTitle}>No room available</Text>
            <Text style={styles.noRoomSub}>
              Currently there are no rooms available for this property. Please check other dates or explore nearby stays.
            </Text>
          </View>
        )}

        {/* 5. What this place offers */}
        <View style={styles.offersSection}>
          <Text style={styles.offersHeading}>What this place offers</Text>

          {amenities.length > 0 ? (
            <>
              <View style={styles.amenitiesGrid}>
                {displayedAmenities.map((amenity, idx) => (
                  <View key={idx} style={styles.amenityItem}>
                    <Feather
                      name="check"
                      size={14}
                      color="#16A34A"
                      style={{ marginRight: 8, marginTop: 2 }}
                    />
                    <Text style={styles.amenityText} numberOfLines={1}>
                      {amenity}
                    </Text>
                  </View>
                ))}
              </View>

              {amenities.length > 6 && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setAmenitiesModalOpen(true)}
                  style={styles.showAllAmenitiesBtn}
                >
                  <Text style={styles.showAllAmenitiesBtnText}>
                    Show all {amenities.length} amenities
                  </Text>
                </TouchableOpacity>
              )}
            </>
          ) : (
            <Text style={styles.naText}>NA</Text>
          )}
        </View>

        {/* 6. Guest Reviews & Ratings Section */}
        {renderReviewsSection()}

        {/* Extra Bottom Spacing */}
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
          style={styles.nextBtn}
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
          <View style={styles.modalAmenitiesList}>
            {amenities.map((item, idx) => (
              <View key={idx} style={styles.modalAmenityRow}>
                <Feather
                  name="check"
                  size={16}
                  color="#16A34A"
                  style={{ marginRight: 10, marginTop: 2 }}
                />
                <Text style={styles.modalAmenityText}>{item}</Text>
              </View>
            ))}
          </View>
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

      {/* ───────── WRITE REVIEW MODAL ───────── */}
      <Modal
        visible={rateModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => {
          if (!isSubmittingReview) {
            setRateModal(false);
          }
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.reviewModalBox}>
              <View style={styles.reviewModalHeader}>
                <Text style={styles.reviewModalTitle}>Write a Review</Text>
                <TouchableOpacity
                  disabled={isSubmittingReview}
                  onPress={() => {
                    setRateModal(false);
                    setReviewRating(0);
                    setReviewComment('');
                  }}
                  style={styles.reviewModalCloseBtn}
                >
                  <Ionicons name="close" size={16} color="#1e2530" />
                </TouchableOpacity>
              </View>

              {/* Star Rating Selector */}
              <View style={styles.starPickerWrap}>
                <Text style={styles.starPickerLabel}>Select your rating</Text>
                <View style={styles.starPickerRow}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <TouchableOpacity
                      key={star}
                      disabled={isSubmittingReview}
                      onPress={() => setReviewRating(star)}
                      activeOpacity={0.7}
                      style={{ padding: 6 }}
                    >
                      <Ionicons
                        name={star <= reviewRating ? 'star' : 'star-outline'}
                        size={32}
                        color={star <= reviewRating ? '#F59E0B' : '#D1D5DB'}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
                {reviewRating > 0 && (
                  <Text style={styles.starRatingHint}>
                    {getRatingText(reviewRating)} ({reviewRating} / 5)
                  </Text>
                )}
              </View>

              {/* Comment Input */}
              <View style={{ marginBottom: 16 }}>
                <Text style={styles.commentInputLabel}>Your Feedback</Text>
                <TextInput
                  editable={!isSubmittingReview}
                  multiline
                  numberOfLines={4}
                  placeholder="Share your experience with this property..."
                  placeholderTextColor="#9ca3af"
                  value={reviewComment}
                  onChangeText={setReviewComment}
                  style={styles.commentTextInput}
                />
              </View>

              {/* Action Buttons */}
              <View style={styles.modalActionRow}>
                <TouchableOpacity
                  disabled={isSubmittingReview}
                  onPress={() => {
                    setRateModal(false);
                    setReviewRating(0);
                    setReviewComment('');
                  }}
                  style={styles.modalCancelBtn}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  disabled={isSubmittingReview || reviewRating === 0}
                  onPress={handleReviewSubmit}
                  style={[
                    styles.modalSubmitBtn,
                    (isSubmittingReview || reviewRating === 0) && { opacity: 0.5 },
                  ]}
                >
                  {isSubmittingReview ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.modalSubmitText}>Submit Review</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 24,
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

  // 2. Carousel
  carouselContainer: {
    position: 'relative',
    width: '100%',
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
    marginTop: 4,
  },
  carouselImage: {
    width: '100%',
    height: '100%',
  },
  placeholderBox: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  placeholderText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 6,
  },
  arrowBtnLeft: {
    position: 'absolute',
    left: 12,
    top: '50%',
    marginTop: -16,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
    elevation: 4,
  },
  arrowBtnRight: {
    position: 'absolute',
    right: 12,
    top: '50%',
    marginTop: -16,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
    elevation: 4,
  },
  imageLoadingOverlay: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 12,
    padding: 6,
  },

  // 3. Hotel Info Section
  hotelInfoSection: {
    marginTop: 14,
  },
  hostText: {
    color: '#EA580C',
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  hotelTitleText: {
    fontSize: 21,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 4,
    lineHeight: 27,
  },
  checkInOutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  checkInOutText: {
    fontSize: 12.5,
    color: '#64748B',
  },
  boldLabel: {
    fontWeight: '700',
    color: '#334155',
  },
  hotelDescText: {
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 18,
    marginTop: 10,
    textAlign: 'justify',
  },

  // 4. Room Card
  roomCard: {
    marginTop: 18,
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    ...shadow,
  },
  roomCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  roomTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#0F172A',
    flex: 1,
  },
  fitsText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
    marginLeft: 8,
  },
  specsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  specItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  specText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
    flexShrink: 1,
  },
  occupancyText: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 10,
  },
  priceDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  strikePrice: {
    fontSize: 12.5,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  mainPrice: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  priceMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  priceMetaLabel: {
    fontSize: 11,
    color: '#64748B',
  },
  priceMetaTax: {
    fontSize: 11,
    color: '#64748B',
  },
  bookNowBtn: {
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
  bookNowBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  disabledBtn: {
    backgroundColor: '#CBD5E1',
    shadowOpacity: 0,
    elevation: 0,
  },

  // 5. Offers Section
  offersSection: {
    marginTop: 24,
  },
  offersHeading: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 12,
  },
  amenitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 10,
  },
  amenityItem: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingRight: 8,
  },
  amenityText: {
    fontSize: 12.5,
    color: '#334155',
    flexShrink: 1,
  },
  showAllAmenitiesBtn: {
    backgroundColor: '#EA580C',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 14,
  },
  showAllAmenitiesBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  naText: {
    fontSize: 14,
    color: '#94A3B8',
    fontWeight: '600',
    marginTop: 4,
  },

  // "No room available" Card
  noRoomCard: {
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

  // Modal Amenities
  modalAmenitiesList: {
    gap: 12,
  },
  modalAmenityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 8,
  },
  modalAmenityText: {
    fontSize: 13.5,
    color: '#1E293B',
    flex: 1,
    lineHeight: 19,
  },

  // 6. Bottom Action Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 18,
    ...shadow,
  },
  cancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#EA580C',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    color: '#EA580C',
    fontSize: 15,
    fontWeight: '700',
  },
  nextBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#EA580C',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  nextBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },

  // 7. Reviews Section Styles
  reviewsContainer: {
    marginTop: 18,
    marginBottom: 8,
  },
  ratingCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 14,
    ...shadow,
  },
  sectionHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E2530',
  },
  ratingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 14,
  },
  ratingBadge: {
    backgroundColor: '#EA580C',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
    ...shadow,
  },
  ratingBadgeValue: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '900',
  },
  ratingBadgeStarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  ratingBadgeMax: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
    marginLeft: 2,
  },
  ratingCategoryText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#EA580C',
  },
  ratingSubText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94A3B8',
    marginTop: 2,
  },
  reviewDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginBottom: 12,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 3.5,
  },
  breakdownLabel: {
    width: 68,
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  breakdownBarTrack: {
    flex: 1,
    height: 7,
    backgroundColor: '#FFEDD5',
    borderRadius: 4,
    overflow: 'hidden',
    marginHorizontal: 8,
  },
  breakdownBarFill: {
    height: '100%',
    backgroundColor: '#EA580C',
    borderRadius: 4,
  },
  breakdownPercent: {
    width: 34,
    textAlign: 'right',
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  guestReviewsCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...shadow,
  },
  guestReviewsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  writeReviewBtn: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  writeReviewBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#EA580C',
  },
  reviewItem: {
    paddingVertical: 12,
  },
  reviewItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  reviewerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  reviewerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewerAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  reviewerAvatarText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#EA580C',
  },
  reviewerName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E2530',
  },
  reviewDate: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#94A3B8',
  },
  reviewStarsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    marginLeft: 36,
  },
  reviewComment: {
    fontSize: 12.5,
    fontWeight: '500',
    color: '#475569',
    marginLeft: 36,
    lineHeight: 18,
  },
  noReviewsBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  noReviewsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
    marginTop: 8,
  },
  noReviewsSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  firstReviewBtn: {
    marginTop: 14,
    backgroundColor: '#EA580C',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 12,
  },
  firstReviewBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },

  // 8. Write Review Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  reviewModalBox: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 22,
    width: '100%',
    maxWidth: 400,
    ...shadow,
    elevation: 8,
  },
  reviewModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  reviewModalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E2530',
  },
  reviewModalCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  starPickerWrap: {
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: 12,
  },
  starPickerLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 8,
  },
  starPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  starRatingHint: {
    fontSize: 12,
    fontWeight: '800',
    color: '#EA580C',
    marginTop: 6,
  },
  commentInputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
  },
  commentTextInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    color: '#1E2530',
    height: 96,
    textAlignVertical: 'top',
  },
  modalActionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modalCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
  },
  modalCancelText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '700',
  },
  modalSubmitBtn: {
    flex: 1.5,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EA580C',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#EA580C',
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  modalSubmitText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
});
