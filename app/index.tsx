import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';

export default function Index() {
  const router = useRouter();

  const handleSoloGame = () => {
    router.push('/solo-game');
  };

  const handleMultiplayer = () => {
    Alert.alert('Multiplayer', 'Join or create a multiplayer game', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Continue', onPress: () => console.log('Multiplayer selected') }
    ]);
  };

  const handleFamilyTrophy = () => {
    Alert.alert('Family Trophy', 'Family tournament mode - Coming soon!');
  };

  const handleSettings = () => {
    Alert.alert('Settings', 'Adjust game settings, volume, and preferences', [
      { text: 'OK' }
    ]);
  };

  const handleRules = () => {
    Alert.alert(
      '9-Hole Rules',
      'Quick Rules:\n\n' +
      '• Each player gets 9 cards\n' +
      '• Arrange cards in 3x3 grid\n' +
      '• Flip 2 cards to start\n' +
      '• Goal: Get lowest score\n' +
      '• Match columns for bonus points\n' +
      '• First to flip all cards ends the round',
      [{ text: 'Got it!' }]
    );
  };

  return (
    <ScrollView style={styles.scrollContainer}>
      <View style={styles.container}>
        <Text style={styles.title}>9-Hole</Text>
        <Text style={styles.subtitle}>Golf Card Game</Text>

        <View style={styles.menuContainer}>
          <TouchableOpacity style={styles.button} onPress={handleSoloGame}>
            <Text style={styles.buttonText}>Solo Game</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleMultiplayer}>
            <Text style={styles.buttonText}>Multiplayer</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleFamilyTrophy}>
            <Text style={styles.buttonText}>Family Trophy</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleSettings}>
            <Text style={styles.buttonText}>Settings</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleRules}>
            <Text style={styles.buttonText}>Rules</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>
          Mobile demo - Full features coming soon!
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContainer: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    minHeight: '100%',
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#D4AF37',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 20,
    color: '#4ade80',
    marginBottom: 40,
  },
  menuContainer: {
    width: '100%',
    maxWidth: 400,
    gap: 15,
  },
  button: {
    backgroundColor: '#2a2a2a',
    borderWidth: 2,
    borderColor: '#D4AF37',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#D4AF37',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  footer: {
    marginTop: 40,
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
  },
});
