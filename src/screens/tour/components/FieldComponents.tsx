import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppIcon } from './AppIcon';
import { norm } from './helpers';
import { C, shadow } from './theme';
import { IconLib } from './types';

export const BottomSheet = ({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}) => {
  const { height } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(anim, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(anim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(({ finished }) => finished && setMounted(false));
    }
  }, [visible, anim]);

  if (!mounted) return null;
  return (
    <Modal
      transparent
      visible
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: 'rgba(38,24,12,0.45)', opacity: anim },
          ]}
        >
          <Pressable style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <Animated.View
          style={[
            styles.sheet,
            {
              maxHeight: height * 0.9,
              transform: [
                {
                  translateY: anim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [height, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.sheetHandle} />
          {title ? (
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{title}</Text>
              <TouchableOpacity
                onPress={onClose}
                style={styles.sheetClose}
                hitSlop={8}
              >
                <Feather name="x" size={18} color={C.text} />
              </TouchableOpacity>
            </View>
          ) : null}
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
};

export const PrimaryButton = ({
  label,
  onPress,
  loading,
  disabled,
  icon = 'search',
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: string;
}) => (
  <TouchableOpacity
    activeOpacity={0.85}
    onPress={onPress}
    style={[styles.primaryBtn, disabled && styles.primaryBtnDisabled]}
  >
    {loading ? (
      <ActivityIndicator color="#fff" />
    ) : (
      <>
        <Text
          style={[styles.primaryBtnText, disabled && { color: C.disabledText }]}
        >
          {label}
        </Text>
        {!disabled && (
          <Feather
            name={icon as any}
            size={16}
            color="#fff"
            style={{ marginLeft: 10 }}
          />
        )}
      </>
    )}
  </TouchableOpacity>
);

export const FieldShell = ({
  icon,
  lib = 'ion',
  label,
  children,
  right,
  onPress,
  style,
}: {
  icon: string;
  lib?: IconLib;
  label: string;
  children: React.ReactNode;
  right?: React.ReactNode;
  onPress?: () => void;
  style?: any;
}) => {
  const Body = (
    <>
      <View style={styles.fieldIcon}>
        <AppIcon lib={lib} name={icon} size={19} color={C.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.fieldLabel}>{label}</Text>
        {children}
      </View>
      {right}
    </>
  );
  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPress}
        style={[styles.field, style]}
      >
        {Body}
      </TouchableOpacity>
    );
  }
  return <View style={[styles.field, style]}>{Body}</View>;
};

export const InputField = ({
  icon,
  label,
  placeholder,
  value,
  onChangeText,
  onFocus,
  onBlur,
  right,
}: {
  icon: string;
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (t: string) => void;
  onFocus: () => void;
  onBlur: () => void;
  right?: React.ReactNode;
}) => (
  <FieldShell
    icon={icon}
    label={label}
    right={
      right ??
      (value ? (
        <TouchableOpacity onPress={() => onChangeText('')} hitSlop={10}>
          <Feather name="x-circle" size={16} color={C.faint} />
        </TouchableOpacity>
      ) : null)
    }
  >
    <TextInput
      value={value}
      onChangeText={onChangeText}
      onFocus={onFocus}
      onBlur={onBlur}
      placeholder={placeholder}
      placeholderTextColor={C.muted}
      style={styles.fieldInput}
      returnKeyType="search"
    />
  </FieldShell>
);

export const PickerField = ({
  icon,
  label,
  value,
  onPress,
  style,
}: {
  icon: string;
  label: string;
  value: string;
  onPress?: () => void;
  style?: any;
}) => (
  <FieldShell icon={icon} label={label} onPress={onPress} style={style}>
    <Text style={styles.fieldValue} numberOfLines={1}>
      {value}
    </Text>
  </FieldShell>
);

export const Suggestions = ({
  query,
  suggestions,
  onPick,
}: {
  query: string;
  suggestions: string[];
  onPick: (p: string) => void;
}) => {
  const q = norm(query);
  const list = (
    q ? suggestions.filter(p => p.toLowerCase().includes(q)) : suggestions.slice(0, 6)
  ).slice(0, 6);
  if (!list.length || (list.length === 1 && list[0].toLowerCase() === q))
    return null;
  return (
    <View style={styles.suggestBox}>
      {list.map(p => (
        <TouchableOpacity
          key={p}
          style={styles.suggestRow}
          onPress={() => onPick(p)}
          activeOpacity={0.7}
          delayPressIn={0}
        >
          <Ionicons name="location-outline" size={16} color={C.primary} />
          <Text style={styles.suggestText}>{p}</Text>
          <Feather name="arrow-up-left" size={14} color={C.faint} />
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: C.field,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
  },
  fieldIcon: { width: 28, marginRight: 8, alignItems: 'flex-start' },
  fieldLabel: { fontSize: 11, color: C.muted, marginBottom: 2 },
  fieldInput: {
    fontSize: 15,
    color: C.text,
    padding: 0,
    margin: 0,
    height: 22,
  },
  fieldValue: { fontSize: 15, color: C.text, fontWeight: '500' },
  suggestBox: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    overflow: 'hidden',
    marginTop: -4,
    marginBottom: 8,
    ...shadow,
  },
  suggestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  suggestText: { flex: 1, marginLeft: 10, fontSize: 14, color: C.text },
  primaryBtn: {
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
  primaryBtnDisabled: {
    backgroundColor: C.disabledBg,
    shadowOpacity: 0,
    elevation: 0,
  },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingBottom: 22,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.border,
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: { fontSize: 19, color: C.text, fontWeight: '600' },
  sheetClose: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

