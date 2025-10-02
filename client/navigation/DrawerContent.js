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
  Divider,
} from 'react-native-paper';
import { useAuth } from '../context/AuthContext';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';

export function DrawerContent(props) {
  const { colors } = useTheme();
  const { user, logout } = useAuth();

  const navigateToScreen = (screenName) => {
    props.navigation.closeDrawer();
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
              icon={({ color, size }) => (
                <Icon name="home-outline" color={colors.text} size={size} />
              )}
              label={() => <Text style={{ color: colors.text }}>מסך הבית</Text>}
              onPress={() => navigateToScreen('Home')}
            />
            <DrawerItem
              icon={({ color, size }) => (
                <Icon name="calendar-plus" color={colors.text} size={size} />
              )}
              label={() => (
                <Text style={{ color: colors.text }}>הזמנת תור</Text>
              )}
              onPress={() => navigateToScreen('Booking')}
            />
            <DrawerItem
              icon={({ color, size }) => (
                <Icon name="calendar-clock" color={colors.text} size={size} />
              )}
              label={() => (
                <Text style={{ color: colors.text }}>התורים שלי</Text>
              )}
              onPress={() => navigateToScreen('MyAppointments')}
            />
            <DrawerItem
              label={() => (
                <Text style={{ color: colors.text }}>הצוות שלנו</Text>
              )}
              onPress={() => navigateToScreen('OurTeam')}
            />
          </Drawer.Section>

          {/* Admin and Barber specific links */}
          {(user?.role === 'admin' || user?.role === 'barber') && (
            <Drawer.Section
              title={
                <Text style={{ color: colors.placeholder }}>פאנלים אישיים</Text>
              }
            >
              {user.role === 'admin' && (
                <DrawerItem
                  icon={({ color, size }) => (
                    <Icon
                      name="shield-crown-outline"
                      color={colors.text}
                      size={size}
                    />
                  )}
                  label={() => (
                    <Text style={{ color: colors.text }}>פאנל ניהול</Text>
                  )}
                  onPress={() => navigateToScreen('Admin')}
                />
              )}
              {(user.role === 'barber' || user.role === 'admin') && (
                <DrawerItem
                  icon={({ color, size }) => (
                    <Icon name="content-cut" color={colors.text} size={size} />
                  )}
                  label={() => (
                    <Text style={{ color: colors.text }}>פאנל ספר</Text>
                  )}
                  onPress={() => navigateToScreen('BarberDashboard')}
                />
              )}
            </Drawer.Section>
          )}
        </View>
      </DrawerContentScrollView>

      {/* Logout Button */}
      {user && (
        <Drawer.Section style={styles.bottomDrawerSection}>
          <DrawerItem
            label={() => (
              <Text style={{ color: colors.notification, fontWeight: 'bold' }}>
                התנתק
              </Text>
            )}
            icon={({ color, size }) => (
              <Icon name="logout" color={colors.notification} size={size} />
            )}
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
