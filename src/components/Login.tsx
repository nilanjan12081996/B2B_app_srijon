//@ts-nocheck
import Ionicons from 'react-native-vector-icons/Ionicons';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useState, useEffect, useRef } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useForm, Controller } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { loginVendor } from '../slice/authSlice';
import { AppDispatch, RootState } from '../store';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface LoginProps {
  onLoginSuccess?: () => void;
  navigation?: any;
}

export default function Login({ onLoginSuccess, navigation }: LoginProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const dispatch = useDispatch<AppDispatch>();
  const { loading, error } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setIsKeyboardVisible(true)
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setIsKeyboardVisible(false)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const { control, handleSubmit, formState: { errors }, setValue } = useForm({
    defaultValues: {
      loginId: '',
      password: '',
    }
  });

  useEffect(() => {
    const loadCredentials = async () => {
      try {
        const savedLoginId = await AsyncStorage.getItem('savedLoginId');
        const savedPassword = await AsyncStorage.getItem('savedPassword');
        if (savedLoginId && savedPassword) {
          setValue('loginId', savedLoginId);
          setValue('password', savedPassword);
          setRememberMe(true);
        }
      } catch (e) {
        console.error('Failed to load credentials', e);
      }
    };
    loadCredentials();
  }, [setValue]);

  const onSubmit = async (data: any) => {
    try {
      if (rememberMe) {
        await AsyncStorage.setItem('savedLoginId', data.loginId);
        await AsyncStorage.setItem('savedPassword', data.password);
      } else {
        await AsyncStorage.removeItem('savedLoginId');
        await AsyncStorage.removeItem('savedPassword');
      }

      const resultAction = await dispatch(loginVendor(data));
      if (loginVendor.fulfilled.match(resultAction)) {
        if (onLoginSuccess) {
          onLoginSuccess();
        } else {
          Alert.alert('Success', 'Login successful');
          // Navigate to dashboard or next screen if required
          // navigation?.navigate('Dashboard');
        }
      } else {
        if (resultAction.payload) {
          Alert.alert('Error', resultAction.payload as string);
        } else {
          Alert.alert('Error', 'An unknown error occurred');
        }
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to login');
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#fffbf7]">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1"
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={[
            styles.scrollContent,
            {
              justifyContent: isKeyboardVisible ? 'flex-start' : 'center',
              paddingTop: isKeyboardVisible ? 12 : 20,
              paddingBottom: isKeyboardVisible ? 120 : 20,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Logo & Header Section */}
          <View className={`items-center ${isKeyboardVisible ? 'mb-3' : 'mb-8'}`}>
            <Image
              source={require('../assets/images/srijon-logo.png')}
              style={{
                width: isKeyboardVisible ? 90 : 160,
                height: isKeyboardVisible ? 55 : 144,
              }}
              resizeMode="contain"
            />
            {!isKeyboardVisible ? (
              <>
                <Text className="text-2xl font-bold text-[#1e2530] text-center mt-4">
                  Welcome
                </Text>
                <Text className="text-sm text-gray-500 text-center mt-1">
                  Login to Access Your Dashboard
                </Text>
              </>
            ) : (
              <Text className="text-base font-bold text-[#1e2530] text-center mt-1">
                Welcome Back
              </Text>
            )}
          </View>

          {/* Main Card Container */}
          <View className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
            {error && (
              <View className="mb-4 bg-red-50 p-3 rounded-xl border border-red-200">
                <Text className="text-red-500 text-sm">{error}</Text>
              </View>
            )}

            {/* Login ID / Email Field */}
            <View className="mb-4">
              <Text className="text-xs font-semibold text-[#1e2530] mb-2 uppercase tracking-wider">
                Email Address / User ID
              </Text>
              <View className={`flex-row items-center border ${errors.loginId ? 'border-red-500' : 'border-gray-200'} rounded-2xl px-4 py-3 bg-gray-50/50`}>
                <Feather name="mail" size={20} color="#9ca3af" />
                <Controller
                  control={control}
                  rules={{ required: 'Email/User ID is required' }}
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      placeholder="Enter your email or user ID"
                      placeholderTextColor="#9ca3af"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      autoCapitalize="none"
                      onFocus={() => {
                        setTimeout(() => {
                          scrollViewRef.current?.scrollTo({ y: 0, animated: true });
                        }, 100);
                      }}
                      className="flex-1 ml-3 text-[#1e2530] text-sm"
                    />
                  )}
                  name="loginId"
                />
              </View>
              {errors.loginId && <Text className="text-red-500 text-xs mt-1">{errors.loginId.message}</Text>}
            </View>

            {/* Password Field */}
            <View className="mb-4">
              <View className="flex-row justify-between items-center mb-2">
                <Text className="text-xs font-semibold text-[#1e2530] uppercase tracking-wider">
                  Password
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    Alert.alert(
                      'Forgot Password',
                      'Password reset instructions sent to your email.',
                    )
                  }
                  activeOpacity={0.7}
                >
                  <Text className="text-xs font-semibold text-orange-500">
                    Forgot Password?
                  </Text>
                </TouchableOpacity>
              </View>
              <View className={`flex-row items-center border ${errors.password ? 'border-red-500' : 'border-gray-200'} rounded-2xl px-4 py-3 bg-gray-50/50`}>
                <Feather name="lock" size={20} color="#9ca3af" />
                <Controller
                  control={control}
                  rules={{ required: 'Password is required' }}
                  render={({ field: { onChange, onBlur, value } }) => (
                    <TextInput
                      placeholder="Enter your password"
                      placeholderTextColor="#9ca3af"
                      onBlur={onBlur}
                      onChangeText={onChange}
                      value={value}
                      secureTextEntry={!showPassword}
                      onFocus={() => {
                        setTimeout(() => {
                          scrollViewRef.current?.scrollToEnd({ animated: true });
                        }, 150);
                      }}
                      className="flex-1 ml-3 text-[#1e2530] text-sm"
                    />
                  )}
                  name="password"
                />
                <TouchableOpacity
                  onPress={() => setShowPassword(!showPassword)}
                  activeOpacity={0.7}
                >
                  <Feather
                    name={showPassword ? 'eye' : 'eye-off'}
                    size={20}
                    color="#9ca3af"
                  />
                </TouchableOpacity>
              </View>
              {errors.password && <Text className="text-red-500 text-xs mt-1">{errors.password.message}</Text>}
            </View>

            {/* Remember Me & Secure Access Row */}
            <View className="flex-row items-center justify-between mb-6">
              <TouchableOpacity
                onPress={() => setRememberMe(!rememberMe)}
                className="flex-row items-center"
                activeOpacity={0.7}
              >
                <View
                  className={`w-5 h-5 rounded-md border items-center justify-center mr-2 ${rememberMe
                      ? 'bg-orange-500 border-orange-500'
                      : 'border-gray-300 bg-white'
                    }`}
                >
                  {rememberMe && (
                    <Ionicons name="checkmark" size={14} color="white" />
                  )}
                </View>
                <Text className="text-xs text-gray-600 font-medium">
                  Remember me
                </Text>
              </TouchableOpacity>

              <View className="flex-row items-center">
                <MaterialCommunityIcons
                  name="shield-check-outline"
                  size={16}
                  color="#10b981"
                />
                <Text className="text-xs text-emerald-600 font-medium ml-1">
                  Secure Access
                </Text>
              </View>
            </View>

            {/* Login Button */}
            <TouchableOpacity
              onPress={handleSubmit(onSubmit)}
              disabled={loading}
              className={`py-4 rounded-2xl flex-row items-center justify-center shadow-md ${loading ? 'bg-orange-300 shadow-orange-300/30' : 'bg-orange-500 shadow-orange-500/30'}`}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Text className="text-white font-bold text-base mr-2">
                    Login to Account
                  </Text>
                  <Feather name="arrow-right" size={18} color="white" />
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Quick Access Divider */}
          <View className="flex-row items-center my-8">
            <View className="flex-1 h-[1px] bg-gray-200" />
            <Text className="mx-4 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Quick Access
            </Text>
            <View className="flex-1 h-[1px] bg-gray-200" />
          </View>

          {/* Footer Create Account Link */}
          <View className="flex-row justify-center items-center pb-4">
            <Text className="text-sm text-gray-500">
              Don't have an account?{' '}
            </Text>
            <TouchableOpacity
              onPress={() => navigation?.navigate('Registration')}
              activeOpacity={0.7}
            >
              <Text className="text-sm font-bold text-orange-500">
                Create Account
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
});
