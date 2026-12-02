//@ts-nocheck
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useDispatch, useSelector } from 'react-redux';
import { checkAuth, getVendorProfile, getVendorDocuments } from '../slice/authSlice';
import { navigationRef } from '../utils/navigationRef';

import LoadingPage from '../components/LoadingPage';
import Login from '../components/Login';
import Registration from './auth/registration/Registration';
import HomeScreen from '../screens/HomeScreen';
import MyProfile from '../components/MyProfile';
import ChangePassword from '../screens/ChangePassword';
import AddressDetails from '../screens/AddressDetails';
import OtherDetails from '../screens/OtherDetails';
import ContactPersons from '../screens/ContactPersons';
import RecordInfo from '../screens/RecordInfo';
import PackageDetailScreen from '../screens/tour/tabs/package/PackageDetailScreen';
import PackageInclusionScreen from '../screens/tour/tabs/package/PackageInclusionScreen';
import PackageExclusionScreen from '../screens/tour/tabs/package/PackageExclusionScreen';
import PackageCancellationScreen from '../screens/tour/tabs/package/PackageCancellationScreen';
import PackageItineraryScreen from '../screens/tour/tabs/package/PackageItineraryScreen';
import ViewItineraryPdfScreen from '../screens/tour/tabs/package/ViewItineraryPdfScreen';
import HotelDetailScreen from '../screens/tour/tabs/hotels/HotelDetailScreen';
import HotelRoomsScreen from '../screens/tour/tabs/hotels/HotelRoomsScreen';
import HomestayDetailScreen from '../screens/tour/tabs/homestays/HomestayDetailScreen';
import HomestayRoomsScreen from '../screens/tour/tabs/homestays/HomestayRoomsScreen';
import HotelBookingScreen from '../screens/tour/tabs/hotels/HotelBookingScreen';
import PackageBookingScreen from '../screens/tour/tabs/package/PackageBookingScreen';
import MyTripsScreen from '../screens/MyTripsScreen';
import AccountScreen from '../screens/AccountScreen';
import UtilityScreen from '../screens/UtilityScreen';
import { UploadDocsView } from '../screens/utility/UploadDocsView';
import { AgreementView } from '../screens/utility/AgreementView';
import CarDetailsScreen from '../screens/tour/CarDetailsScreen';
import TransportBookingScreen from '../screens/tour/tabs/cars/TransportBookingScreen';
import ActivityDetailsScreen from '../screens/tour/tabs/activity/ActivityDetailsScreen';
import ActivityBookingScreen from '../screens/tour/tabs/activity/ActivityBookingScreen';

const UploadDocsScreen = ({ navigation }: any) => (
  <View style={{ flex: 1 }}>
    <UploadDocsView onBack={() => navigation.goBack()} navigation={navigation} />
  </View>
);

const AgreementScreen = ({ navigation }: any) => (
  <View style={{ flex: 1 }}>
    <AgreementView onBack={() => navigation.goBack()} navigation={navigation} />
  </View>
);

const Stack = createNativeStackNavigator();

export default function Index() {
  const dispatch = useDispatch();
  const { token, isAuthChecked, isLoggedOut } = useSelector((state) => state.auth);

  useEffect(() => {
    console.log('Index mounted, checking auth...');
    dispatch(checkAuth());
  }, [dispatch]);

  useEffect(() => {
    if (token) {
      dispatch(getVendorProfile() as any);
      dispatch(getVendorDocuments() as any);
    }
  }, [dispatch, token]);

  console.log('Rendering Index, isAuthChecked:', isAuthChecked, 'token:', token);

  if (!isAuthChecked) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#ea580c" />
      </View>
    );
  }

  return (
    <NavigationContainer independent={true} ref={navigationRef}>
      <Stack.Navigator
        screenOptions={{ headerShown: false }}
        initialRouteName={!token && isLoggedOut ? "Login" : undefined}
      >
        {token ? (
          // Logged In Stack (Home & Profile screens)
          <>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Booking" component={MyTripsScreen} />
            <Stack.Screen name="MyTrips" component={MyTripsScreen} />
            <Stack.Screen name="Account" component={AccountScreen} />
            <Stack.Screen name="Utility" component={UtilityScreen} />
            <Stack.Screen name="UploadDocs" component={UploadDocsScreen} />
            <Stack.Screen name="Agreement" component={AgreementScreen} />
            <Stack.Screen name="MyProfile" component={MyProfile} />
            <Stack.Screen name="Profile" component={MyProfile} />
            <Stack.Screen name="AddressDetails" component={AddressDetails} />
            <Stack.Screen name="OtherDetails" component={OtherDetails} />
            <Stack.Screen name="ContactPersons" component={ContactPersons} />
            <Stack.Screen name="RecordInfo" component={RecordInfo} />
            <Stack.Screen name="ChangePassword" component={ChangePassword} />
            <Stack.Screen name="PackageDetails" component={PackageDetailScreen} />
            <Stack.Screen name="PackageInclusion" component={PackageInclusionScreen} />
            <Stack.Screen name="PackageExclusion" component={PackageExclusionScreen} />
            <Stack.Screen name="PackageCancellation" component={PackageCancellationScreen} />
            <Stack.Screen name="PackageItinerary" component={PackageItineraryScreen} />
            <Stack.Screen name="ViewItineraryPdf" component={ViewItineraryPdfScreen} />
            <Stack.Screen name="HotelDetails" component={HotelDetailScreen} />
            <Stack.Screen name="HotelRooms" component={HotelRoomsScreen} />
            <Stack.Screen name="HomestayDetails" component={HomestayDetailScreen} />
            <Stack.Screen name="HomestayRooms" component={HomestayRoomsScreen} />
            <Stack.Screen name="HotelBooking" component={HotelBookingScreen} />
            <Stack.Screen name="HomestayBooking" component={HotelBookingScreen} />
            <Stack.Screen name="PackageBooking" component={PackageBookingScreen} />
            <Stack.Screen name="CarDetails" component={CarDetailsScreen} />
            <Stack.Screen name="CarDetailsScreen" component={CarDetailsScreen} />
            <Stack.Screen name="CarBooking" component={TransportBookingScreen} />
            <Stack.Screen name="BusBooking" component={TransportBookingScreen} />
            <Stack.Screen name="TransportBooking" component={TransportBookingScreen} />
            <Stack.Screen name="ActivityDetails" component={ActivityDetailsScreen} />
            <Stack.Screen name="ActivityDetailsScreen" component={ActivityDetailsScreen} />
            <Stack.Screen name="ActivityBooking" component={ActivityBookingScreen} />
            <Stack.Screen name="ActivityBookingScreen" component={ActivityBookingScreen} />
          </>
        ) : (
          // Logged Out Stack (Landing, Login, Registration)
          <>
            <Stack.Screen name="Landing" component={LoadingPage} />
            <Stack.Screen name="Login" component={Login} />
            <Stack.Screen name="Registration" component={Registration} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
