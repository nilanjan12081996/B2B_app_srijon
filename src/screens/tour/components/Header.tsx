import React, { useEffect, useState } from 'react';
import {
  Image,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { useDispatch, useSelector } from 'react-redux';
import { getVendorDocuments, getVendorProfile } from '../../../slice/authSlice';
import { getProfilePicUrl } from '../../../utils/axiosConfig';
import { C } from './theme';

export const Header = ({ onMenuPress }: { onMenuPress: () => void }) => {
  const dispatch = useDispatch();
  const { user, profilePicture, token } = useSelector((state: any) => state.auth);
  const [imgLoadFailed, setImgLoadFailed] = useState(false);

  useEffect(() => {
    setImgLoadFailed(false);
  }, [profilePicture]);

  useEffect(() => {
    if (!user) {
      dispatch(getVendorProfile() as any);
    }
    if (!profilePicture) {
      dispatch(getVendorDocuments() as any);
    }
  }, [dispatch, user, profilePicture]);

  const userName = (
    user?.vName ||
    user?.sName ||
    user?.fullName ||
    user?.name ||
    'Partner User'
  ).trim();

  const userId = (
    user?.vUserName ||
    user?.sUserName ||
    user?.clientId ||
    user?.userName ||
    ''
  ).trim();

  const rawPic =
    profilePicture ||
    user?.profilePicture ||
    user?.cProfilePicture ||
    user?.vProfilePicture;

  const profilePicUri =
    rawPic && !imgLoadFailed ? getProfilePicUrl(rawPic) : null;

  const profileSource = profilePicUri
    ? { uri: profilePicUri }
    : require('../../../assets/images/myprofile.jpg');

  return (
    <View style={styles.header}>
      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.brandRow}
        onPress={onMenuPress}
      >
        <View style={styles.avatarContainer}>
          <Image
            source={profileSource}
            style={styles.avatarImg}
            resizeMode="cover"
            onError={() => setImgLoadFailed(true)}
          />
        </View>
        <View style={styles.userTextContainer}>
          <Text style={styles.brandName} numberOfLines={1}>
            {userName}
          </Text>
          <Text style={styles.brandSub} numberOfLines={1}>
            {userId ? `ID: ${userId}` : 'PARTNER'}
          </Text>
        </View>
      </TouchableOpacity>
      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.menuBtn}
        onPress={onMenuPress}
      >
        <Feather name="menu" size={18} color={C.text} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop:
      Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) + 14 : 14,
    paddingBottom: 14,
    backgroundColor: C.header,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  avatarContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#EFE3D7',
  },
  avatarImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  userTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 16,
    fontWeight: '700',
    color: C.text,
  },
  brandSub: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    color: C.primary,
    marginTop: 2,
  },
  menuBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

