import React from 'react';
import { View, Text } from 'react-native';
import {
  NavigationContainer,
  DarkTheme as NavigationDarkTheme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Toast from 'react-native-toast-message';
import {
  Provider as PaperProvider,
  MD3DarkTheme as PaperDarkTheme,
} from 'react-native-paper';
import { AuthProvider } from './context/AuthContext';
import { LocaleConfig } from 'react-native-calendars';

// --- Theme Configuration (Now inside App.js) ---
const darkTheme = {
  ...PaperDarkTheme,
  ...NavigationDarkTheme,
  roundness: 8,
  colors: {
    ...PaperDarkTheme.colors,
    ...NavigationDarkTheme.colors,
    primary: '#BB86FC',
    accent: '#03DAC6',
    background: '#121212',
    surface: '#1E1E1E',
    text: '#FFFFFF',
    placeholder: 'rgba(255, 255, 255, 0.7)',
    notification: '#FF453A',
  },
};

const toastConfig = {
  success: ({ text1, text2 }) => (
    <View
      style={{
        height: 60,
        width: '90%',
        backgroundColor: '#28a745',
        borderRadius: 10,
        justifyContent: 'center',
        paddingHorizontal: 15,
      }}
    >
      <Text
        style={{
          color: 'white',
          fontWeight: 'bold',
          fontSize: 16,
          textAlign: 'right',
        }}
      >
        {text1}
      </Text>
      {text2 && (
        <Text style={{ color: 'white', fontSize: 14, textAlign: 'right' }}>
          {text2}
        </Text>
      )}
    </View>
  ),
  error: ({ text1, text2 }) => (
    <View
      style={{
        height: 60,
        width: '90%',
        backgroundColor: '#dc3545',
        borderRadius: 10,
        justifyContent: 'center',
        paddingHorizontal: 15,
      }}
    >
      <Text
        style={{
          color: 'white',
          fontWeight: 'bold',
          fontSize: 16,
          textAlign: 'right',
        }}
      >
        {text1}
      </Text>
      {text2 && (
        <Text style={{ color: 'white', fontSize: 14, textAlign: 'right' }}>
          {text2}
        </Text>
      )}
    </View>
  ),
};

// --- Hebrew Localization for Calendar ---
LocaleConfig.locales['he'] = {
  monthNames: [
    'ינואר',
    'פברואר',
    'מרץ',
    'אפריל',
    'מאי',
    'יוני',
    'יולי',
    'אוגוסט',
    'ספטמבר',
    'אוקטובר',
    'נובמבר',
    'דצמבר',
  ],
  monthNamesShort: [
    'ינו׳',
    'פבר׳',
    'מרץ',
    'אפר׳',
    'מאי',
    'יוני',
    'יולי',
    'אוג׳',
    'ספט׳',
    'אוק׳',
    'נוב׳',
    'דצמ׳',
  ],
  dayNames: ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'],
  dayNamesShort: ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'],
  today: 'היום',
};
LocaleConfig.defaultLocale = 'he';

// --- Screen Imports ---
import HomeScreen from './pages/HomeScreen';
import LoginScreen from './pages/LoginScreen';
import SignUpScreen from './pages/SignUpScreen';
import VerifyOtpScreen from './pages/VerifyOtpScreen';
import TermsScreen from './pages/TermsScreen';
import BookingScreen from './pages/BookingScreen';
import MyAppointmentsScreen from './pages/MyAppointmentsScreen';
import AdminScreen from './pages/AdminScreen';
import ManageUsersScreen from './pages/ManageUsersScreen';
import ManageBarbersScreen from './pages/ManageBarbersScreen';
import ManageServicesScreen from './pages/ManageServicesScreen';
import AdminBookingScreen from './pages/AdminBookingScreen';
import ClosuresScreen from './pages/ClosuresScreen';
import AddUserScreen from './pages/AddUserScreen';
import UserDetailsScreen from './pages/UserDetailsScreen';
import EditUserScreen from './pages/EditUserScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <AuthProvider>
      <PaperProvider theme={darkTheme}>
        <NavigationContainer theme={darkTheme}>
          <Stack.Navigator
            initialRouteName="Home"
            screenOptions={{
              headerStyle: { backgroundColor: darkTheme.colors.surface },
              headerTintColor: darkTheme.colors.text,
              headerTitleStyle: { fontWeight: 'bold' },
              headerBackTitleVisible: false,
            }}
          >
            {/* --- Main User Flow --- */}
            <Stack.Screen
              name="Home"
              component={HomeScreen}
              options={{ headerShown: false }}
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
              name="Terms"
              component={TermsScreen}
              options={{ title: 'תנאי שימוש' }}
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

            {/* --- Admin Panel Flow --- */}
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
          </Stack.Navigator>
        </NavigationContainer>
        <Toast config={toastConfig} />
      </PaperProvider>
    </AuthProvider>
  );
}
