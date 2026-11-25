// @ts-nocheck
import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from './theme';

export type BottomNavTab = 'explore' | 'booking' | 'account' | 'profile';

interface BottomNavBarProps {
  activeTab?: BottomNavTab;
  navigation: any;
  onTabPress?: (tab: BottomNavTab) => boolean | void;
}

interface TabItemConfig {
  key: BottomNavTab;
  label: string;
  iconActive: string;
  iconInactive: string;
}

const TABS_CONFIG: TabItemConfig[] = [
  {
    key: 'explore',
    label: 'Explore',
    iconActive: 'compass',
    iconInactive: 'compass-outline',
  },
  {
    key: 'booking',
    label: 'Booking',
    iconActive: 'calendar',
    iconInactive: 'calendar-outline',
  },
  {
    key: 'account',
    label: 'Account',
    iconActive: 'wallet',
    iconInactive: 'wallet-outline',
  },
  {
    key: 'profile',
    label: 'Profile',
    iconActive: 'person',
    iconInactive: 'person-outline',
  },
];

export const BottomNavBar = ({
  activeTab = 'explore',
  navigation,
  onTabPress,
}: BottomNavBarProps) => {
  let insets = { bottom: 0 };
  try {
    insets = useSafeAreaInsets();
  } catch (e) {
    insets = { bottom: 0 };
  }
  const bottomPadding = Math.max(insets?.bottom || 0, Platform.OS === 'ios' ? 14 : 10);

  const handlePress = (tabKey: BottomNavTab) => {
    if (onTabPress && onTabPress(tabKey) === true) {
      return;
    }

    if (tabKey === 'explore') {
      navigation.navigate('Home');
    } else if (tabKey === 'booking') {
      navigation.navigate('Booking');
    } else if (tabKey === 'account') {
      navigation.navigate('Account');
    } else if (tabKey === 'profile') {
      navigation.navigate('MyProfile');
    }
  };

  return (
    <View style={[styles.container, { paddingBottom: bottomPadding }]}>
      <View style={styles.bar}>
        {TABS_CONFIG.map(tab => {
          const isActive = activeTab === tab.key;
          const iconName = isActive ? tab.iconActive : tab.iconInactive;
          const color = isActive ? C.primary : '#94A3B8';

          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.7}
              onPress={() => handlePress(tab.key)}
              style={styles.tabBtn}
              hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
            >
              <Ionicons name={iconName} size={22} color={color} />
              <Text
                style={[
                  styles.tabLabel,
                  { color },
                  isActive && styles.tabLabelActive,
                ]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 10,
  },
  bar: {
    flexDirection: 'row',
    height: 54,
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    paddingTop: 4,
  },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 2,
    letterSpacing: -0.1,
  },
  tabLabelActive: {
    fontWeight: '800',
  },
});

export default BottomNavBar;