import { View, Text, Animated } from 'react-native';
import { useEffect, useRef } from 'react';
import { type } from '../../lib/theme/typography';

export default function CenterToast({
  message = 'FINAL TURN',
  visible,
  duration = 2000,
  zIndex = 80,
}: { message?: string; visible: boolean; duration?: number; zIndex?: number }) {
  const a = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    Animated.sequence([
      Animated.timing(a, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.delay(duration),
      Animated.timing(a, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start();
  }, [visible, duration, a]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0, right: 0, top: 0, bottom: 0,
        justifyContent: 'center', alignItems: 'center',
        zIndex,
        opacity: a,
        transform: [{ scale: a.interpolate({ inputRange:[0,1], outputRange:[0.95,1] }) }]
      }}>
      <View style={{
        backgroundColor: 'rgba(0,0,0,0.75)',
        paddingHorizontal: 18, paddingVertical: 12,
        borderRadius: 14,
      }}>
        <Text style={[type.strokesLabel, { color:'#fff', fontSize:18, letterSpacing:0.3 }]}>
          {message}
        </Text>
      </View>
    </Animated.View>
  );
}
