// pages/OurTeamScreen.js
import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, useTheme, Card, Title, Paragraph } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import { serverBaseUrl } from '../config/api';
import { TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';

const OurTeamScreen = () => {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const styles = createStyles(colors);

  const [barbers, setBarbers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const fetchBarbers = async () => {
        setIsLoading(true);
        try {
          const response = await fetch(`${serverBaseUrl}/api/barbers`);
          const data = await response.json();
          if (data.success) {
            setBarbers(data.data);
          } else {
            throw new Error('לא ניתן לטעון את רשימת הספרים');
          }
        } catch (error) {
          Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
        } finally {
          setIsLoading(false);
        }
      };
      fetchBarbers();
    }, [])
  );

  const renderBarberItem = ({ item }) => (
    <TouchableOpacity
      onPress={() =>
        navigation.navigate('BarberGallery', { barberId: item._id })
      }
    >
      <Card style={styles.card}>
        <Image
          source={{
            uri: item.profileImageUrl || 'https://via.placeholder.com/200',
          }}
          style={styles.cardImage}
        />
        <Card.Content style={styles.cardContent}>
          <Title style={styles.cardTitle}>{item.name}</Title>
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <ActivityIndicator
        style={styles.loader}
        size="large"
        color={colors.primary}
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        data={barbers}
        renderItem={renderBarberItem}
        keyExtractor={(item) => item._id}
        numColumns={2} // Display in a two-column grid
        contentContainerStyle={styles.listContainer}
      />
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    listContainer: {
      padding: 8,
    },
    card: {
      flex: 1,
      margin: 8,
      backgroundColor: colors.surface,
    },
    cardImage: {
      height: 150,
      borderTopLeftRadius: 12,
      borderTopRightRadius: 12,
    },
    cardContent: {
      padding: 10,
    },
    cardTitle: {
      fontSize: 16,
      textAlign: 'center',
    },
  });

export default OurTeamScreen;
