// @ts-nocheck
import React, { useMemo, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { C } from './theme';

interface DobCalendarPickerProps {
  visible: boolean;
  value?: string; // "YYYY-MM-DD"
  maxDate?: Date;
  onSelect: (dateStr: string) => void;
  onClose: () => void;
  title?: string;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEK_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const getAgeFromBirthDate = (birthDateString: string): number | string => {
  if (!birthDateString) return '';
  const today = new Date();
  const birthDate = new Date(birthDateString);
  if (isNaN(birthDate.getTime())) return '';
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age >= 0 ? age : 0;
};

export const formatDisplayDate = (dateStr: string): string => {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      // If YYYY-MM-DD -> DD-MM-YYYY
      if (parts[0].length === 4) {
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
      }
      return dateStr;
    }
  } catch (e) {}
  return dateStr;
};

export default function DobCalendarPicker({
  visible,
  value,
  maxDate = new Date(),
  onSelect,
  onClose,
  title = 'Select Date of Birth',
}: DobCalendarPickerProps) {
  // Parse initial selected date or default to a sensible adult age (e.g., 25 years ago)
  const initialDate = useMemo(() => {
    if (value) {
      const d = new Date(value);
      if (!isNaN(d.getTime())) return d;
    }
    const def = new Date();
    def.setFullYear(def.getFullYear() - 25);
    return def;
  }, [value]);

  const [selectedYear, setSelectedYear] = useState<number>(initialDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(initialDate.getMonth());
  const [selectedDay, setSelectedDay] = useState<number>(initialDate.getDate());

  // View modes: 'calendar' | 'year' | 'month'
  const [viewMode, setViewMode] = useState<'calendar' | 'year' | 'month'>('calendar');

  // Reset view when modal opens
  React.useEffect(() => {
    if (visible) {
      let d = initialDate;
      if (value) {
        const parsed = new Date(value);
        if (!isNaN(parsed.getTime())) d = parsed;
      }
      setSelectedYear(d.getFullYear());
      setSelectedMonth(d.getMonth());
      setSelectedDay(d.getDate());
      setViewMode('calendar');
    }
  }, [visible, value, initialDate]);

  // Generate Year list from 1940 to current year
  const yearsList = useMemo(() => {
    const currentYear = maxDate.getFullYear();
    const list: number[] = [];
    for (let y = currentYear; y >= 1940; y--) {
      list.push(y);
    }
    return list;
  }, [maxDate]);

  // Number of days in selected month and year
  const daysInMonth = useMemo(() => {
    return new Date(selectedYear, selectedMonth + 1, 0).getDate();
  }, [selectedYear, selectedMonth]);

  // Starting day index of month (0 = Sun)
  const startDayOffset = useMemo(() => {
    return new Date(selectedYear, selectedMonth, 1).getDay();
  }, [selectedYear, selectedMonth]);

  // Navigate month
  const prevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedYear(y => y - 1);
      setSelectedMonth(11);
    } else {
      setSelectedMonth(m => m - 1);
    }
  };

  const nextMonth = () => {
    const isCurrentYear = selectedYear === maxDate.getFullYear();
    if (isCurrentYear && selectedMonth >= maxDate.getMonth()) return;
    if (selectedMonth === 11) {
      setSelectedYear(y => y + 1);
      setSelectedMonth(0);
    } else {
      setSelectedMonth(m => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    const checkDate = new Date(selectedYear, selectedMonth, day);
    if (checkDate.getTime() > maxDate.getTime()) return;
    setSelectedDay(day);
  };

  const handleConfirm = () => {
    const m = String(selectedMonth + 1).padStart(2, '0');
    const d = String(Math.min(selectedDay, daysInMonth)).padStart(2, '0');
    const formattedDate = `${selectedYear}-${m}-${d}`;
    onSelect(formattedDate);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.selectedDisplay}>
                {selectedDay} {MONTH_NAMES[selectedMonth]} {selectedYear}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={10}>
              <Ionicons name="close" size={20} color="#666" />
            </TouchableOpacity>
          </View>

          {/* Quick Selectors (Month & Year) */}
          <View style={styles.selectorBar}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.selectorPill,
                viewMode === 'month' && styles.selectorPillActive,
              ]}
              onPress={() =>
                setViewMode(m => (m === 'month' ? 'calendar' : 'month'))
              }
            >
              <Text
                style={[
                  styles.selectorPillText,
                  viewMode === 'month' && styles.selectorPillTextActive,
                ]}
              >
                {MONTH_NAMES[selectedMonth]}
              </Text>
              <Feather
                name={viewMode === 'month' ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={viewMode === 'month' ? '#fff' : '#4b5563'}
              />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.selectorPill,
                viewMode === 'year' && styles.selectorPillActive,
              ]}
              onPress={() =>
                setViewMode(m => (m === 'year' ? 'calendar' : 'year'))
              }
            >
              <Text
                style={[
                  styles.selectorPillText,
                  viewMode === 'year' && styles.selectorPillTextActive,
                ]}
              >
                {selectedYear}
              </Text>
              <Feather
                name={viewMode === 'year' ? 'chevron-up' : 'chevron-down'}
                size={14}
                color={viewMode === 'year' ? '#fff' : '#4b5563'}
              />
            </TouchableOpacity>
          </View>

          {/* View: Year Grid */}
          {viewMode === 'year' && (
            <ScrollView style={styles.yearScroll} showsVerticalScrollIndicator={true}>
              <View style={styles.yearGrid}>
                {yearsList.map(y => {
                  const isSel = y === selectedYear;
                  return (
                    <TouchableOpacity
                      key={y}
                      style={[styles.yearItem, isSel && styles.yearItemActive]}
                      onPress={() => {
                        setSelectedYear(y);
                        setViewMode('calendar');
                      }}
                    >
                      <Text
                        style={[
                          styles.yearItemText,
                          isSel && styles.yearItemTextActive,
                        ]}
                      >
                        {y}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          )}

          {/* View: Month Grid */}
          {viewMode === 'month' && (
            <View style={styles.monthGrid}>
              {MONTH_NAMES.map((mName, mIdx) => {
                const isSel = mIdx === selectedMonth;
                const isFuture =
                  selectedYear === maxDate.getFullYear() &&
                  mIdx > maxDate.getMonth();
                return (
                  <TouchableOpacity
                    key={mName}
                    disabled={isFuture}
                    style={[
                      styles.monthItem,
                      isSel && styles.monthItemActive,
                      isFuture && styles.disabledItem,
                    ]}
                    onPress={() => {
                      setSelectedMonth(mIdx);
                      setViewMode('calendar');
                    }}
                  >
                    <Text
                      style={[
                        styles.monthItemText,
                        isSel && styles.monthItemTextActive,
                        isFuture && styles.disabledItemText,
                      ]}
                    >
                      {mName.slice(0, 3)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* View: Calendar (Day Grid) */}
          {viewMode === 'calendar' && (
            <View style={styles.calendarContainer}>
              {/* Month navigation arrows */}
              <View style={styles.navRow}>
                <TouchableOpacity onPress={prevMonth} style={styles.navArrowBtn}>
                  <Ionicons name="chevron-back" size={18} color="#374151" />
                </TouchableOpacity>
                <Text style={styles.monthNavTitle}>
                  {MONTH_NAMES[selectedMonth]} {selectedYear}
                </Text>
                <TouchableOpacity
                  onPress={nextMonth}
                  style={[
                    styles.navArrowBtn,
                    selectedYear === maxDate.getFullYear() &&
                      selectedMonth >= maxDate.getMonth() && { opacity: 0.3 },
                  ]}
                  disabled={
                    selectedYear === maxDate.getFullYear() &&
                    selectedMonth >= maxDate.getMonth()
                  }
                >
                  <Ionicons name="chevron-forward" size={18} color="#374151" />
                </TouchableOpacity>
              </View>

              {/* Day of Week Row */}
              <View style={styles.weekRow}>
                {WEEK_DAYS.map(w => (
                  <Text key={w} style={styles.weekDayText}>
                    {w}
                  </Text>
                ))}
              </View>

              {/* Days Matrix */}
              <View style={styles.daysGrid}>
                {/* Empty cells for offset */}
                {Array.from({ length: startDayOffset }).map((_, idx) => (
                  <View key={`offset-${idx}`} style={styles.dayCell} />
                ))}

                {/* Day numbers */}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const d = idx + 1;
                  const isSel = d === selectedDay;
                  const isFuture =
                    new Date(selectedYear, selectedMonth, d).getTime() >
                    maxDate.getTime();

                  return (
                    <TouchableOpacity
                      key={`day-${d}`}
                      disabled={isFuture}
                      onPress={() => handleSelectDay(d)}
                      style={[
                        styles.dayCell,
                        isSel && styles.dayCellActive,
                        isFuture && styles.disabledDayCell,
                      ]}
                    >
                      <Text
                        style={[
                          styles.dayText,
                          isSel && styles.dayTextActive,
                          isFuture && styles.disabledDayText,
                        ]}
                      >
                        {d}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Action Buttons */}
          <View style={styles.footer}>
            <TouchableOpacity onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleConfirm} style={styles.confirmBtn}>
              <Text style={styles.confirmBtnText}>Confirm Date</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    paddingBottom: 12,
  },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  selectedDisplay: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  selectorBar: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
    marginBottom: 10,
  },
  selectorPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
  },
  selectorPillActive: {
    backgroundColor: '#ea580c',
  },
  selectorPillText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  selectorPillTextActive: {
    color: '#fff',
  },
  calendarContainer: {
    marginTop: 4,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 8,
    paddingHorizontal: 4,
  },
  navArrowBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  monthNavTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1f2937',
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    marginBottom: 4,
  },
  weekDayText: {
    width: 36,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#9ca3af',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    width: 252, // 36 * 7
    alignSelf: 'center',
  },
  dayCell: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
    borderRadius: 18,
  },
  dayCellActive: {
    backgroundColor: '#ea580c',
  },
  dayText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1f2937',
  },
  dayTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  disabledDayCell: {
    opacity: 0.25,
  },
  disabledDayText: {
    color: '#9ca3af',
  },
  yearScroll: {
    maxHeight: 230,
    marginTop: 6,
  },
  yearGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    paddingVertical: 8,
  },
  yearItem: {
    width: '30%',
    paddingVertical: 10,
    backgroundColor: '#f9fafb',
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  yearItemActive: {
    backgroundColor: '#ea580c',
    borderColor: '#ea580c',
  },
  yearItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  yearItemTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    paddingVertical: 14,
  },
  monthItem: {
    width: '30%',
    paddingVertical: 12,
    backgroundColor: '#f9fafb',
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  monthItemActive: {
    backgroundColor: '#ea580c',
    borderColor: '#ea580c',
  },
  monthItemText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  monthItemTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  disabledItem: {
    opacity: 0.3,
  },
  disabledItemText: {
    color: '#9ca3af',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 18,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  cancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  confirmBtn: {
    backgroundColor: '#ea580c',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
  },
});

