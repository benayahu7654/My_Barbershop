import React, { useState, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, useTheme, Button, IconButton, Title } from 'react-native-paper';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import Toast from 'react-native-toast-message';
import { useAuth } from '../context/AuthContext';
import { serverBaseUrl } from '../config/api';

// This is the actual upload function
const uploadImageAsync = async (uri, token) => {
  const formData = new FormData();
  // The name 'galleryImage' must match the name in the server's upload.single() middleware
  formData.append('galleryImage', {
    uri: uri,
    name: `gallery_${Date.now()}.jpg`,
    type: 'image/jpeg',
  });

  const response = await fetch(
    `${serverBaseUrl}/api/barbers/me/gallery/upload`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'multipart/form-data',
      },
      body: formData,
    }
  );

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'Image upload failed');
  }
  return data.data.imageUrl; // The server will return the public URL of the uploaded image
};

const BarberGalleryScreen = () => {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const { token } = useAuth();
  const route = useRoute();

  const barberId = route.params?.barberId;
  const isManagementMode = !barberId;

  const [gallery, setGallery] = useState([]);
  const [preferredImage, setPreferredImage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchBarberProfile = useCallback(async () => {
    setIsLoading(true);
    const endpoint = isManagementMode
      ? `${serverBaseUrl}/api/barbers/me`
      : `${serverBaseUrl}/api/barbers/${barberId}`;

    try {
      const response = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const contentType = response.headers.get('content-type');

        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json();
          throw new Error(errorData.message || `שגיאת שרת: ${response.status}`);
        } else {
          const errorText = await response.text();
          console.error(
            'Received non-JSON response:',
            response.status,
            errorText
          );
          throw new Error(
            `תגובה לא צפויה מהשרת (לא JSON). סטטוס: ${response.status}`
          );
        }
      }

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
  }, [token, barberId, isManagementMode]);

  useFocusEffect(
    useCallback(() => {
      if (token) {
        fetchBarberProfile();
      }
    }, [token, fetchBarberProfile])
  );

  const handleAddImages = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      alert('נדרשת הרשאה כדי לגשת לתמונות!');
      return;
    }

    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      setIsSubmitting(true);
      try {
        const uploadedUrls = await Promise.all(
          result.assets.map((asset) => uploadImageAsync(asset.uri, token))
        );
        setGallery((prev) => [...prev, ...uploadedUrls]);
        Toast.show({
          type: 'info',
          text1: 'התמונות נוספו',
          text2: 'יש לשמור שינויים כדי לעדכן בשרת.',
        });
      } catch (error) {
        Toast.show({
          type: 'error',
          text1: 'שגיאת העלאה',
          text2: error.message,
        });
      } finally {
        setIsSubmitting(false);
      }
    }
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
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom', 'left', 'right']}>
      <ScrollView>
        <View style={styles.header}>
          <Title style={styles.title}>
            {isManagementMode ? 'ניהול הגלריה שלי' : 'גלריית עבודות'}
          </Title>
          {isManagementMode && (
            <Text variant="bodyMedium" style={styles.subtitle}>
              הוסף, מחק ובחר תמונה מועדפת שתוצג ללקוחות.
            </Text>
          )}
        </View>

        <View style={styles.galleryContainer}>
          {gallery.length > 0 ? (
            gallery.map((url, index) => (
              <View key={index} style={styles.imageContainer}>
                <Image source={{ uri: url }} style={styles.image} />
                {url === preferredImage && (
                  <IconButton
                    icon="star"
                    iconColor={colors.primary}
                    style={styles.starIcon}
                    size={24}
                  />
                )}
                {isManagementMode && (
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
                )}
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>
              הגלריה ריקה. הגיע הזמן להוסיף תמונות!
            </Text>
          )}
        </View>

        {isManagementMode && (
          <Button
            icon="plus"
            mode="contained-tonal"
            onPress={handleAddImages}
            style={styles.button}
            loading={isSubmitting}
          >
            הוסף תמונות
          </Button>
        )}
      </ScrollView>
      {isManagementMode && (
        <Button
          mode="contained"
          onPress={handleSaveChanges}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.saveButton}
        >
          שמור שינויים
        </Button>
      )}
    </SafeAreaView>
  );
};

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    loader: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.background,
    },
    header: {
      padding: 20,
      paddingBottom: 10,
      alignItems: 'flex-end',
    },
    title: {
      textAlign: 'right',
      fontSize: 26,
      fontFamily: 'Rubik-Bold',
      color: colors.text,
    },
    subtitle: {
      textAlign: 'right',
      color: colors.placeholder,
      fontSize: 16,
      marginTop: 4,
    },
    galleryContainer: {
      flexDirection: 'row-reverse',
      flexWrap: 'wrap',
      padding: 10,
    },
    imageContainer: {
      width: '50%',
      aspectRatio: 1,
      padding: 5,
    },
    image: {
      flex: 1,
      borderRadius: 12,
      backgroundColor: colors.surface,
    },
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
    button: {
      marginHorizontal: 20,
      marginTop: 10,
      borderRadius: 10,
    },
    saveButton: {
      margin: 20,
      paddingVertical: 5,
      backgroundColor: colors.primary,
      borderRadius: 10,
    },
    emptyText: {
      color: colors.placeholder,
      textAlign: 'center',
      width: '100%',
      marginTop: 50,
      fontSize: 16,
    },
  });

export default BarberGalleryScreen;
