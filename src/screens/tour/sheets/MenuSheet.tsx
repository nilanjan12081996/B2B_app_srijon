import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDispatch } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { performLogout } from '../../../slice/authSlice';
import { navigate as rootNavigate } from '../../../utils/navigationRef';
import { BottomSheet } from '../components/FieldComponents';
import { C } from '../components/theme';

export const MenuSheet = ({
  visible,
  favCount = 0,
  onClose,
  onSaved,
  onProfile,
  onUtility,
  onLogout,
  navigation,
}: {
  visible: boolean;
  favCount?: number;
  onClose: () => void;
  onSaved?: () => void;
  onProfile?: () => void;
  onUtility?: () => void;
  onLogout?: () => void;
  navigation?: any;
}) => {
  const dispatch = useDispatch();

  let hookNav: any = null;
  try {
    hookNav = useNavigation();
  } catch (e) {}

  const nav = navigation || hookNav;

  const handleProfile = () => {
    if (onProfile) {
      onProfile();
    } else if (nav?.navigate) {
      try {
        nav.navigate('MyProfile');
      } catch (e) {
        rootNavigate('MyProfile', undefined);
      }
    } else {
      rootNavigate('MyProfile', undefined);
    }
  };

  const handleSaved = () => {
    if (onSaved) {
      onSaved();
    } else if (nav?.navigate) {
      nav.navigate('MyTrips');
    } else {
      rootNavigate('MyTrips', undefined);
    }
  };

  const handleUtility = () => {
    if (onUtility) {
      onUtility();
    } else if (nav?.navigate) {
      nav.navigate('Utility');
    } else {
      rootNavigate('Utility', undefined);
    }
  };

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      Alert.alert('Log Out', 'Are you sure you want to log out?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => {
            dispatch(performLogout() as any);
          },
        },
      ]);
    }
  };

  const items = [
    {
      icon: 'person-outline',
      label: 'My Profile',
      action: handleProfile,
    },
    {
      icon: 'heart-outline',
      label: `Saved places (${favCount})`,
      action: handleSaved,
    },
    {
      icon: 'grid-outline',
      label: 'Utility',
      action: handleUtility,
    },
    {
      icon: 'headset-outline',
      label: 'Help & support',
      action: () => Alert.alert('Support', 'Our team will reach out shortly.'),
    },
    {
      icon: 'information-circle-outline',
      label: 'About Singdha Srijon',
      action: () => Alert.alert('Singdha Srijon', 'Tours & Travels'),
    },
    {
      icon: 'log-out-outline',
      label: 'Log Out',
      action: handleLogout,
    },
  ];

  return (
    <BottomSheet visible={visible} onClose={onClose} title="Menu">
      {items.map(i => (
        <TouchableOpacity
          key={i.label}
          style={styles.optionRow}
          onPress={() => {
            onClose();
            setTimeout(i.action, 250);
          }}
        >
          <Ionicons name={i.icon as any} size={20} color={C.primary} />
          <Text style={styles.optionText}>{i.label}</Text>
          <Feather name="chevron-right" size={18} color={C.faint} />
        </TouchableOpacity>
      ))}
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.field,
    marginBottom: 10,
  },
  optionText: { flex: 1, fontSize: 15, color: C.text },
});

