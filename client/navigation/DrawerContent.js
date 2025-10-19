import React from 'react';
import { View, StyleSheet } from 'react-native';
import { DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import { useTheme, Avatar, Title, Drawer, Text } from 'react-native-paper';
import { useAuth } from '../context/AuthContext';
import { MaterialCommunityIcons as Icon } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

export function DrawerContent(props) {
  const { colors } = useTheme();
  const { user, logout } = useAuth();

  const navigateToScreen = (screenName) => {
    props.navigation.closeDrawer();
    props.navigation.navigate('HomeStack', { screen: screenName });
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.surface }}
      edges={['right', 'bottom', 'top']}
    >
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
          </View>

          <Drawer.Section style={styles.drawerSection}>
            <DrawerItem
              icon={({ size }) => (
                <Icon
                  name="account-edit-outline"
                  color={colors.text}
                  size={size}
                />
              )}
              label={() => (
                <Text
                  style={{
                    color: colors.text,
                    fontFamily: 'Rubik-Regular',
                    fontSize: 15,
                  }}
                >
                  עריכת פרופיל
                </Text>
              )}
              onPress={() => navigateToScreen('EditMyProfile')}
            />
            <DrawerItem
              icon={({ size }) => (
                <Icon name="home-outline" color={colors.text} size={size} />
              )}
              label={() => (
                <Text
                  style={{
                    color: colors.text,
                    fontFamily: 'Rubik-Regular',
                    fontSize: 15,
                  }}
                >
                  מסך הבית
                </Text>
              )}
              onPress={() => navigateToScreen('Home')}
            />
            <DrawerItem
              icon={({ size }) => (
                <Icon name="calendar-plus" color={colors.text} size={size} />
              )}
              label={() => (
                <Text
                  style={{
                    color: colors.text,
                    fontFamily: 'Rubik-Regular',
                    fontSize: 15,
                  }}
                >
                  הזמנת תור
                </Text>
              )}
              onPress={() => navigateToScreen('Booking')}
            />
            <DrawerItem
              icon={({ size }) => (
                <Icon name="calendar-clock" color={colors.text} size={size} />
              )}
              label={() => (
                <Text
                  style={{
                    color: colors.text,
                    fontFamily: 'Rubik-Regular',
                    fontSize: 15,
                  }}
                >
                  התורים שלי
                </Text>
              )}
              onPress={() => navigateToScreen('MyAppointments')}
            />
            <DrawerItem
              icon={({ size }) => (
                <Icon
                  name="account-group-outline"
                  color={colors.text}
                  size={size}
                />
              )}
              label={() => (
                <Text
                  style={{
                    color: colors.text,
                    fontFamily: 'Rubik-Regular',
                    fontSize: 15,
                  }}
                >
                  הצוות שלנו
                </Text>
              )}
              onPress={() => navigateToScreen('OurTeam')}
            />
          </Drawer.Section>

          {(user?.role === 'admin' || user?.role === 'barber') && (
            <Drawer.Section
              title={
                <Text style={{ color: colors.placeholder, textAlign: 'right' }}>
                  פאנלים אישיים
                </Text>
              }
            >
              {user.role === 'admin' && (
                <DrawerItem
                  icon={({ size }) => (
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
                  icon={({ size }) => (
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

      {user && (
        <Drawer.Section style={styles.bottomDrawerSection}>
          <DrawerItem
            label={() => (
              <Text style={{ color: colors.notification, fontWeight: 'bold' }}>
                התנתק
              </Text>
            )}
            icon={({ size }) => (
              <Icon name="logout" color={colors.notification} size={size} />
            )}
            onPress={() => {
              props.navigation.closeDrawer();
              logout();
            }}
          />
        </Drawer.Section>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  drawerContent: { flex: 1 },
  userInfoSection: {
    paddingRight: 20,
    paddingVertical: 20,
    alignItems: 'flex-end',
  },
  title: {
    fontSize: 18,
    marginTop: 10,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  drawerSection: {
    marginTop: 15,
  },
  bottomDrawerSection: {
    marginBottom: 15,
    borderTopColor: '#333',
    borderTopWidth: 1,
    alignItems: 'flex-end',
  },
});
