import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export interface IconProps {
  name: string;
  size?: number;
  color?: string;
}

/**
 * Universal Icon component system for React Native.
 * Provides crisp vector icon fallbacks for Ionicons, Feather, and MaterialCommunityIcons.
 */
export const Ionicons: React.FC<IconProps> = ({ name, size = 20, color = "#1e2530" }) => {
  const iconStyle = { fontSize: size * 0.85, color, lineHeight: size };

  switch (name) {
    case "arrow-back":
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={[iconStyle, styles.bold700]}>←</Text>
        </View>
      );
    case "settings-outline":
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={iconStyle}>⚙</Text>
        </View>
      );
    case "checkmark":
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={[iconStyle, styles.bold900]}>✓</Text>
        </View>
      );
    default:
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={{ fontSize: size * 0.7, color }}>●</Text>
        </View>
      );
  }
};

export const Feather: React.FC<IconProps> = ({ name, size = 20, color = "#1e2530" }) => {
  const iconStyle = { fontSize: size * 0.85, color, lineHeight: size };

  switch (name) {
    case "bar-chart-2":
      return (
        <View style={[styles.barChartBox, { width: size, height: size }]}>
          <View style={[styles.bar1, { backgroundColor: color }]} />
          <View style={[styles.bar2, { backgroundColor: color }]} />
          <View style={[styles.bar3, { backgroundColor: color }]} />
        </View>
      );
    case "mail":
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={iconStyle}>✉</Text>
        </View>
      );
    case "lock":
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={{ fontSize: size * 0.8, color, lineHeight: size }}>🔒</Text>
        </View>
      );
    case "eye":
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={{ fontSize: size * 0.8, color, lineHeight: size }}>👁</Text>
        </View>
      );
    case "eye-off":
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={{ fontSize: size * 0.8, color, lineHeight: size }}>🙈</Text>
        </View>
      );
    case "arrow-right":
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={[iconStyle, styles.bold700]}>→</Text>
        </View>
      );
    case "edit-2":
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={iconStyle}>✏️</Text>
        </View>
      );
    case "user":
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={iconStyle}>👤</Text>
        </View>
      );
    case "phone-call":
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={iconStyle}>📞</Text>
        </View>
      );
    case "camera":
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={iconStyle}>📷</Text>
        </View>
      );
    default:
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={{ fontSize: size * 0.7, color }}>●</Text>
        </View>
      );
  }
};

export const MaterialCommunityIcons: React.FC<IconProps> = ({ name, size = 20, color = "#10b981" }) => {
  const iconStyle = { fontSize: size * 0.85, color, lineHeight: size };

  switch (name) {
    case "shield-check":
    case "shield-check-outline":
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={iconStyle}>🛡</Text>
        </View>
      );
    default:
      return (
        <View style={[styles.container, { width: size, height: size }]}>
          <Text style={{ fontSize: size * 0.7, color }}>●</Text>
        </View>
      );
  }
};

const styles = StyleSheet.create({
  container: {
    justifyContent: "center",
    alignItems: "center",
  },
  bold700: {
    fontWeight: "700",
  },
  bold900: {
    fontWeight: "900",
  },
  barChartBox: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    padding: 2,
  },
  bar1: {
    width: "26%",
    height: "45%",
    borderRadius: 1.5,
  },
  bar2: {
    width: "26%",
    height: "95%",
    borderRadius: 1.5,
  },
  bar3: {
    width: "26%",
    height: "70%",
    borderRadius: 1.5,
  },
});
