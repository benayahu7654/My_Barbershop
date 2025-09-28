import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Toast from 'react-native-toast-message';
import { AuthProvider } from './context/AuthContext';
import { LocaleConfig } from 'react-native-calendars';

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

import HomeScreen from './pages/HomeScreen';
import LoginScreen from './pages/LoginScreen';
import SignUpScreen from './pages/SignUpScreen';
import VerifyOtpScreen from './pages/VerifyOtpScreen';
import TermsScreen from './pages/TermsScreen';
import ServicesScreen from './pages/ServicesScreen';
import BookingScreen from './pages/BookingScreen';
import MyAppointmentsScreen from './pages/MyAppointmentsScreen';
import AdminScreen from './pages/AdminScreen';
import ManageServicesScreen from './pages/ManageServicesScreen';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{
            headerStyle: { backgroundColor: '#121212' },
            headerTintColor: '#FFFFFF',
            headerTitleStyle: { fontWeight: 'bold' },
            headerBackTitleVisible: false,
          }}
        >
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
            name="Services"
            component={ServicesScreen}
            options={{ title: 'בחירת שירות' }}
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
            name="ManageServices"
            component={ManageServicesScreen}
            options={{ title: 'ניהול שירותים' }}
          />

          <Stack.Screen
            name="Booking"
            component={BookingScreen}
            options={{
              title: 'הזמנת תור חדש',
              headerStyle: {
                backgroundColor: '#000000',
              },
            }}
          />
        </Stack.Navigator>
      </NavigationContainer>

      <Toast />
    </AuthProvider>
  );
}
