import React from 'react';
import {
  ActivityIndicator,
  Keyboard,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  InputField,
  PickerField,
  Suggestions,
} from '../../components/FieldComponents';
import { fmtDate } from '../../components/helpers';
import { C, shadow } from '../../components/theme';
import { formatInrDecimal } from './packageUtils';

interface PackageTopSectionProps {
  destination: string;
  onChangeDestination: (v: string) => void;
  focused: boolean;
  onFocusChange: (f: boolean) => void;
  cityList: string[];
  checkIn: Date;
  checkOut: Date;
  onOpenCalendar: () => void;
  guests: number;
  onOpenStepper: () => void;
  onSearch: () => void;
  packageTitle: string;
  durationText: string;
  strikePrice: number;
  basePrice: number;
  isLoading?: boolean;
  errorText?: string | null;
  onDownloadItinerary: () => void;
  onBookOnline: () => void;
  onEnquiry: () => void;
}

export const PackageTopSection = ({
  destination,
  onChangeDestination,
  focused,
  onFocusChange,
  cityList,
  checkIn,
  checkOut,
  onOpenCalendar,
  guests,
  onOpenStepper,
  onSearch,
  packageTitle,
  durationText,
  strikePrice,
  basePrice,
  isLoading,
  errorText,
  onDownloadItinerary,
  onBookOnline,
  onEnquiry,
}: PackageTopSectionProps) => {
  return (
    <>
      {/* 1. Top Search Card */}
      <View style={styles.searchCard}>
        <InputField
          icon="search-outline"
          label="Where"
          placeholder="Search destination"
          value={destination}
          onChangeText={onChangeDestination}
          onFocus={() => onFocusChange(true)}
          onBlur={() => setTimeout(() => onFocusChange(false), 250)}
        />

        {focused && (
          <Suggestions
            query={destination}
            suggestions={cityList}
            onPick={p => {
              onChangeDestination(p);
              onFocusChange(false);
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
            onPress={onOpenCalendar}
          />
          <PickerField
            style={{ flex: 1, opacity: 0.75 }}
            icon="calendar-outline"
            label="Check out"
            value={fmtDate(checkOut)}
          />
        </View>

        <PickerField
          icon="people-outline"
          label="Travellers"
          value={`${guests} ${guests === 1 ? 'Guest' : 'Guests'}`}
          onPress={onOpenStepper}
        />

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onSearch}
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

      {/* 2. Journey Title & Duration */}
      <View style={styles.titleSection}>
        <Text style={styles.overline}>YOUR NEXT JOURNEY</Text>
        <Text style={styles.packageTitle}>{packageTitle}</Text>
        <View style={styles.durationRow}>
          <Ionicons name="calendar-outline" size={14} color={C.primary} />
          <Text style={styles.durationText}>{durationText}</Text>
        </View>
      </View>

      {/* 3. Download Itinerary Button */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onDownloadItinerary}
        style={styles.downloadBtn}
      >
        <Feather name="download" size={16} color={C.primary} />
        <Text style={styles.downloadBtnText}>Download Itinerary</Text>
      </TouchableOpacity>

      {/* 4. Price & Booking Card */}
      <View style={styles.priceCard}>
        {strikePrice > 0 ? (
          <Text style={styles.strikePrice}>
            {formatInrDecimal(strikePrice)}
          </Text>
        ) : null}

        <View style={styles.mainPriceRow}>
          <Text style={styles.mainPrice}>{formatInrDecimal(basePrice)}</Text>
          <Text style={styles.perPerson}>per person*</Text>
          {isLoading ? (
            <ActivityIndicator
              size="small"
              color={C.primary}
              style={{ marginLeft: 8 }}
            />
          ) : null}
        </View>

        <Text style={styles.taxNote}>
          {errorText ? errorText : 'Excluding applicable taxes'}
        </Text>

        <View style={styles.cardDivider} />

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onBookOnline}
          style={styles.bookBtn}
        >
          <Feather
            name="arrow-right"
            size={16}
            color="#fff"
            style={{ marginRight: 8 }}
          />
          <Text style={styles.bookBtnText}>Book Online</Text>
        </TouchableOpacity>

        <Text style={styles.askPrompt}>Or want to ask something?</Text>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onEnquiry}
          style={styles.enquiryBtn}
        >
          <Feather
            name="message-circle"
            size={16}
            color={C.primary}
            style={{ marginRight: 8 }}
          />
          <Text style={styles.enquiryBtnText}>Enquiry</Text>
        </TouchableOpacity>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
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
    gap: 12,
  },
  searchBtn: {
    height: 50,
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
  titleSection: {
    marginTop: 22,
    paddingHorizontal: 2,
  },
  overline: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.1,
    color: C.primary,
    textTransform: 'uppercase',
  },
  packageTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: C.text,
    marginTop: 4,
    lineHeight: 28,
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  durationText: {
    fontSize: 13,
    color: C.muted,
    marginLeft: 6,
  },
  downloadBtn: {
    marginTop: 16,
    height: 50,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  downloadBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: C.primary,
    marginLeft: 8,
  },
  priceCard: {
    marginTop: 16,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    ...shadow,
  },
  strikePrice: {
    fontSize: 13.5,
    color: C.muted,
    textDecorationLine: 'line-through',
  },
  mainPriceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 2,
    flexWrap: 'wrap',
  },
  mainPrice: {
    fontSize: 28,
    fontWeight: '800',
    color: C.primary,
  },
  perPerson: {
    fontSize: 12.5,
    color: C.muted,
    marginLeft: 8,
  },
  taxNote: {
    fontSize: 12,
    color: C.muted,
    marginTop: 4,
  },
  cardDivider: {
    height: 1,
    backgroundColor: C.borderSoft,
    marginVertical: 16,
  },
  bookBtn: {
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
  bookBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  askPrompt: {
    fontSize: 12.5,
    color: C.muted,
    marginTop: 16,
    marginBottom: 10,
  },
  enquiryBtn: {
    height: 46,
    borderRadius: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  enquiryBtnText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: C.primary,
  },
});

