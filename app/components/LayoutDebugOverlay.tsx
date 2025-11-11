/**
 * LayoutDebugOverlay Component
 * Optional visual debugging overlay to show layout boundaries
 * Draws guideline lines at key positions (gradient, sign, board boundaries)
 *
 * Usage: Add to solo-game.tsx with visible={false} by default
 * Set visible={true} when debugging layout issues
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { BoardLayout } from '../../lib/layout';

interface LayoutDebugOverlayProps {
  visible: boolean;
  layout: BoardLayout;
  windowHeight: number;
}

export default function LayoutDebugOverlay({
  visible,
  layout,
  windowHeight,
}: LayoutDebugOverlayProps) {
  if (!visible || !__DEV__) return null;

  return (
    <View style={styles.container} pointerEvents="none">
      {/* Sign Top Line */}
      <View style={[styles.line, styles.lineOrange, { top: layout.signTop }]}>
        <Text style={[styles.label, styles.labelOrange]}>
          Sign Top ({layout.signTop}px)
        </Text>
      </View>

      {/* Content Top Line */}
      <View style={[styles.line, styles.lineGreen, { top: layout.contentTop }]}>
        <Text style={[styles.label, styles.labelGreen]}>
          Content Top ({layout.contentTop}px)
        </Text>
      </View>

      {/* Gradient Band Top */}
      <View style={[styles.line, styles.linePurple, { top: layout.gradientY }]}>
        <Text style={[styles.label, styles.labelPurple]}>
          Gradient Top ({Math.round(layout.gradientY)}px)
        </Text>
      </View>

      {/* Gradient Band Bottom */}
      <View style={[styles.line, styles.linePurple, { top: layout.gradientY + layout.gradientH }]}>
        <Text style={[styles.label, styles.labelPurple]}>
          Gradient Bottom ({Math.round(layout.gradientY + layout.gradientH)}px)
        </Text>
      </View>

      {/* Bottom Gutter Line */}
      <View style={[styles.line, styles.lineRed, { bottom: layout.gutterBottom }]}>
        <Text style={[styles.label, styles.labelRed]}>
          Bottom Gutter ({layout.gutterBottom}px)
        </Text>
      </View>

      {/* Info Box */}
      <View style={styles.infoBox}>
        <Text style={styles.infoText}>Layout Debug (Dev Only)</Text>
        <Text style={styles.infoText}>Card: {layout.cardW}×{layout.cardH}px</Text>
        <Text style={styles.infoText}>Window: {windowHeight}px</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10000, // Above everything
  },
  line: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  lineOrange: {
    backgroundColor: 'rgba(255, 165, 0, 0.8)',
  },
  lineGreen: {
    backgroundColor: 'rgba(0, 255, 0, 0.8)',
  },
  linePurple: {
    backgroundColor: 'rgba(138, 43, 226, 0.8)',
  },
  lineRed: {
    backgroundColor: 'rgba(255, 0, 0, 0.8)',
  },
  label: {
    fontSize: 10,
    fontWeight: 'bold',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
  },
  labelOrange: {
    backgroundColor: 'rgba(255, 165, 0, 0.95)',
    color: '#000',
  },
  labelGreen: {
    backgroundColor: 'rgba(0, 255, 0, 0.95)',
    color: '#000',
  },
  labelPurple: {
    backgroundColor: 'rgba(138, 43, 226, 0.95)',
    color: '#fff',
  },
  labelRed: {
    backgroundColor: 'rgba(255, 0, 0, 0.95)',
    color: '#fff',
  },
  infoBox: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  infoText: {
    color: '#fff',
    fontSize: 10,
    fontFamily: 'monospace',
    lineHeight: 14,
  },
});
