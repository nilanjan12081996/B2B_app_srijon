import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { DEFAULT_HOTEL_ROOM } from '../components/helpers';
import { C, shadow } from '../components/theme';
import { HotelRoomConfig } from '../components/types';

interface PaxSheetProps {
  visible: boolean;
  rooms?: HotelRoomConfig[];
  onApply: (rooms: HotelRoomConfig[], totalGuests: number) => void;
  onClose: () => void;
}

export const formatRoomGuestsSummary = (room: HotelRoomConfig): string => {
  const result: string[] = [];
  if (room.adults > 0) {
    result.push(`${room.adults} Adult${room.adults > 1 ? 's' : ''}`);
  }
  if (room.children > 0) {
    result.push(`${room.children} Child${room.children > 1 ? 'ren' : ''}`);
  }
  if (room.infants > 0) {
    result.push(`${room.infants} Infant${room.infants > 1 ? 's' : ''}`);
  }
  if (room.pets > 0) {
    result.push(`${room.pets} Pet${room.pets > 1 ? 's' : ''}`);
  }
  return result.length > 0 ? result.join(', ') : '0 Guests';
};

export const PaxSheet: React.FC<PaxSheetProps> = ({
  visible,
  rooms,
  onApply,
  onClose,
}) => {
  const { height } = useWindowDimensions();

  const [localRooms, setLocalRooms] = useState<HotelRoomConfig[]>(() =>
    rooms && rooms.length > 0 ? rooms : [{ ...DEFAULT_HOTEL_ROOM }]
  );
  const [activeRoom, setActiveRoom] = useState<number>(0);

  useEffect(() => {
    if (visible) {
      setLocalRooms(
        rooms && rooms.length > 0
          ? rooms.map(r => ({ ...r }))
          : [{ ...DEFAULT_HOTEL_ROOM }]
      );
      setActiveRoom(0);
    }
  }, [visible, rooms]);

  const currentRoom = localRooms[activeRoom] || localRooms[0] || DEFAULT_HOTEL_ROOM;

  const totalGuests = useMemo(() => {
    return localRooms.reduce(
      (sum, r) => sum + (r.adults || 0) + (r.children || 0) + (r.infants || 0) + (r.pets || 0),
      0
    );
  }, [localRooms]);

  const updateCount = useCallback(
    (key: keyof Omit<HotelRoomConfig, 'childAge'>, type: 'inc' | 'dec') => {
      setLocalRooms(prev => {
        const next = prev.map(r => ({ ...r }));
        const cur = next[activeRoom];
        if (!cur) return prev;

        const totalPeople = (cur.adults || 0) + (cur.children || 0) + (cur.infants || 0);

        if (type === 'inc') {
          // Rule 1: Max 2 adults in a room
          if (key === 'adults' && cur.adults >= 2) return prev;
          // Rule 2: Max 4 people overall (adults + children + infants) in a room
          if (key !== 'pets' && totalPeople >= 4) return prev;
          // Rule 3: Max pets e.g. 3
          if (key === 'pets' && cur.pets >= 3) return prev;

          cur[key] = (cur[key] || 0) + 1;
        } else {
          // Decrement
          if (key === 'adults') {
            // Minimum 1 adult per room
            cur.adults = Math.max(1, cur.adults - 1);
          } else {
            cur[key] = Math.max(0, (cur[key] || 0) - 1);
            if (key === 'children' && cur.children === 0) {
              cur.childAge = null;
            }
          }
        }
        return next;
      });
    },
    [activeRoom]
  );

  const selectChildAge = useCallback(
    (age: number) => {
      setLocalRooms(prev => {
        const next = prev.map(r => ({ ...r }));
        if (next[activeRoom]) {
          next[activeRoom].childAge = age;
        }
        return next;
      });
    },
    [activeRoom]
  );

  const addRoom = useCallback(() => {
    if (localRooms.length >= 8) return;
    setLocalRooms(prev => [...prev, { ...DEFAULT_HOTEL_ROOM }]);
    setActiveRoom(localRooms.length);
  }, [localRooms.length]);

  const removeRoom = useCallback(
    (index: number) => {
      if (localRooms.length <= 1) return;
      setLocalRooms(prev => {
        const next = prev.filter((_, i) => i !== index);
        return next;
      });
      setActiveRoom(0);
    },
    [localRooms.length]
  );

  const handleApply = useCallback(() => {
    onApply(localRooms, totalGuests);
    onClose();
  }, [localRooms, totalGuests, onApply, onClose]);

  if (!visible) return null;

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View style={[styles.dialogCard, { maxHeight: height * 0.88 }]}>
          {/* Header */}
          <View style={styles.dialogHeader}>
            <Text style={styles.dialogTitle}>Select Guests & Rooms</Text>
            <TouchableOpacity
              onPress={onClose}
              hitSlop={8}
              style={styles.closeBtn}
            >
              <Feather name="x" size={18} color={C.text} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollBody}
          >
            {/* Rooms Selector List */}
            <View style={styles.roomsList}>
              {localRooms.map((room, i) => {
                const isActive = i === activeRoom;
                return (
                  <TouchableOpacity
                    key={i}
                    activeOpacity={0.8}
                    onPress={() => setActiveRoom(i)}
                    style={[
                      styles.roomCard,
                      isActive && styles.roomCardActive,
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={styles.roomRowTitle}>
                        <Text
                          style={[
                            styles.roomTitleText,
                            isActive && styles.roomTitleTextActive,
                          ]}
                        >
                          ROOM {i + 1}
                        </Text>
                        {isActive && (
                          <View style={styles.activeBadge}>
                            <Text style={styles.activeBadgeText}>Editing</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.roomSubText}>
                        {formatRoomGuestsSummary(room)}
                      </Text>
                    </View>

                    <View style={styles.roomActionRow}>
                      <TouchableOpacity
                        onPress={() => setActiveRoom(i)}
                        hitSlop={6}
                        style={styles.actionIconBtn}
                      >
                        <Feather name="edit-2" size={15} color="#16a34a" />
                      </TouchableOpacity>

                      {localRooms.length > 1 && (
                        <TouchableOpacity
                          onPress={() => removeRoom(i)}
                          hitSlop={6}
                          style={[styles.actionIconBtn, { marginLeft: 8 }]}
                        >
                          <Feather name="trash-2" size={15} color="#ef4444" />
                        </TouchableOpacity>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Divider */}
            <View style={styles.divider} />

            {/* Rule description */}
            <View style={styles.infoBanner}>
              <Feather name="info" size={14} color="#EA580C" style={{ marginRight: 6 }} />
              <Text style={styles.ruleText}>
                Maximum 2 adults and 4 people overall are allowed in a room
              </Text>
            </View>

            {/* Stepper Counters for Active Room */}
            <View style={styles.counterList}>
              {/* Adults */}
              <View style={styles.counterRow}>
                <View>
                  <Text style={styles.counterLabel}>Adults</Text>
                  <Text style={styles.counterSub}>Ages 12+</Text>
                </View>
                <View style={styles.stepperGroup}>
                  <TouchableOpacity
                    onPress={() => updateCount('adults', 'dec')}
                    disabled={currentRoom.adults <= 1}
                    style={[
                      styles.stepBtn,
                      currentRoom.adults <= 1 && styles.stepBtnDisabled,
                    ]}
                  >
                    <Feather
                      name="minus"
                      size={15}
                      color={currentRoom.adults <= 1 ? '#94a3b8' : '#334155'}
                    />
                  </TouchableOpacity>
                  <Text style={styles.stepNum}>{currentRoom.adults}</Text>
                  <TouchableOpacity
                    onPress={() => updateCount('adults', 'inc')}
                    disabled={
                      currentRoom.adults >= 2 ||
                      currentRoom.adults + currentRoom.children + currentRoom.infants >= 4
                    }
                    style={[
                      styles.stepBtn,
                      (currentRoom.adults >= 2 ||
                        currentRoom.adults + currentRoom.children + currentRoom.infants >= 4) &&
                        styles.stepBtnDisabled,
                    ]}
                  >
                    <Feather
                      name="plus"
                      size={15}
                      color={
                        currentRoom.adults >= 2 ||
                        currentRoom.adults + currentRoom.children + currentRoom.infants >= 4
                          ? '#94a3b8'
                          : '#334155'
                      }
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Children */}
              <View style={styles.counterRow}>
                <View>
                  <Text style={styles.counterLabel}>Children</Text>
                  <Text style={styles.counterSub}>Ages 2–11</Text>
                </View>
                <View style={styles.stepperGroup}>
                  <TouchableOpacity
                    onPress={() => updateCount('children', 'dec')}
                    disabled={currentRoom.children <= 0}
                    style={[
                      styles.stepBtn,
                      currentRoom.children <= 0 && styles.stepBtnDisabled,
                    ]}
                  >
                    <Feather
                      name="minus"
                      size={15}
                      color={currentRoom.children <= 0 ? '#94a3b8' : '#334155'}
                    />
                  </TouchableOpacity>
                  <Text style={styles.stepNum}>{currentRoom.children}</Text>
                  <TouchableOpacity
                    onPress={() => updateCount('children', 'inc')}
                    disabled={
                      currentRoom.adults + currentRoom.children + currentRoom.infants >= 4
                    }
                    style={[
                      styles.stepBtn,
                      currentRoom.adults + currentRoom.children + currentRoom.infants >= 4 &&
                        styles.stepBtnDisabled,
                    ]}
                  >
                    <Feather
                      name="plus"
                      size={15}
                      color={
                        currentRoom.adults + currentRoom.children + currentRoom.infants >= 4
                          ? '#94a3b8'
                          : '#334155'
                      }
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Infants */}
              <View style={styles.counterRow}>
                <View>
                  <Text style={styles.counterLabel}>Infants</Text>
                  <Text style={styles.counterSub}>Under 2 years</Text>
                </View>
                <View style={styles.stepperGroup}>
                  <TouchableOpacity
                    onPress={() => updateCount('infants', 'dec')}
                    disabled={currentRoom.infants <= 0}
                    style={[
                      styles.stepBtn,
                      currentRoom.infants <= 0 && styles.stepBtnDisabled,
                    ]}
                  >
                    <Feather
                      name="minus"
                      size={15}
                      color={currentRoom.infants <= 0 ? '#94a3b8' : '#334155'}
                    />
                  </TouchableOpacity>
                  <Text style={styles.stepNum}>{currentRoom.infants}</Text>
                  <TouchableOpacity
                    onPress={() => updateCount('infants', 'inc')}
                    disabled={
                      currentRoom.adults + currentRoom.children + currentRoom.infants >= 4
                    }
                    style={[
                      styles.stepBtn,
                      currentRoom.adults + currentRoom.children + currentRoom.infants >= 4 &&
                        styles.stepBtnDisabled,
                    ]}
                  >
                    <Feather
                      name="plus"
                      size={15}
                      color={
                        currentRoom.adults + currentRoom.children + currentRoom.infants >= 4
                          ? '#94a3b8'
                          : '#334155'
                      }
                    />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Pets */}
              <View style={styles.counterRow}>
                <View>
                  <Text style={styles.counterLabel}>Pets</Text>
                  <Text style={styles.counterSub}>Service animals / pets</Text>
                </View>
                <View style={styles.stepperGroup}>
                  <TouchableOpacity
                    onPress={() => updateCount('pets', 'dec')}
                    disabled={currentRoom.pets <= 0}
                    style={[
                      styles.stepBtn,
                      currentRoom.pets <= 0 && styles.stepBtnDisabled,
                    ]}
                  >
                    <Feather
                      name="minus"
                      size={15}
                      color={currentRoom.pets <= 0 ? '#94a3b8' : '#334155'}
                    />
                  </TouchableOpacity>
                  <Text style={styles.stepNum}>{currentRoom.pets}</Text>
                  <TouchableOpacity
                    onPress={() => updateCount('pets', 'inc')}
                    disabled={currentRoom.pets >= 3}
                    style={[
                      styles.stepBtn,
                      currentRoom.pets >= 3 && styles.stepBtnDisabled,
                    ]}
                  >
                    <Feather
                      name="plus"
                      size={15}
                      color={currentRoom.pets >= 3 ? '#94a3b8' : '#334155'}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Child Age Needed Grid */}
            {currentRoom.children > 0 && (
              <View style={styles.childAgeSection}>
                <Text style={styles.childAgeHeading}>Child Age Needed</Text>
                <View style={styles.ageGrid}>
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(age => {
                    const isSelected = currentRoom.childAge === age;
                    return (
                      <TouchableOpacity
                        key={age}
                        onPress={() => selectChildAge(age)}
                        style={[
                          styles.ageBtn,
                          isSelected && styles.ageBtnActive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.ageBtnText,
                            isSelected && styles.ageBtnTextActive,
                          ]}
                        >
                          {age}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}
          </ScrollView>

          {/* Dialog Footer Actions */}
          <View style={styles.footerRow}>
            <TouchableOpacity
              onPress={addRoom}
              activeOpacity={0.75}
              disabled={localRooms.length >= 8}
              style={[
                styles.addRoomBtn,
                localRooms.length >= 8 && { opacity: 0.5 },
              ]}
            >
              <Feather name="plus" size={14} color="#2563EB" style={{ marginRight: 4 }} />
              <Text style={styles.addRoomText}>ADD ANOTHER ROOM</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleApply}
              activeOpacity={0.85}
              style={styles.applyBtn}
            >
              <Text style={styles.applyBtnText}>APPLY</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    ...shadow,
  },
  dialogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  dialogTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  roomsList: {
    gap: 8,
  },
  roomCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  roomCardActive: {
    borderColor: '#FB923C',
    backgroundColor: '#FFF7ED',
  },
  roomRowTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  roomTitleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    letterSpacing: 0.4,
  },
  roomTitleTextActive: {
    color: '#C2410C',
  },
  activeBadge: {
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  activeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#C2410C',
    textTransform: 'uppercase',
  },
  roomSubText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  roomActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionIconBtn: {
    padding: 6,
    borderRadius: 6,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 14,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 14,
  },
  ruleText: {
    flex: 1,
    fontSize: 12,
    color: '#9A3412',
    lineHeight: 16,
  },
  counterList: {
    gap: 12,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  counterLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  counterSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  stepperGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: {
    borderColor: '#E2E8F0',
    backgroundColor: '#F1F5F9',
    opacity: 0.6,
  },
  stepNum: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    minWidth: 22,
    textAlign: 'center',
  },
  childAgeSection: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  childAgeHeading: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 8,
  },
  ageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  ageBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ageBtnActive: {
    backgroundColor: '#EA580C',
    borderColor: '#EA580C',
  },
  ageBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  ageBtnTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FAFAFA',
  },
  addRoomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  addRoomText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
    letterSpacing: 0.3,
  },
  applyBtn: {
    backgroundColor: '#EA580C',
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 8,
    elevation: 1,
  },
  applyBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
});

