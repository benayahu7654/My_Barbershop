// pages/BarberGalleryScreen.js

import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
  SafeAreaView,
} from 'react-native';
import { Text, useTheme, Button, IconButton, Title } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import ImagePicker from 'react-native-image-crop-picker';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

const BarberGalleryScreen = () => {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { token } = useAuth();

  const [gallery, setGallery] = useState([]);
  const [preferredImage, setPreferredImage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const fetchBarberProfile = async () => {
        setIsLoading(true);
        try {
          const response = await fetch(`${serverBaseUrl}/api/barbers/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const data = await response.json();
          if (data.success) {
            setGallery(data.data.gallery || []);
            setPreferredImage(data.data.preferredImage || '');
          } else {
            throw new Error(data.message || 'לא ניתן לטעון את הגלריה');
          }
        } catch (error) {
          Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
        } finally {
          setIsLoading(false);
        }
      };
      if (token) {
        fetchBarberProfile();
      }
    }, [token])
  );

  const handleAddImages = () => {
    ImagePicker.openPicker({
      multiple: true,
      mediaType: 'photo',
      cropping: true,
      compressImageQuality: 0.8,
    })
      .then((images) => {
        // Note: For a real app, you'd upload these to a cloud service and get back URLs.
        // This example uses local file paths which will only work on the device they were selected on.
        const newImagePaths = images.map((image) => image.path);
        setGallery((prev) => [...prev, ...newImagePaths]);
      })
      .catch((err) => {
        if (err.code !== 'E_PICKER_CANCELLED') {
          console.log('Image picker error:', err);
        }
      });
  };

  const handleDeleteImage = (imageUrl) => {
    Alert.alert('מחיקת תמונה', 'האם אתה בטוח שברצונך למחוק את התמונה?', [
      { text: 'ביטול', style: 'cancel' },
      {
        text: 'מחק',
        style: 'destructive',
        onPress: () => {
          setGallery((prev) => prev.filter((url) => url !== imageUrl));
          if (preferredImage === imageUrl) {
            setPreferredImage('');
          }
        },
      },
    ]);
  };

  const handleSetPreferred = (imageUrl) => {
    setPreferredImage(imageUrl);
  };

  const handleSaveChanges = async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch(`${serverBaseUrl}/api/barbers/me/gallery`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ gallery, preferredImage }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'שמירת הגלריה נכשלה');
      }
      Toast.show({
        type: 'success',
        text1: 'הצלחה',
        text2: 'הגלריה עודכנה בהצלחה!',
      });
    } catch (error) {
      Toast.show({ type: 'error', text1: 'שגיאה', text2: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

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
      <ScrollView>
        <View style={styles.header}>
          <Title style={styles.title}>ניהול הגלריה שלי</Title>
          <Text variant="bodyMedium" style={styles.subtitle}>
            הוסף, מחק ובחר תמונה מועדפת שתוצג ללקוחות.
          </Text>
        </View>

        <View style={styles.galleryContainer}>
          {gallery.map((url, index) => (
            <View key={index} style={styles.imageContainer}>
              <Image source={{ uri: url }} style={styles.image} />
              {url === preferredImage && (
                <IconButton
                  icon="star"
                  iconColor={colors.accent}
                  style={styles.starIcon}
                  size={24}
                />
              )}
              <View style={styles.buttonOverlay}>
                <IconButton
                  icon="star-outline"
                  iconColor="white"
                  size={20}
                  onPress={() => handleSetPreferred(url)}
                />
                <IconButton
                  icon="delete"
                  iconColor="#FF453A"
                  size={20}
                  onPress={() => handleDeleteImage(url)}
                />
              </View>
            </View>
          ))}
        </View>

        <Button
          icon="plus"
          mode="contained-tonal"
          onPress={handleAddImages}
          style={styles.button}
        >
          הוסף תמונות
        </Button>
      </ScrollView>
      <Button
        mode="contained"
        onPress={handleSaveChanges}
        loading={isSubmitting}
        disabled={isSubmitting}
        style={styles.saveButton}
      >
        שמור שינויים
      </Button>
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
    header: { padding: 20, paddingBottom: 10 },
    title: {
      textAlign: 'right',
      fontSize: 26,
      fontWeight: 'bold',
      color: colors.text,
    },
    subtitle: {
      textAlign: 'right',
      color: colors.placeholder,
      fontSize: 16,
      marginTop: 4,
    },
    galleryContainer: { flexDirection: 'row', flexWrap: 'wrap', padding: 10 },
    imageContainer: { width: '50%', aspectRatio: 1, padding: 5 },
    image: { flex: 1, borderRadius: 12, backgroundColor: colors.surface },
    buttonOverlay: {
      position: 'absolute',
      bottom: 10,
      right: 10,
      flexDirection: 'row',
      backgroundColor: 'rgba(0,0,0,0.6)',
      borderRadius: 20,
    },
    starIcon: {
      position: 'absolute',
      top: 10,
      left: 10,
      backgroundColor: 'rgba(0,0,0,0.6)',
      borderRadius: 20,
    },
    button: { marginHorizontal: 20, marginTop: 10 },
    saveButton: {
      margin: 20,
      paddingVertical: 5,
      backgroundColor: colors.primary,
    },
  });

export default BarberGalleryScreen;
