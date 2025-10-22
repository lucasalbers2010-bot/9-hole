// @ts-nocheck
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface AudioContextType {
  playCardShuffle: () => void;
  playCardFlip: () => void;
  playCardPlace: () => void;
  playSuccess: () => void;
  playError: () => void;
  playClick: () => void;
  playYourTurn: () => void;
  unlockAudio: () => void;
  updateSettings: (settings: UserAudioSettings) => void;
  settings: UserAudioSettings;
  isReady: boolean;
}

interface UserAudioSettings {
  music_volume: number;
  sound_volume: number;
  sounds_enabled: boolean;
  music_enabled: boolean;
}

const AudioContext = createContext<AudioContextType | null>(null);

export const AudioProvider = ({ children }: { children: React.ReactNode }) => {
  const [settings, setSettings] = useState<UserAudioSettings>({
    music_volume: 50,
    sound_volume: 65,
    sounds_enabled: true,
    music_enabled: true,
  });

  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const soundBuffers = useRef<Map<string, AudioBuffer>>(new Map());
  const audioNodes = useRef<Set<AudioBufferSourceNode>>(new Set());

  // Sound URLs optimized for mobile (compressed, 44.1kHz)
  const soundUrls = {
    shuffle: "https://assets.mixkit.co/active_storage/sfx/2004/2004-preview.mp3",
    flip: "https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3",
    place: "https://assets.mixkit.co/active_storage/sfx/2573/2573-preview.mp3",
    success: "https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3",
    error: "https://assets.mixkit.co/active_storage/sfx/2955/2955-preview.mp3",
    click: "https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3",
    yourTurn: "https://assets.mixkit.co/active_storage/sfx/1446/1446-preview.mp3",
  };

  useEffect(() => {
    // Load user settings
    const loadSettings = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("users")
        .select("music_volume, sound_volume, sounds_enabled, music_enabled")
        .eq("id", user.id)
        .single();

      if (data) {
        setSettings({
          music_volume: data.music_volume ?? 50,
          sound_volume: data.sound_volume ?? 65,
          sounds_enabled: data.sounds_enabled ?? true,
          music_enabled: data.music_enabled ?? true,
        });
      }
    };

    loadSettings();
  }, []);

  // iOS Audio Unlock - must be called on user interaction
  const unlockAudio = async () => {
    if (audioUnlocked) return;
    
    try {
      // Create Web Audio API context for better iOS support
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContextClass();
      }

      // Resume context if suspended (iOS requirement)
      if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      // Create and play silent buffer to unlock iOS audio
      const buffer = audioContextRef.current.createBuffer(1, 1, 22050);
      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContextRef.current.destination);
      source.start(0);

      setAudioUnlocked(true);

      // Pre-decode all sound effects for instant playback
      const decodePromises = Object.entries(soundUrls).map(async ([key, url]) => {
        try {
          const response = await fetch(url);
          const arrayBuffer = await response.arrayBuffer();
          const audioBuffer = await audioContextRef.current!.decodeAudioData(arrayBuffer);
          soundBuffers.current.set(key, audioBuffer);
        } catch (error) {
          console.warn(`Failed to decode ${key}:`, error);
        }
      });

      await Promise.all(decodePromises);
      setIsReady(true);

      // Initialize background music
      if (!musicRef.current) {
        musicRef.current = new Audio("https://assets.mixkit.co/music/preview/mixkit-relaxing-walk-in-the-country-23.mp3");
        musicRef.current.loop = true;
        musicRef.current.volume = settings.music_volume / 100;
        musicRef.current.preload = "auto";
      }

      // Try to play music if enabled
      if (settings.music_enabled && musicRef.current) {
        musicRef.current.play().catch(() => {});
      }
    } catch (error) {
      console.warn('Audio unlock failed:', error);
    }
  };

  useEffect(() => {
    if (!musicRef.current || !audioUnlocked) return;

    if (settings.music_enabled && musicRef.current.paused) {
      musicRef.current.play().catch(() => {});
    } else if (!settings.music_enabled && !musicRef.current.paused) {
      musicRef.current.pause();
    }

    musicRef.current.volume = settings.music_volume / 100;
  }, [settings.music_enabled, settings.music_volume, audioUnlocked]);

  const playSound = (soundKey: string) => {
    if (!settings.sounds_enabled || !audioUnlocked || !audioContextRef.current || !isReady) return;

    const buffer = soundBuffers.current.get(soundKey);
    if (!buffer) return;

    try {
      // Clean up old nodes (prevent memory leak)
      if (audioNodes.current.size > 10) {
        const oldest = Array.from(audioNodes.current)[0];
        oldest.stop();
        audioNodes.current.delete(oldest);
      }

      // Create new source node
      const source = audioContextRef.current.createBufferSource();
      source.buffer = buffer;

      // Create gain node for volume control
      const gainNode = audioContextRef.current.createGain();
      gainNode.gain.value = settings.sound_volume / 100;

      // Apply dynamic range compression
      const compressor = audioContextRef.current.createDynamicsCompressor();
      compressor.threshold.value = -24;
      compressor.knee.value = 30;
      compressor.ratio.value = 3;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.25;

      // Optional: Add spatial audio for card flips
      let panner;
      if (soundKey === 'flip') {
        panner = audioContextRef.current.createStereoPanner();
        panner.pan.value = (Math.random() - 0.5) * 0.2; // Slight L-R panning
      }

      // Connect nodes
      source.connect(gainNode);
      gainNode.connect(panner || compressor);
      (panner || gainNode).connect(compressor);
      compressor.connect(audioContextRef.current.destination);

      // Play and track
      source.start(0);
      audioNodes.current.add(source);

      // Auto-cleanup
      source.onended = () => {
        audioNodes.current.delete(source);
      };
    } catch (error) {
      console.warn('Sound playback failed:', error);
    }
  };

  const playCardShuffle = () => playSound("shuffle");
  const playCardFlip = () => playSound("flip");
  const playCardPlace = () => playSound("place");
  const playSuccess = () => playSound("success");
  const playError = () => playSound("error");
  const playClick = () => playSound("click");
  const playYourTurn = () => playSound("yourTurn");

  const updateSettings = (newSettings: UserAudioSettings) => {
    setSettings(newSettings);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      audioNodes.current.forEach(node => {
        try {
          node.stop();
        } catch {}
      });
      audioNodes.current.clear();
      
      if (musicRef.current) {
        musicRef.current.pause();
        musicRef.current = null;
      }
      
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  return (
    <AudioContext.Provider
      value={{
        playCardShuffle,
        playCardFlip,
        playCardPlace,
        playSuccess,
        playError,
        playClick,
        playYourTurn,
        unlockAudio,
        updateSettings,
        settings,
        isReady,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
};

export const useAudio = () => {
  const context = useContext(AudioContext);
  if (!context) {
    throw new Error("useAudio must be used within AudioProvider");
  }
  return context;
};
