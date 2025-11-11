// @ts-nocheck - Database types regenerating
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useAudio } from "@/hooks/useAudio";
import { ArrowLeft, Upload, User, LogOut, Loader2, Volume2, VolumeX, Music, DollarSign, ShieldAlert } from "lucide-react";
import nineHoleLogo from "@/assets/vintage-logo.png";

const Settings = () => {
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const MAX_DISPLAY_NAME_LENGTH = 30;
  const [musicVolume, setMusicVolume] = useState(50);
  const [soundVolume, setSoundVolume] = useState(70);
  const [soundsEnabled, setSoundsEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [profanityFilter, setProfanityFilter] = useState(true);
  const [wagersEnabled, setWagersEnabled] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const audio = useAudio();

  useEffect(() => {
    const loadProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      const { data } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (data) {
        setDisplayName(data.display_name || "");
        setAvatarUrl(data.avatar_url || "");
        setMusicVolume(data.music_volume ?? 50);
        setSoundVolume(data.sound_volume ?? 70);
        setSoundsEnabled(data.sounds_enabled ?? true);
        setMusicEnabled(data.music_enabled ?? true);
        setProfanityFilter(data.profanity_filter ?? true);
        setWagersEnabled(data.wagers_enabled ?? false);
      }
    };

    loadProfile();
  }, [navigate]);

  const uploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Image must be less than 5MB",
      });
      return;
    }

    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const fileExt = file.name.split(".").pop();
      const fileName = `${user.id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("avatars")
        .getPublicUrl(fileName);

      setAvatarUrl(publicUrl);
      toast({
        title: "Success",
        description: "Avatar uploaded successfully!",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!displayName.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Display name cannot be empty",
      });
      return;
    }

    if (displayName.length > MAX_DISPLAY_NAME_LENGTH) {
      toast({
        variant: "destructive",
        title: "Error",
        description: `Display name must be ${MAX_DISPLAY_NAME_LENGTH} characters or less`,
      });
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("users")
        .update({
          display_name: displayName.trim(),
          avatar_url: avatarUrl,
          music_volume: musicVolume,
          sound_volume: soundVolume,
          sounds_enabled: soundsEnabled,
          music_enabled: musicEnabled,
          profanity_filter: profanityFilter,
          wagers_enabled: wagersEnabled,
        })
        .eq("id", user.id);

      if (error) throw error;

      // Update audio settings in real-time
      audio.updateSettings({
        music_volume: musicVolume,
        sound_volume: soundVolume,
        sounds_enabled: soundsEnabled,
        music_enabled: musicEnabled,
      });

      toast({
        title: "Success",
        description: "Settings saved successfully!",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  return (
    <div className="min-h-screen p-4 bg-gradient-to-br from-evening-navy via-background to-fairway-green/20">
      <div className="max-w-2xl mx-auto pt-20 space-y-6">
        <div className="flex items-center gap-2 sm:gap-3 mb-4">
          <Button
            variant="ghost"
            onClick={() => navigate("/home")}
            className="text-premium-cream hover:text-clubhouse-gold p-1 sm:p-2"
          >
            <ArrowLeft className="w-4 h-4 mr-1 sm:mr-2" />
            <span className="text-sm sm:text-base">Back to Home</span>
          </Button>
          <img 
            src={nineHoleLogo} 
            alt="Nine Hole" 
            className="w-12 h-12 sm:w-16 sm:h-16 object-contain" 
          />
        </div>

        <Card className="p-6 md:p-8 glass-panel space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-playfair font-bold elegant-text">Settings</h1>
            <p className="text-muted-foreground">Customize your experience</p>
          </div>

          <div className="space-y-6">
            {/* Profile Section */}
            <div className="space-y-4">
              <h2 className="text-xl font-playfair font-bold elegant-text flex items-center gap-2">
                <User className="w-5 h-5 text-clubhouse-gold" />
                Profile
              </h2>
              
              <div className="flex flex-col items-center gap-4">
                <div className="relative group">
                  <div className="w-32 h-32 rounded-full overflow-hidden bg-evening-navy/50 border-2 border-clubhouse-gold shadow-green-glow">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <User className="w-16 h-16 text-clubhouse-gold" />
                      </div>
                    )}
                  </div>
                  <label className="absolute bottom-0 right-0 p-2 rounded-full bg-gradient-to-br from-fairway-green to-accent cursor-pointer shadow-green-glow hover:scale-110 transition-transform">
                    <Upload className="w-5 h-5 text-premium-cream" />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={uploadAvatar}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>
                {uploading && (
                  <div className="flex items-center gap-2 text-sm text-clubhouse-gold">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Uploading...</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="display-name" className="text-sm font-medium">
                  Display Name
                </Label>
                <Input
                  id="display-name"
                  value={displayName}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value.length <= MAX_DISPLAY_NAME_LENGTH) {
                      setDisplayName(value);
                    }
                  }}
                  placeholder="Enter your name"
                  maxLength={MAX_DISPLAY_NAME_LENGTH}
                  className="bg-input/50 border-border/50 h-12 text-base"
                />
                <div className="flex justify-between items-center text-xs">
                  <p className="text-muted-foreground">
                    Get creative! Emojis are welcome 🎯⛳
                  </p>
                  <p className={`${
                    displayName.length > MAX_DISPLAY_NAME_LENGTH * 0.9 
                      ? 'text-sunset-amber' 
                      : 'text-muted-foreground'
                  }`}>
                    {displayName.length}/{MAX_DISPLAY_NAME_LENGTH}
                  </p>
                </div>
              </div>
            </div>

            <Separator className="bg-border/50" />

            {/* Audio Settings */}
            <div className="space-y-4">
              <h2 className="text-xl font-playfair font-bold elegant-text flex items-center gap-2">
                <Music className="w-5 h-5 text-clubhouse-gold" />
                Audio
              </h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="music-enabled" className="text-base flex items-center gap-2">
                    <Music className="w-4 h-4" />
                    Background Music
                  </Label>
                  <Switch
                    id="music-enabled"
                    checked={musicEnabled}
                    onCheckedChange={setMusicEnabled}
                  />
                </div>

                {musicEnabled && (
                  <div className="space-y-2 pl-6 animate-in slide-in-from-top-2">
                    <Label className="text-sm text-muted-foreground">Music Volume</Label>
                    <Slider
                      value={[musicVolume]}
                      onValueChange={([value]) => setMusicVolume(value)}
                      max={100}
                      step={1}
                      className="w-full"
                    />
                    <div className="text-xs text-muted-foreground text-right">{musicVolume}%</div>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <Label htmlFor="sounds-enabled" className="text-base flex items-center gap-2">
                    {soundsEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    Sound Effects
                  </Label>
                  <Switch
                    id="sounds-enabled"
                    checked={soundsEnabled}
                    onCheckedChange={setSoundsEnabled}
                  />
                </div>

                {soundsEnabled && (
                  <div className="space-y-2 pl-6 animate-in slide-in-from-top-2">
                    <Label className="text-sm text-muted-foreground">Effects Volume</Label>
                    <Slider
                      value={[soundVolume]}
                      onValueChange={([value]) => setSoundVolume(value)}
                      max={100}
                      step={1}
                      className="w-full"
                    />
                    <div className="text-xs text-muted-foreground text-right">{soundVolume}%</div>
                  </div>
                )}
              </div>
            </div>

            <Separator className="bg-border/50" />

            {/* Content & Gameplay */}
            <div className="space-y-4">
              <h2 className="text-xl font-playfair font-bold elegant-text flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-clubhouse-gold" />
                Content & Gameplay
              </h2>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="profanity-filter" className="text-base">Profanity Filter</Label>
                    <p className="text-xs text-muted-foreground">Filter inappropriate language in chat</p>
                  </div>
                  <Switch
                    id="profanity-filter"
                    checked={profanityFilter}
                    onCheckedChange={setProfanityFilter}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="wagers-enabled" className="text-base flex items-center gap-2">
                      <DollarSign className="w-4 h-4" />
                      Enable Wagers
                    </Label>
                    <p className="text-xs text-muted-foreground">Allow betting in games</p>
                  </div>
                  <Switch
                    id="wagers-enabled"
                    checked={wagersEnabled}
                    onCheckedChange={setWagersEnabled}
                  />
                </div>
              </div>
            </div>

            <Separator className="bg-border/50" />

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 btn-premium h-12 text-lg"
              >
                {saving ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save All Changes"
                )}
              </Button>
              <Button
                onClick={handleLogout}
                variant="outline"
                className="flex-1 h-12 text-lg border-sunset-amber/50 text-sunset-amber hover:bg-sunset-amber/10"
              >
                <LogOut className="mr-2 h-5 w-5" />
                Sign Out
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Settings;
