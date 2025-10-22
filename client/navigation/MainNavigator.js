import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { useAuth } from '../context/AuthContext';
import { DrawerContent } from './DrawerContent';
import { useTheme } from 'react-native-paper';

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
import ServicesScreen from '../pages/ServicesScreen';
import EditBarberScreen from '../pages/EditBarberScreen';
import EditMyProfileScreen from '../pages/EditMyProfileScreen';
import AdminCalendarScreen from '../pages/AdminCalendarScreen';

const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

const LoggedInDrawer = () => (
  <Drawer.Navigator
    drawerContent={(props) => <DrawerContent {...props} />}
    screenOptions={{
      drawerPosition: 'right',
      headerShown: false,
      swipeEnabled: true,
      drawerStyle: {
        backgroundColor: '#1C1C1E',
        width: 280,
      },
    }}
  >
    <Drawer.Screen name="HomeStack" component={MainStack} />
  </Drawer.Navigator>
);

const MainStack = () => {
  const { colors } = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: 'Rubik-Bold' },
        headerBackTitleVisible: false,
        headerTitleAlign: 'center',
      }}
    >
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
      <Stack.Screen
        name="Services"
        component={ServicesScreen}
        options={{ title: 'השירותים שלנו' }}
      />
      <Stack.Screen
        name="EditBarberScreen"
        component={EditBarberScreen}
        options={{ title: 'עריכת פרטי ספר' }}
      />
      <Stack.Screen
        name="EditMyProfile"
        component={EditMyProfileScreen}
        options={{ title: 'עריכת פרופיל' }}
      />
      <Stack.Screen
        name="AdminCalendar"
        component={AdminCalendarScreen}
        options={{ title: 'לוח שנה ניהולי' }}
      />
    </Stack.Navigator>
  );
};

const MainNavigator = () => {
  const { user, token, isLoading } = useAuth();
  const { colors } = useTheme();

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {token && user ? (
        <Stack.Screen name="LoggedInDrawer" component={LoggedInDrawer} />
      ) : (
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
