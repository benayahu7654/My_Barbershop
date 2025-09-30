import React from 'react';
import { useFonts } from 'expo-font';
import { View, Text, ActivityIndicator } from 'react-native';
import {
  NavigationContainer,
  DarkTheme as NavigationDarkTheme,
} from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import {
  Provider as PaperProvider,
  MD3DarkTheme as PaperDarkTheme,
  configureFonts,
} from 'react-native-paper';
import { AuthProvider } from './context/AuthContext';
import { LocaleConfig } from 'react-native-calendars';
import MainNavigator from './navigation/MainNavigator';
// --- Theme Configuration ---
const fontConfig = {
  android: {
    regular: {
      fontFamily: 'Rubik-Regular',
      fontWeight: 'normal',
    },
    medium: {
      fontFamily: 'Rubik-Medium',
      fontWeight: 'normal',
    },
    bold: {
      fontFamily: 'Rubik-Bold',
      fontWeight: 'normal',
    },
  },
  ios: {
    regular: {
      fontFamily: 'Rubik-Regular',
      fontWeight: 'normal',
    },
    medium: {
      fontFamily: 'Rubik-Medium',
      fontWeight: 'normal',
    },
    bold: {
      fontFamily: 'Rubik-Bold',
      fontWeight: 'normal',
    },
  },
};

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
  fonts: configureFonts({ config: fontConfig }),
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

export default function App() {
  const [fontsLoaded] = useFonts({
    'Rubik-Regular': require('./assets/fonts/Rubik-Regular.ttf'),
    'Rubik-Medium': require('./assets/fonts/Rubik-Medium.ttf'),
    'Rubik-Bold': require('./assets/fonts/Rubik-Bold.ttf'),
  });

  if (!fontsLoaded) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          backgroundColor: '#121212',
        }}
      >
        <ActivityIndicator />
      </View>
    );
  }
  return (
    <AuthProvider>
      <PaperProvider theme={darkTheme}>
        <NavigationContainer theme={darkTheme}>
          <MainNavigator />
        </NavigationContainer>
        <Toast config={toastConfig} />
      </PaperProvider>
    </AuthProvider>
  );
}
