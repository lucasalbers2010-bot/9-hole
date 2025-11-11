/**
 * ScreenBackground Component
 * Precise expo-image positioning with contentPosition for device-independent centering
 * Tree canopy arc centered horizontally with measured gradient band positioning
 *
 * ALL LAYOUT CONSTANTS NOW CENTRALIZED IN lib/layout.ts
 */

import React, { useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import {
  GRADIENT_NUDGE_Y,
  GRADIENT_BAND_HEIGHT,
  GRADIENT_TOP_MARGIN,
  GRADIENT_BOTTOM_MARGIN,
  GRADIENT_EXTRA_OFFSET,
} from '../../lib/layout';

// Fine-tune vertical focal point (pixels, not %) - adjust ±4px if crest needs tweaking
const FOCAL_Y = -102 + GRADIENT_NUDGE_Y; // -112 (moved up 10px)

// Overscan to prevent gaps during rubber-band scroll and ensure full bottom coverage
const BG_OVERSCAN = 1.15;

interface ScreenBackgroundProps {
  titleBottomY?: number;
  opponentHeaderTopY?: number;
}

export default function ScreenBackground({
  titleBottomY = 90,
  opponentHeaderTopY = 270
}: ScreenBackgroundProps) {
  const { height: H, width: W } = useWindowDimensions();

  // Calculate band position - centered between title and opponent header
  const gap = Math.max(0, opponentHeaderTopY - titleBottomY); // available space
  const centeredTop = titleBottomY + (gap - GRADIENT_BAND_HEIGHT) / 2;
  const bandTop = Math.max(
    titleBottomY + GRADIENT_TOP_MARGIN,
    Math.min(centeredTop, opponentHeaderTopY - GRADIENT_BOTTOM_MARGIN - GRADIENT_BAND_HEIGHT)
  ) + GRADIENT_NUDGE_Y + GRADIENT_EXTRA_OFFSET; // Apply centralized offset constants

  // Dev logging
  if (__DEV__) {
    console.log('[ScreenBackground] overlays=["Band"]', {
      titleBottomY,
      opponentHeaderTopY,
      gap,
      centeredTop,
      bandTop,
      bandHeight: GRADIENT_BAND_HEIGHT,
    });
  }

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* Background image container with overflow hidden */}
      <View style={styles.bgContainer}>
        <ExpoImage
          source={require('../../assets/images/Gradient background 2.png')}
          contentFit="cover"
          contentPosition="top center"
          style={[
            styles.bg,
            {
              width: W,
              height: Math.round(H * BG_OVERSCAN),
              transform: [{ translateY: FOCAL_Y }],
            },
          ]}
          transition={0}
        />
      </View>

      {/* Single gradient band - soft vignette above opponent header */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: bandTop,
          left: 0,
          right: 0,
          height: GRADIENT_BAND_HEIGHT,
          zIndex: 2,
        }}
      >
        <LinearGradient
          colors={['rgba(0,0,0,0.20)', 'rgba(0,0,0,0.08)', 'rgba(0,0,0,0)']}
          locations={[0, 0.35, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={{ flex: 1 }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bgContainer: {
    position: 'absolute',
    top: -100, // Extend above screen
    left: -50, // Extend left
    right: -50, // Extend right
    bottom: -100, // Extend below screen (covers home bar area)
    overflow: 'hidden',
    zIndex: 0,
  },
  bg: {
    position: 'absolute',
    top: 100, // Offset to compensate for container extension
    left: 50, // Offset to compensate for container extension
  },
});
