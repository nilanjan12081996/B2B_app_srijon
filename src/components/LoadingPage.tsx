import { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Image,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

interface LoadingPageProps {
  onFinish?: () => void;
  autoFinish?: boolean;
  navigation?: any;
}

export default function LoadingPage({ onFinish, autoFinish = false, navigation }: LoadingPageProps) {
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    // Run smooth entrance animations
    const animation = Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        useNativeDriver: true,
      }),
    ]);

    animation.start(() => {
      if (autoFinish && onFinish) {
        timer = setTimeout(() => {
          onFinish();
        }, 800);
      }
    });

    return () => {
      animation.stop();
      if (timer) clearTimeout(timer);
    };
  }, [fadeAnim, slideAnim, scaleAnim, onFinish, autoFinish]);

  return (
    <SafeAreaView className="flex-1 bg-[#fffbf7] justify-between items-center relative overflow-hidden">
      {/* Background Decorative Layer */}
      <View className="absolute inset-0 bg-[#fffbf7]" />

      {/* Top / Center Section: Logo & Brand Name with Fade & Scale Animation */}
      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ scale: scaleAnim }],
        }}
        className="flex-1 justify-center items-center px-6 z-10 mt-10"
      >
        <Image
          source={require("../assets/images/srijon-logo.png")}
          className="w-48 h-44"
          resizeMode="contain"
        />
      </Animated.View>

      {/* Bottom Section: Tagline & Powered By details */}
      <Animated.View
        style={{
          transform: [{ translateY: slideAnim }],
          opacity: fadeAnim,
        }}
        className="w-full absolute bottom-0 items-center pb-12 px-6 z-20"
      >
        {/* Tagline Pill */}
        <View className="bg-white/80 border border-orange-200/60 px-6 py-3 rounded-full shadow-sm mb-6">
          <Text className="text-orange-500 font-bold text-xs tracking-widest text-center">
            TRAVEL • EXPLORE • EXPERIENCE
          </Text>
        </View>

        {/* Get Started Button */}
        <TouchableOpacity 
          onPress={() => navigation?.navigate('Login')}
          className="bg-orange-500 w-full py-4 rounded-2xl mb-6 shadow-md shadow-orange-500/30"
          activeOpacity={0.8}
        >
          <Text className="text-white text-center font-bold text-lg">
            Get Started
          </Text>
        </TouchableOpacity>

        {/* Powered By Text */}
        <Text className="text-[11px] font-medium text-gray-400 tracking-wider">
          Powered by Singdha Srijon Tours
        </Text>
      </Animated.View>

      {/* Mountain Graphic Silhouette rising from bottom */}
      <Animated.View
        pointerEvents="none"
        style={{
          transform: [{ translateY: slideAnim }],
          opacity: fadeAnim,
        }}
        className="absolute bottom-0 w-full z-0"
      >
        <View style={styles.mountainSilhouette} />
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  mountainSilhouette: {
    width: width,
    height: 180,
    backgroundColor: "transparent",
    borderTopLeftRadius: 100,
    borderTopRightRadius: 100,
    opacity: 0.15,
  },
});

