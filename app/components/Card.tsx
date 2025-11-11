/**
 * Card Component - Animated card with flip and slide animations
 * Matches Play Nine's smooth card interactions
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { GameCard, getCardDisplay, getCardColor } from '../lib/scoring';
import { ANIM, LAYOUT, CARD_COLORS, DISCARD_GLOW } from '../lib/anim';

interface CardProps {
  card: GameCard;
  index: number;
  onPress: (index: number) => void;
  isSelected?: boolean;
  isDisabled?: boolean;
  showDiscardGlow?: boolean;   // Show bright cyan glow (for discard pile selection)
  animateFlip?: boolean;      // Trigger flip animation
  animateSlide?: { x: number; y: number }; // Trigger slide animation to target position
}

export default function Card({
  card,
  index,
  onPress,
  isSelected = false,
  isDisabled = false,
  showDiscardGlow = false,
  animateFlip = false,
  animateSlide,
}: CardProps) {
  // Animation values
  const flipAnim = useRef(new Animated.Value(0)).current;
  const slideX = useRef(new Animated.Value(0)).current;
  const slideY = useRef(new Animated.Value(0)).current;
  const highlightAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  // Flip animation (when card is revealed)
  useEffect(() => {
    if (animateFlip && card.revealed) {
      Animated.timing(flipAnim, {
        toValue: 1,
        duration: ANIM.FLIP_DURATION,
        easing: ANIM.EASING.flip,
        useNativeDriver: true,
      }).start();
    }
  }, [animateFlip, card.revealed]);

  // Slide animation (when card moves from deck/discard to hand)
  useEffect(() => {
    if (animateSlide) {
      Animated.parallel([
        Animated.timing(slideX, {
          toValue: animateSlide.x,
          duration: ANIM.SLIDE_DURATION,
          easing: ANIM.EASING.slide,
          useNativeDriver: true,
        }),
        Animated.timing(slideY, {
          toValue: animateSlide.y,
          duration: ANIM.SLIDE_DURATION,
          easing: ANIM.EASING.slide,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [animateSlide]);

  // Highlight animation (selection state)
  useEffect(() => {
    Animated.timing(highlightAnim, {
      toValue: isSelected ? 1 : 0,
      duration: ANIM.HIGHLIGHT_DURATION,
      easing: ANIM.EASING.highlight,
      useNativeDriver: false, // Need to animate borderColor
    }).start();
  }, [isSelected]);

  // Discard glow animation (Play Nine style cyan glow)
  useEffect(() => {
    Animated.timing(glowAnim, {
      toValue: showDiscardGlow ? 1 : 0,
      duration: ANIM.DISCARD_GLOW_DURATION,
      easing: ANIM.EASING.highlight,
      useNativeDriver: false, // Need to animate borderColor
    }).start();
  }, [showDiscardGlow]);

  // Interpolations
  const flipInterpolate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const frontOpacity = flipAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 0, 0],
  });

  const backOpacity = flipAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 0, 1],
  });

  // Calculate border color priority: glow > highlight > default
  const borderColorFromHighlight = highlightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [CARD_COLORS.DEFAULT, CARD_COLORS.SELECTED],
  });

  const finalBorderColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [CARD_COLORS.DEFAULT, DISCARD_GLOW.COLOR],
  });

  const borderWidth = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [LAYOUT.CARD_BORDER, DISCARD_GLOW.WIDTH],
  });

  const shadowRadius = highlightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [4, 12],
  });

  const cardColor = getCardColor(card);
  const displayValue = getCardDisplay(card);

  return (
    <TouchableOpacity
      onPress={() => !isDisabled && onPress(index)}
      disabled={isDisabled}
      activeOpacity={0.7}
    >
      <Animated.View
        style={[
          styles.card,
          {
            backgroundColor: cardColor,
            borderColor: showDiscardGlow ? finalBorderColor : borderColorFromHighlight,
            borderWidth: borderWidth,
            shadowRadius: shadowRadius,
            transform: [
              { rotateY: flipInterpolate },
              { translateX: slideX },
              { translateY: slideY },
            ],
          },
        ]}
      >
        {/* Face-down side */}
        <Animated.View style={[styles.cardFace, { opacity: frontOpacity }]}>
          <Text style={styles.cardBackText}>?</Text>
        </Animated.View>

        {/* Face-up side */}
        <Animated.View style={[styles.cardFace, styles.cardBack, { opacity: backOpacity }]}>
          <Text style={styles.cardValueText}>{displayValue}</Text>
        </Animated.View>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: LAYOUT.CARD_WIDTH,
    height: LAYOUT.CARD_HEIGHT,
    borderRadius: LAYOUT.CARD_RADIUS,
    borderWidth: LAYOUT.CARD_BORDER,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    elevation: 5, // Android shadow
  },
  cardFace: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backfaceVisibility: 'hidden',
  },
  cardBack: {
    transform: [{ rotateY: '180deg' }],
  },
  cardBackText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
  },
  cardValueText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
});
