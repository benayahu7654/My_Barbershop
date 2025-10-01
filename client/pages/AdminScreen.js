// pages/AdminScreen.js
import React from 'react';
import { SafeAreaView, ScrollView, StyleSheet } from 'react-native';
import { useTheme, Card, Title, List } from 'react-native-paper';

const AdminScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Title style={styles.title}>פאנל ניהול</Title>

        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>ניהול כללי</Title>
            <List.Item
              title="ניהול לקוחות"
              left={(props) => <List.Icon {...props} icon="account-group" />}
              onPress={() => navigation.navigate('ManageUsers')}
              titleStyle={{ textAlign: 'right' }}
            />
            <List.Item
              title="ניהול ספרים"
              left={(props) => <List.Icon {...props} icon="content-cut" />}
              onPress={() => navigation.navigate('ManageBarbers')}
              titleStyle={{ textAlign: 'right' }}
            />
            <List.Item
              title="ניהול שירותים"
              left={(props) => <List.Icon {...props} icon="toolbox-outline" />}
              onPress={() => navigation.navigate('ManageServices')}
              titleStyle={{ textAlign: 'right' }}
            />
          </Card.Content>
        </Card>

        <Card style={styles.card}>
          <Card.Content>
            <Title style={styles.cardTitle}>תורים וזמינות</Title>
            <List.Item
              title="קבע תור ללקוח"
              left={(props) => <List.Icon {...props} icon="calendar-plus" />}
              onPress={() => navigation.navigate('AdminBooking')}
              titleStyle={{ textAlign: 'right' }}
            />
            <List.Item
              title="ניהול ימי חופשה"
              left={(props) => <List.Icon {...props} icon="calendar-remove" />}
              onPress={() => navigation.navigate('ManageClosures')}
              titleStyle={{ textAlign: 'right' }}
            />
            <List.Item
              title="רשימות המתנה"
              left={(props) => (
                <List.Icon {...props} icon="clipboard-list-outline" />
              )}
              onPress={() => navigation.navigate('AdminWaitingList')}
              titleStyle={{ textAlign: 'right' }}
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
              titleStyle={{ textAlign: 'right' }}
            />
            <List.Item
              title="הגדרות כלליות"
              left={(props) => <List.Icon {...props} icon="cog" />}
              onPress={() => navigation.navigate('AdminSettings')}
              titleStyle={{ textAlign: 'right' }}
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
      fontWeight: 'bold',
      textAlign: 'center',
      marginVertical: 20,
      color: colors.text,
    },
    card: {
      marginVertical: 8,
      marginHorizontal: 5,
      backgroundColor: colors.surface,
    },
    cardTitle: {
      textAlign: 'right',
      marginBottom: 10,
      paddingRight: 10,
    },
  });

export default AdminScreen;
