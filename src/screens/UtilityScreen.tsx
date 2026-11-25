// @ts-nocheck
import React, { useState, useEffect } from 'react';
import {
  BackHandler,
  Platform,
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
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { BottomNavBar } from './tour/components/BottomNavBar';
import { C, shadow } from './tour/components/theme';
import { UploadDocsView } from './utility/UploadDocsView';
import { AgreementView } from './utility/AgreementView';

interface UtilityTile {
  id: string;
  label: string;
  icon: string;
  iconSet: 'ion' | 'feather' | 'mci';
  description: string;
}

interface UtilitySection {
  title: string;
  items: UtilityTile[];
}

const UTILITY_SECTIONS: UtilitySection[] = [
  {
    title: 'Utility',
    items: [
      {
        id: 'agent_commission',
        label: 'Agent\nCommission',
        icon: 'cash-multiple',
        iconSet: 'mci',
        description: 'View your B2B partner commission structure and earnings.',
      },
      {
        id: 'reports',
        label: 'Reports',
        icon: 'bar-chart-outline',
        iconSet: 'ion',
        description: 'View booking, sales, and financial reports.',
      },
    ],
  },
  {
    title: 'Documents',
    items: [
      {
        id: 'uploads',
        label: 'Uploads',
        icon: 'upload',
        iconSet: 'feather',
        description: 'Manage and upload agency & KYC documents.',
      },
      {
        id: 'agreement',
        label: 'Agreement',
        icon: 'file-document-edit-outline',
        iconSet: 'mci',
        description: 'View and manage your B2B partner agreement.',
      },
    ],
  },
];

export default function UtilityScreen({ navigation }: any) {
  const [selectedItem, setSelectedItem] = useState<UtilityTile | null>(null);

  useEffect(() => {
    const backAction = () => {
      if (selectedItem) {
        setSelectedItem(null);
        return true;
      }
      return false;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', backAction);
    return () => sub.remove();
  }, [selectedItem]);

  const renderIcon = (item: UtilityTile, size = 24, color = C.primary) => {
    if (item.iconSet === 'feather') {
      return <Feather name={item.icon as any} size={size} color={color} />;
    }
    if (item.iconSet === 'mci') {
      return <MaterialCommunityIcons name={item.icon as any} size={size} color={color} />;
    }
    return <Ionicons name={item.icon as any} size={size} color={color} />;
  };

  if (selectedItem?.id === 'uploads') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <UploadDocsView
          onBack={() => setSelectedItem(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="explore" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (selectedItem?.id === 'agreement') {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
        <AgreementView
          onBack={() => setSelectedItem(null)}
          navigation={navigation}
        />
        <BottomNavBar activeTab="explore" navigation={navigation} />
      </SafeAreaView>
    );
  }

  if (selectedItem) {
    const cleanTitle = selectedItem.label.replace(/\n/g, ' ');
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        {/* Sub-view Top Header */}
        <View style={styles.topNav}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setSelectedItem(null)}
            style={styles.backBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Feather name="arrow-left" size={20} color="#0F172A" />
          </TouchableOpacity>
          <Text style={styles.navTitle} numberOfLines={1}>
            {cleanTitle}
          </Text>
          <View style={{ width: 38 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.subScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.detailCard}>
            <View style={styles.detailIconCircle}>
              {renderIcon(selectedItem, 32, C.primary)}
            </View>
            <Text style={styles.detailTitle}>{cleanTitle}</Text>
            <Text style={styles.detailDesc}>{selectedItem.description}</Text>
            <View style={styles.comingSoonPill}>
              <Feather name="clock" size={13} color={C.primary} />
              <Text style={styles.comingSoonText}>Data sync will appear here</Text>
            </View>
          </View>
        </ScrollView>

        <BottomNavBar activeTab="explore" navigation={navigation} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Navigation Header */}
      <View style={styles.topNav}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="arrow-left" size={20} color="#0F172A" />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Utility</Text>
        <View style={{ width: 38 }} />
      </View>

      {/* Main Grid Body */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {UTILITY_SECTIONS.map((sec) => (
          <View key={sec.title} style={styles.card}>
            {/* Section Header with Left Orange Accent Bar */}
            <View style={styles.sectionHeader}>
              <View style={styles.accentBar} />
              <Text style={styles.sectionTitle}>{sec.title}</Text>
            </View>

            {/* 3-Column Grid matching Account & Booking Details */}
            <View style={styles.grid}>
              {sec.items.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.gridItem}
                  activeOpacity={0.7}
                  onPress={() => setSelectedItem(item)}
                >
                  <View style={styles.iconCircle}>
                    {renderIcon(item, 24, C.primary)}
                  </View>
                  <Text style={styles.itemLabel} numberOfLines={2}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      <BottomNavBar activeTab="explore" navigation={navigation} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? Math.max(StatusBar.currentHeight || 0, 36) + 16 : 16,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 96,
    gap: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#F3ECE2',
    ...shadow,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
    gap: 10,
  },
  accentBar: {
    width: 4,
    height: 20,
    borderRadius: 2,
    backgroundColor: C.primary,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItem: {
    width: '33.33%',
    alignItems: 'center',
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFF4EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  itemLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
    lineHeight: 17,
  },
  subScrollContent: {
    padding: 16,
    paddingBottom: 96,
  },
  detailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F3ECE2',
    ...shadow,
  },
  detailIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFF4EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  detailDesc: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 16,
  },
  comingSoonPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  comingSoonText: {
    fontSize: 12,
    fontWeight: '700',
    color: C.primary,
  },
});
