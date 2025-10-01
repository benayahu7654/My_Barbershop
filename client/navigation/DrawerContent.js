// navigation/DrawerContent.js
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import {
  useTheme,
  Avatar,
  Title,
  Caption,
  Drawer,
  Text,
} from 'react-native-paper';
import { useAuth } from '../context/AuthContext';

export function DrawerContent(props) {
  const { colors } = useTheme();
  const { user, logout } = useAuth();

  // UPDATED function to handle nested navigation
  const navigateToScreen = (screenName) => {
    props.navigation.closeDrawer();
    // We navigate to the Stack and then specify the screen inside it
    props.navigation.navigate('HomeStack', { screen: screenName });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <DrawerContentScrollView {...props}>
        <View style={styles.drawerContent}>
          <View style={styles.userInfoSection}>
            <Avatar.Text
              size={50}
              label={user ? (user.firstName?.[0] || 'U').toUpperCase() : 'א'}
              style={{ backgroundColor: colors.primary }}
              color="black"
            />
            <Title style={styles.title}>
              {user ? `${user.firstName} ${user.lastName}` : 'אורח'}
            </Title>
            {user && (
              <Caption style={styles.caption}>{user.phoneNumber}</Caption>
            )}
          </View>

          <Drawer.Section style={styles.drawerSection}>
            <DrawerItem
              label={() => (
                <Text style={{ color: colors.text }}>הזמנת תור</Text>
              )}
              onPress={() => navigateToScreen('Booking')}
            />
            <DrawerItem
              label={() => (
                <Text style={{ color: colors.text }}>התורים שלי</Text>
              )}
              onPress={() => navigateToScreen('MyAppointments')}
            />
            <DrawerItem
              label={() => (
                <Text style={{ color: colors.text }}>תנאי שימוש</Text>
              )}
              onPress={() => navigateToScreen('Terms')}
            />
          </Drawer.Section>
        </View>
      </DrawerContentScrollView>
      {user && (
        <Drawer.Section style={styles.bottomDrawerSection}>
          <DrawerItem
            label={() => <Text style={{ color: colors.text }}>התנתק</Text>}
            icon={() => <Text>🔴</Text>}
            onPress={() => {
              props.navigation.closeDrawer();
              logout();
            }}
          />
        </Drawer.Section>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  drawerContent: { flex: 1 },
  userInfoSection: {
    paddingLeft: 20,
    paddingVertical: 20,
    borderBottomColor: '#333',
    borderBottomWidth: 1,
  },
  title: { fontSize: 18, marginTop: 10, fontWeight: 'bold' },
  caption: { fontSize: 14, lineHeight: 14 },
  drawerSection: { marginTop: 15 },
  bottomDrawerSection: {
    marginBottom: 15,
    borderTopColor: '#333',
    borderTopWidth: 1,
  },
});
