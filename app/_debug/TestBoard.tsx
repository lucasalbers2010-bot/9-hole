/**
 * Minimal layout test - NO game logic, just sizing
 * Tests if 2 grids (4×4 each) + center deck/discard fit on screen
 */
import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TestBoard() {
  const insets = useSafeAreaInsets();
  const [boardHeight, setBoardHeight] = useState(0);

  const layout = useMemo(() => {
    const { width, height } = Dimensions.get('window');
    const gap = 8;

    // Calculations matching solo-game.tsx
    const headerHeight = 60 + insets.top;
    const bottomSafeArea = insets.bottom || 20;
    const availableHeight = height - headerHeight - bottomSafeArea;

    // UI overhead: 2 score displays + center padding + labels + section padding
    const scoreDisplayHeight = 60;
    const centerBandPadding = 40;
    const pileLabelsHeight = 20;
    const sectionPadding = 15;
    const uiOverhead = scoreDisplayHeight * 2 + centerBandPadding + pileLabelsHeight + sectionPadding * 2;

    // Calculate card height: 5 card heights + 6 gaps
    const cardVerticalSpace = availableHeight - uiOverhead;
    const maxCardHeightFromVertical = (cardVerticalSpace - gap * 6) / 5;

    // Calculate from horizontal constraint (4 cards across + 3 gaps)
    const maxCardWidthFromHorizontal = (width - gap * 3 - 40) / 4;

    // Aspect ratio: height/width = 95/70 ≈ 1.357
    const aspectRatio = 95 / 70;

    const cardWidthFromHeight = maxCardHeightFromVertical / aspectRatio;
    const cardWidth = Math.min(maxCardWidthFromHorizontal, cardWidthFromHeight);
    const cardHeight = cardWidth * aspectRatio;

    // Apply minimum size
    const minCardWidth = 50;
    const minCardHeight = minCardWidth * aspectRatio;

    const finalCardWidth = Math.max(minCardWidth, Math.floor(cardWidth));
    const finalCardHeight = Math.max(minCardHeight, Math.floor(cardHeight));

    // Calculate scale if needed
    const totalHeight =
      scoreDisplayHeight * 2 +
      finalCardHeight * 5 +
      gap * 6 +
      centerBandPadding +
      pileLabelsHeight +
      sectionPadding * 2;

    let scale = 1;
    if (totalHeight > availableHeight) {
      scale = availableHeight / totalHeight;
      scale = Math.max(0.75, scale);
    }

    const scaledCardWidth = Math.floor(finalCardWidth * scale);
    const scaledCardHeight = Math.floor(finalCardHeight * scale);

    return {
      cardWidth: scaledCardWidth,
      cardHeight: scaledCardHeight,
      gap,
      scale,
      needsScroll: scale < 0.95,
      availableHeight,
    };
  }, [insets]);

  const Card = ({ text }: { text: string }) => (
    <View style={[styles.card, {
      width: layout.cardWidth,
      height: layout.cardHeight,
      borderRadius: 8,
    }]}>
      <Text style={[styles.cardText, { fontSize: Math.floor(layout.cardWidth * 0.45) }]}>
        {text}
      </Text>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <Text style={styles.headerText}>Layout Test - Minimal Repro</Text>
      </View>

      {/* Scrollable Board */}
      <ScrollView
        style={styles.scroll}
        scrollEnabled={layout.needsScroll}
        showsVerticalScrollIndicator={layout.needsScroll}
      >
        <View
          style={styles.board}
          onLayout={(e) => {
            const { height } = e.nativeEvent.layout;
            setBoardHeight(height);
            console.log('📦 TEST BOARD HEIGHT:', height);
          }}
        >
          {/* AI Grid */}
          <View style={styles.section}>
            <Text style={styles.label}>AI (Score: 0)</Text>
            <View style={[styles.row, { gap: layout.gap }]}>
              <Card text="5" /><Card text="2" /><Card text="?" /><Card text="?" />
            </View>
            <View style={[styles.row, { gap: layout.gap, marginTop: layout.gap }]}>
              <Card text="?" /><Card text="?" /><Card text="?" /><Card text="?" />
            </View>
          </View>

          {/* Center Piles */}
          <View style={[styles.centerSection, { gap: 20, paddingVertical: 20 }]}>
            <View style={{ alignItems: 'center' }}>
              <Card text="🂠" />
              <Text style={styles.pileLabel}>Deck (119)</Text>
            </View>
            <View style={{ alignItems: 'center' }}>
              <Card text="4" />
              <Text style={styles.pileLabel}>Discard</Text>
            </View>
          </View>

          {/* Player Grid */}
          <View style={styles.section}>
            <Text style={styles.label}>YOU (Score: 0)</Text>
            <View style={[styles.row, { gap: layout.gap }]}>
              <Card text="?" /><Card text="?" /><Card text="?" /><Card text="?" />
            </View>
            <View style={[styles.row, { gap: layout.gap, marginTop: layout.gap }]}>
              <Card text="?" /><Card text="?" /><Card text="?" /><Card text="?" />
            </View>
          </View>

          {/* Debug Overlay */}
          <View style={styles.debugOverlay}>
            <Text style={styles.debugText}>
              Board: {boardHeight}px | Available: {layout.availableHeight}px
            </Text>
            <Text style={styles.debugText}>
              Scale: {layout.scale.toFixed(2)} | Scroll: {layout.needsScroll ? 'YES' : 'NO'}
            </Text>
            <Text style={styles.debugText}>
              Cards: {layout.cardWidth}×{layout.cardHeight} | Gap: {layout.gap}
            </Text>
            <Text style={styles.debugText}>
              Insets: top={insets.top} bottom={insets.bottom}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  header: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#D4AF37',
  },
  headerText: {
    color: '#D4AF37',
    fontSize: 20,
    fontWeight: 'bold',
  },
  scroll: {
    flex: 1,
  },
  board: {
    paddingVertical: 10,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 15,
  },
  label: {
    color: '#4ade80',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  centerSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: '#2a2a2a',
  },
  card: {
    backgroundColor: '#8B0000',
    borderWidth: 2,
    borderColor: '#D4AF37',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  pileLabel: {
    color: '#9ca3af',
    fontSize: 11,
    marginTop: 5,
    textAlign: 'center',
  },
  debugOverlay: {
    backgroundColor: 'rgba(0,255,0,0.9)',
    margin: 10,
    padding: 10,
    borderRadius: 8,
  },
  debugText: {
    color: '#000',
    fontSize: 11,
    fontFamily: 'monospace',
  },
});
