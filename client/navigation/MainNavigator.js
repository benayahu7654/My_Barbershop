// navigation/MainNavigator.js
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { useAuth } from '../context/AuthContext';
import { DrawerContent } from './DrawerContent';

// Import all screens
import HomeScreen from '../pages/HomeScreen';
import LoginScreen from '../pages/LoginScreen';
import SignUpScreen from '../pages/SignUpScreen';
import VerifyOtpScreen from '../pages/VerifyOtpScreen';
import TermsScreen from '../pages/TermsScreen';
import BookingScreen from '../pages/BookingScreen';
import MyAppointmentsScreen from '../pages/MyAppointmentsScreen';
import AdminScreen from '../pages/AdminScreen';
import ManageUsersScreen from '../pages/ManageUsersScreen';
import ManageBarbersScreen from '../pages/ManageBarbersScreen';
import ManageServicesScreen from '../pages/ManageServicesScreen';
import AdminBookingScreen from '../pages/AdminBookingScreen';
import ClosuresScreen from '../pages/ClosuresScreen';
import AddUserScreen from '../pages/AddUserScreen';
import UserDetailsScreen from '../pages/UserDetailsScreen';
import EditUserScreen from '../pages/EditUserScreen';
import AdminMessagesScreen from '../pages/AdminMessagesScreen';
import AdminWaitingListScreen from '../pages/AdminWaitingListScreen';
import AdminSettingsScreen from '../pages/AdminSettingsScreen';
import AdminListScreen from '../pages/AdminListScreen';
import BarberDashboardScreen from '../pages/BarberDashboardScreen';
import BarberGalleryScreen from '../pages/BarberGalleryScreen';
import BarberMessagesScreen from '../pages/BarberMessagesScreen';
import BarberWaitingListScreen from '../pages/BarberWaitingListScreen';
import OurTeamScreen from '../pages/OurTeamScreen';

const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

// This component contains all screens accessible when logged IN
const LoggedInDrawer = () => (
  <Drawer.Navigator
    drawerContent={(props) => <DrawerContent {...props} />}
    screenOptions={{
      drawerPosition: 'right',
      headerShown: false,
    }}
  >
    <Drawer.Screen name="HomeStack" component={MainStack} />
  </Drawer.Navigator>
);

// This stack contains ALL possible screens. The navigator will decide what to show.
const MainStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerStyle: { backgroundColor: '#1E1E1E' },
      headerTintColor: '#FFFFFF',
      headerTitleStyle: { fontWeight: 'bold' },
      headerBackTitleVisible: false,
    }}
  >
    {/* Screens available to everyone */}
    <Stack.Screen
      name="Home"
      component={HomeScreen}
      options={{ headerShown: false }}
    />
    <Stack.Screen
      name="Terms"
      component={TermsScreen}
      options={{ title: 'תנאי שימוש' }}
    />
    <Stack.Screen
      name="Login"
      component={LoginScreen}
      options={{ title: 'התחברות' }}
    />
    <Stack.Screen
      name="SignUp"
      component={SignUpScreen}
      options={{ title: 'הרשמה' }}
    />
    <Stack.Screen
      name="VerifyOtpScreen"
      component={VerifyOtpScreen}
      options={{ title: 'אימות קוד' }}
    />

    {/* Logged-in User Screens */}
    <Stack.Screen
      name="Booking"
      component={BookingScreen}
      options={{ title: 'הזמנת תור חדש' }}
    />
    <Stack.Screen
      name="MyAppointments"
      component={MyAppointmentsScreen}
      options={{ title: 'התורים שלי' }}
    />

    {/* Admin Screens */}
    <Stack.Screen
      name="Admin"
      component={AdminScreen}
      options={{ title: 'פאנל ניהול' }}
    />
    <Stack.Screen
      name="ManageUsers"
      component={ManageUsersScreen}
      options={{ title: 'ניהול לקוחות' }}
    />
    <Stack.Screen
      name="ManageBarbers"
      component={ManageBarbersScreen}
      options={{ title: 'ניהול ספרים' }}
    />
    <Stack.Screen
      name="ManageServices"
      component={ManageServicesScreen}
      options={{ title: 'ניהול שירותים' }}
    />
    <Stack.Screen
      name="AdminBooking"
      component={AdminBookingScreen}
      options={{ title: 'קביעת תור ללקוח' }}
    />
    <Stack.Screen
      name="ManageClosures"
      component={ClosuresScreen}
      options={{ title: 'ניהול ימי חופשה' }}
    />
    <Stack.Screen
      name="AddUser"
      component={AddUserScreen}
      options={{ title: 'הוספת לקוח חדש' }}
    />
    <Stack.Screen
      name="UserDetails"
      component={UserDetailsScreen}
      options={{ title: 'פרטי לקוח' }}
    />
    <Stack.Screen
      name="EditUser"
      component={EditUserScreen}
      options={{ title: 'עריכת פרטי לקוח' }}
    />
    <Stack.Screen
      name="AdminMessages"
      component={AdminMessagesScreen}
      options={{ title: 'הודעות מהצוות' }}
    />
    <Stack.Screen
      name="AdminWaitingList"
      component={AdminWaitingListScreen}
      options={{ title: 'רשימות המתנה' }}
    />
    <Stack.Screen
      name="AdminSettings"
      component={AdminSettingsScreen}
      options={{ title: 'הגדרות כלליות' }}
    />
    <Stack.Screen
      name="AdminList"
      component={AdminListScreen}
      options={{ title: 'ניהול מנהלים' }}
    />

    {/* Barber Screens */}
    <Stack.Screen
      name="BarberDashboard"
      component={BarberDashboardScreen}
      options={{ title: 'פאנל ספר' }}
    />
    <Stack.Screen
      name="BarberGallery"
      component={BarberGalleryScreen}
      options={{ title: 'ניהול גלריה' }}
    />
    <Stack.Screen
      name="BarberMessages"
      component={BarberMessagesScreen}
      options={{ title: 'הודעות למנהל' }}
    />
    <Stack.Screen
      name="BarberWaitingList"
      component={BarberWaitingListScreen}
      options={{ title: 'רשימות המתנה' }}
    />
    <Stack.Screen
      name="OurTeam"
      component={OurTeamScreen}
      options={{ title: 'הצוות שלנו' }}
    />
  </Stack.Navigator>
);

const MainNavigator = () => {
  const { user, token, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: '#121212',
        }}
      >
        <ActivityIndicator size="large" />
      </View>
    );
  }

  // This is the main navigator for the whole app. It's ALWAYS a StackNavigator.
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {token && user ? (
        // If logged in, the ONLY screen in the stack is the Drawer navigator, which contains everything else
        <Stack.Screen name="LoggedInDrawer" component={LoggedInDrawer} />
      ) : (
        // If logged out, show only the necessary screens for auth
        <>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: true, title: 'התחברות' }}
          />
          <Stack.Screen
            name="SignUp"
            component={SignUpScreen}
            options={{ headerShown: true, title: 'הרשמה' }}
          />
          <Stack.Screen
            name="VerifyOtpScreen"
            component={VerifyOtpScreen}
            options={{ headerShown: true, title: 'אימות קוד' }}
          />
          <Stack.Screen
            name="Terms"
            component={TermsScreen}
            options={{ headerShown: true, title: 'תנאי שימוש' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
};

export default MainNavigator;
