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
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const soundRefs = useRef<{ [key: string]: HTMLAudioElement }>({});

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
          sound_volume: data.sound_volume ?? 70,
          sounds_enabled: data.sounds_enabled ?? true,
          music_enabled: data.music_enabled ?? true,
        });
      }
    };

    loadSettings();
  }, []);

  // iOS Audio Unlock - must be called on user interaction
  const unlockAudio = () => {
    if (audioUnlocked) return;
    
    // Create and play silent audio to unlock iOS audio context
    const silentAudio = new Audio();
    silentAudio.src = "data:audio/mp3;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjU4Ljc2LjEwMAAAAAAAAAAAAAAA//tQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAAACAAABhADAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dXV1dX//////////////////////////////////////////////////////////////////8AAAAATGF2YzU4LjEzAAAAAAAAAAAAAAAAJAAAAAAAAAAAAYTs90hvAAAAAAAAAAAAAAAAAAAA//MUZAAAAAGkAAAAAAAAA0gAAAAATEFN";
    silentAudio.volume = 0.01;
    
    const playPromise = silentAudio.play();
    if (playPromise !== undefined) {
      playPromise.then(() => {
        setAudioUnlocked(true);
        // Now try to play background music if enabled
        if (settings.music_enabled && musicRef.current) {
          musicRef.current.play().catch(() => {});
        }
      }).catch(() => {});
    }
  };

  useEffect(() => {
    // Initialize background music
    if (!musicRef.current) {
      musicRef.current = new Audio();
      musicRef.current.loop = true;
      musicRef.current.volume = settings.music_volume / 100;
      musicRef.current.preload = "auto";
      // Using a free ambient golf course music URL
      musicRef.current.src = "https://assets.mixkit.co/music/preview/mixkit-relaxing-walk-in-the-country-23.mp3";
    }

    if (settings.music_enabled && musicRef.current.paused && audioUnlocked) {
      // Use a promise-based approach with better error handling
      const playPromise = musicRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Auto-play blocked - already handled by unlockAudio
        });
      }
    } else if (!settings.music_enabled && !musicRef.current.paused) {
      musicRef.current.pause();
    }

    musicRef.current.volume = settings.music_volume / 100;
  }, [settings.music_enabled, settings.music_volume, audioUnlocked]);

  const playSound = (soundKey: string, url: string) => {
    if (!settings.sounds_enabled) return;

    if (!soundRefs.current[soundKey]) {
      const audio = new Audio(url);
      audio.preload = "auto";
      soundRefs.current[soundKey] = audio;
    }

    const sound = soundRefs.current[soundKey];
    sound.volume = settings.sound_volume / 100;
    sound.currentTime = 0;
    
    const playPromise = sound.play();
    if (playPromise !== undefined) {
      playPromise.catch((error) => {
        // Only log in development
        if (process.env.NODE_ENV === 'development') {
          console.warn('Sound playback failed:', error);
        }
      });
    }
  };

  const playCardShuffle = () => {
    playSound("shuffle", "https://assets.mixkit.co/active_storage/sfx/2004/2004-preview.mp3");
  };

  const playCardFlip = () => {
    playSound("flip", "https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3");
  };

  const playCardPlace = () => {
    playSound("place", "https://assets.mixkit.co/active_storage/sfx/2573/2573-preview.mp3");
  };

  const playSuccess = () => {
    playSound("success", "https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3");
  };

  const playError = () => {
    playSound("error", "https://assets.mixkit.co/active_storage/sfx/2955/2955-preview.mp3");
  };

  const playClick = () => {
    playSound("click", "https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3");
  };

  const playYourTurn = () => {
    playSound("yourTurn", "https://assets.mixkit.co/active_storage/sfx/1446/1446-preview.mp3");
  };

  const updateSettings = (newSettings: UserAudioSettings) => {
    setSettings(newSettings);
  };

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
