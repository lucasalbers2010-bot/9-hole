/**
 * ScoreCard Component - Between-hole score display
 * Matches Play Nine's score card screen with table layout
 * Pure read from store - NO scoring logic here
 */

import React, { useCallback, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { CARD_COLORS } from '../lib/anim';
import { useGameStore, __storeId } from '../../lib/state/gameStore';
import { type } from '../../lib/theme/typography';

interface Player {
  name: string;
  holeScores: number[];
  totalScore: number;
}

interface ScoreCardProps {
  currentHole: number;
  totalHoles: number;
  playerName: string;
  aiName: string;
  onContinue: () => void;
}

export default function ScoreCard({
  currentHole,
  totalHoles,
  playerName,
  aiName,
  onContinue,
}: ScoreCardProps) {
  // Read scores directly from centralized store (single source of truth)
  const humanHoleScores = useGameStore(s => s.humanHoleScores);
  const aiHoleScores = useGameStore(s => s.aiHoleScores);
  const version = useGameStore(s => s.scoreWriteVersion);

  // Log scores on focus for debugging
  useEffect(() => {
    if (__DEV__) {
      console.log('[SCORECARD FOCUS]', {
        version,
        human: humanHoleScores,
        ai: aiHoleScores,
        storeId: __storeId
      });
    }
  }, [version, humanHoleScores, aiHoleScores]);

  // Dev guard: detect NaN/invalid values
  const mismatch = humanHoleScores.some((v, i) => typeof v === 'number' && Number.isNaN(v))
                 || aiHoleScores.some((v, i) => typeof v === 'number' && Number.isNaN(v));

  if (__DEV__ && mismatch) {
    console.warn('[SCORING MISMATCH] Detected NaN/invalid value on scorecard arrays');
  }

  // Build players array from store data
  const players: Player[] = [
    {
      name: playerName,
      holeScores: humanHoleScores,
      totalScore: humanHoleScores.filter(s => typeof s === 'number').reduce((sum, s) => sum + s, 0),
    },
    {
      name: aiName,
      holeScores: aiHoleScores,
      totalScore: aiHoleScores.filter(s => typeof s === 'number').reduce((sum, s) => sum + s, 0),
    },
  ];

  // Dev logging: show what will be rendered
  if (__DEV__) {
    console.log('[SCORECARD RENDER]', {
      players: players.map(p => ({ name: p.name, scores: p.holeScores, total: p.totalScore }))
    });
  }

  // Sort players by total score (lowest first) for ranking
  const sortedPlayers = [...players].sort((a, b) => a.totalScore - b.totalScore);

  const getRankBadge = (index: number) => {
    const ranks = ['1st', '2nd', '3rd', '4th'];
    return ranks[index] || `${index + 1}th`;
  };

  const getRankColor = (index: number) => {
    const colors = ['#D4AF37', '#C0C0C0', '#CD7F32', '#8B7355']; // Gold, Silver, Bronze, Brown
    return colors[index] || '#666';
  };

  return (
    <View style={styles.overlay}>
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={[type.holeTitle, { color: CARD_COLORS.STROKE_COLOR, textShadowColor: '#000', textShadowOffset: { width: 2, height: 2 }, textShadowRadius: 4 }]}>Score Card</Text>
        </View>

        {/* Score Table */}
        <View style={styles.table}>
          {/* Header Row */}
          <View style={styles.row}>
            <View style={[styles.cell, styles.holeCell]}>
              <Text style={[type.playerName, { fontSize: 14, color: '#fff' }]}>Hole</Text>
            </View>
            {players.map((player, idx) => (
              <View key={idx} style={[styles.cell, styles.playerCell]}>
                <Text style={[type.playerName, { fontSize: 14, color: '#fff' }]} numberOfLines={1}>{player.name}</Text>
              </View>
            ))}
          </View>

          {/* Hole Rows */}
          {Array.from({ length: totalHoles }, (_, i) => i + 1).map((hole) => (
            <View key={hole} style={styles.row}>
              <View style={[styles.cell, styles.holeCell]}>
                <Text style={[type.uiLabel, { fontSize: 14, color: CARD_COLORS.STROKE_COLOR }]}>🚩 {hole}</Text>
              </View>
              {players.map((player, idx) => (
                <View key={idx} style={[styles.cell, styles.scoreCell]}>
                  <Text style={[type.uiLabel, { fontSize: 16, color: '#fff' }]}>
                    {player.holeScores[hole - 1] !== undefined
                      ? player.holeScores[hole - 1]
                      : '-'}
                  </Text>
                </View>
              ))}
            </View>
          ))}

          {/* Total Row */}
          <View style={[styles.row, styles.totalRow]}>
            <View style={[styles.cell, styles.holeCell]}>
              <Text style={[type.playerName, { fontSize: 14, color: CARD_COLORS.STROKE_COLOR }]}>Game Total</Text>
            </View>
            {players.map((player, idx) => (
              <View key={idx} style={[styles.cell, styles.scoreCell]}>
                <Text style={[type.playerName, { fontSize: 18, color: CARD_COLORS.STROKE_COLOR }]}>{player.totalScore}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Ranking Badges */}
        <View style={styles.rankings}>
          {sortedPlayers.slice(0, 3).map((player, index) => (
            <View
              key={index}
              style={[styles.rankBadge, { backgroundColor: getRankColor(index) }]}
            >
              <Text style={[type.playerName, { fontSize: 24, color: '#fff', textShadowColor: '#000', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 2 }]}>{getRankBadge(index)}</Text>
              <Text style={[type.small, { color: '#fff', marginTop: 5 }]} numberOfLines={1}>{player.name}</Text>
            </View>
          ))}
        </View>

        {/* Continue Button */}
        <TouchableOpacity style={styles.button} onPress={onContinue}>
          <Text style={[type.strokesLabel, { fontSize: 20, color: '#1a1a1a' }]}>
            {currentHole < totalHoles ? 'Next Hole' : 'View Final Results'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(26, 77, 26, 0.95)', // Semi-transparent green
    zIndex: 1000,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingTop: 60,
  },
  header: {
    backgroundColor: '#1a3d1a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: CARD_COLORS.STROKE_COLOR,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: CARD_COLORS.STROKE_COLOR,
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  table: {
    backgroundColor: '#1a3d1a',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: CARD_COLORS.STROKE_COLOR,
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#2a5d2a',
  },
  totalRow: {
    borderBottomWidth: 0,
    backgroundColor: '#0a2d0a',
  },
  cell: {
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderRightWidth: 1,
    borderRightColor: '#2a5d2a',
  },
  holeCell: {
    width: 80,
    backgroundColor: '#0a2d0a',
  },
  playerCell: {
    flex: 1,
    minWidth: 80,
  },
  scoreCell: {
    flex: 1,
    minWidth: 80,
  },
  headerText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  holeNumber: {
    color: CARD_COLORS.STROKE_COLOR,
    fontWeight: 'bold',
    fontSize: 14,
  },
  scoreText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  totalLabel: {
    color: CARD_COLORS.STROKE_COLOR,
    fontWeight: 'bold',
    fontSize: 14,
  },
  totalScore: {
    color: CARD_COLORS.STROKE_COLOR,
    fontSize: 18,
    fontWeight: 'bold',
  },
  rankings: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 30,
    gap: 10,
  },
  rankBadge: {
    flex: 1,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  rankText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  rankName: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 5,
  },
  button: {
    backgroundColor: CARD_COLORS.STROKE_COLOR,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonText: {
    color: '#1a1a1a',
    fontSize: 20,
    fontWeight: 'bold',
  },
});
