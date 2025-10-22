import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, Card, Title, List } from 'react-native-paper';
import { useAuth } from '../context/AuthContext';

const AdminScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { user } = useAuth();

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Title style={styles.title}>פאנל ניהול</Title>

        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>ניהול כללי</Title>
            <List.Item
              title="ניהול לקוחות"
              left={(props) => <List.Icon {...props} icon="account-group" />}
              onPress={() => navigation.navigate('ManageUsers')}
              titleStyle={styles.listItemTitle}
            />
            <List.Item
              title="ניהול ספרים"
              left={(props) => <List.Icon {...props} icon="content-cut" />}
              onPress={() => navigation.navigate('ManageBarbers')}
              titleStyle={styles.listItemTitle}
            />
            <List.Item
              title="ניהול שירותים"
              left={(props) => <List.Icon {...props} icon="toolbox-outline" />}
              onPress={() => navigation.navigate('ManageServices')}
              titleStyle={styles.listItemTitle}
            />
            {user?.isPrimaryAdmin && (
              <List.Item
                title="ניהול מנהלים"
                left={(props) => (
                  <List.Icon {...props} icon="account-supervisor" />
                )}
                onPress={() => navigation.navigate('AdminList')}
                titleStyle={styles.listItemTitle}
              />
            )}
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>תורים וזמינות</Title>
            <List.Item
              title="לוח שנה ראשי"
              left={(props) => <List.Icon {...props} icon="calendar-month" />}
              onPress={() => navigation.navigate('AdminCalendar')}
              titleStyle={styles.listItemTitle}
            />
            <List.Item
              title="קבע תור ללקוח"
              left={(props) => <List.Icon {...props} icon="calendar-plus" />}
              onPress={() => navigation.navigate('AdminBooking')}
              titleStyle={styles.listItemTitle}
            />
            <List.Item
              title="ניהול ימי חופשה"
              left={(props) => <List.Icon {...props} icon="calendar-remove" />}
              onPress={() => navigation.navigate('ManageClosures')}
              titleStyle={styles.listItemTitle}
            />
            <List.Item
              title="רשימות המתנה"
              left={(props) => (
                <List.Icon {...props} icon="clipboard-list-outline" />
              )}
              onPress={() => navigation.navigate('AdminWaitingList')}
              titleStyle={styles.listItemTitle}
            />
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>מערכת</Title>
            <List.Item
              title="הודעות מהצוות"
              left={(props) => (
                <List.Icon {...props} icon="email-multiple-outline" />
              )}
              onPress={() => navigation.navigate('AdminMessages')}
              titleStyle={styles.listItemTitle}
            />
            <List.Item
              title="הגדרות כלליות"
              left={(props) => <List.Icon {...props} icon="cog" />}
              onPress={() => navigation.navigate('AdminSettings')}
              titleStyle={styles.listItemTitle}
            />
          </Card.Content>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    scrollContainer: { padding: 10 },
    title: {
      fontSize: 28,
      fontFamily: 'Rubik-Bold',
      textAlign: 'center',
      marginVertical: 20,
      color: colors.text,
    },
    card: {
      marginVertical: 8,
      marginHorizontal: 5,
      backgroundColor: colors.surface,
      borderRadius: 12,
    },
    cardTitle: {
      textAlign: 'right',
      marginBottom: 10,
      paddingRight: 10,
      fontFamily: 'Rubik-Bold',
      fontSize: 20,
    },
    listItemTitle: {
      textAlign: 'right',
      fontFamily: 'Rubik-Regular',
    },
  });

export default AdminScreen;
