import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Trophy, Users, Copy, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import nineHoleLogo from '@/assets/vintage-logo.png';
import victoryDog from '@/assets/victory-dog.jpg';

interface Tournament {
  id: string;
  tournament_code: string;
  family_a_name: string;
  family_b_name: string;
  status: string;
  family_a_champion_id: string | null;
  family_b_champion_id: string | null;
  winner_family: string | null;
}

interface Player {
  id: string;
  user_id: string;
  family_side: string;
  player_name: string;
  is_champion: boolean;
}

const FamilyTournament = () => {
  const { tournamentId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTournamentData();
    const subscription = subscribeTournamentUpdates();
    return () => {
      subscription?.unsubscribe();
    };
  }, [tournamentId]);

  const loadTournamentData = async () => {
    try {
      const { data: tournamentData, error: tournamentError } = await supabase
        .from('family_tournaments')
        .select('*')
        .eq('id', tournamentId)
        .single();

      if (tournamentError) throw tournamentError;
      setTournament(tournamentData);

      const { data: playersData, error: playersError } = await supabase
        .from('family_tournament_players')
        .select('*')
        .eq('tournament_id', tournamentId);

      if (playersError) throw playersError;
      setPlayers(playersData || []);
    } catch (error: any) {
      console.error('Error loading tournament:', error);
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const subscribeTournamentUpdates = () => {
    const channel = supabase
      .channel(`tournament:${tournamentId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'family_tournaments',
          filter: `id=eq.${tournamentId}`,
        },
        () => {
          loadTournamentData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'family_tournament_players',
          filter: `tournament_id=eq.${tournamentId}`,
        },
        () => {
          loadTournamentData();
        }
      )
      .subscribe();

    return channel;
  };

  const copyCode = () => {
    navigator.clipboard.writeText(tournament?.tournament_code || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: 'Code copied!',
      description: 'Share it with your opponents',
    });
  };

  const familyAPlayers = players.filter(p => p.family_side === 'family_a');
  const familyBPlayers = players.filter(p => p.family_side === 'family_b');

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-evening-navy via-background to-fairway-green/20 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-clubhouse-gold/20 border-t-clubhouse-gold rounded-full animate-spin mx-auto mb-4" />
          <p className="text-lg elegant-text">Loading tournament...</p>
        </div>
      </div>
    );
  }

  if (!tournament) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-evening-navy via-background to-fairway-green/20 flex items-center justify-center">
        <Card className="glass-panel p-8 max-w-md text-center">
          <Trophy className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-2xl font-bold elegant-text mb-2">Tournament not found</h2>
          <Button onClick={() => navigate('/family-trophy')} className="mt-4">
            Back to Family Trophy
          </Button>
        </Card>
      </div>
    );
  }

  // Victory Screen
  if (tournament.status === 'completed' && tournament.winner_family) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-evening-navy via-background to-fairway-green/20 p-4 safe-areas flex items-center justify-center">
        <Card className="glass-panel p-8 max-w-2xl w-full">
          <div className="text-center">
            <img 
              src={victoryDog} 
              alt="Victory" 
              className="w-48 h-48 mx-auto rounded-full object-cover mb-6 ring-4 ring-clubhouse-gold shadow-2xl"
            />
            <Trophy className="w-20 h-20 mx-auto mb-4 text-clubhouse-gold animate-pulse" />
            <h1 className="text-5xl font-bold elegant-text mb-4 premium-text">
              Champions!
            </h1>
            <h2 className="text-3xl font-bold elegant-text mb-6">
              {tournament.winner_family}
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              The trophy belongs to your family!
            </p>
            <div className="flex gap-4 justify-center">
              <Button onClick={() => navigate('/family-trophy')} className="premium-button">
                New Tournament
              </Button>
              <Button onClick={() => navigate('/home')} variant="outline">
                Home
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-evening-navy via-background to-fairway-green/20 p-4 safe-areas">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/family-trophy')}
            className="text-white hover:text-clubhouse-gold"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <img src={nineHoleLogo} alt="9-Hole" className="h-12" />
        </div>

        {/* Tournament Code */}
        <Card className="glass-panel p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm text-muted-foreground mb-1">Tournament Code</h2>
              <p className="text-3xl font-bold tracking-widest elegant-text">{tournament.tournament_code}</p>
            </div>
            <Button onClick={copyCode} variant="outline" size="sm">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span className="ml-2">{copied ? 'Copied!' : 'Copy'}</span>
            </Button>
          </div>
        </Card>

        {/* Tournament Bracket */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          {/* Family A */}
          <Card className="glass-panel p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-2xl font-bold elegant-text premium-text">{tournament.family_a_name}</h3>
              <Badge variant="outline" className="text-clubhouse-gold border-clubhouse-gold">
                <Users className="w-3 h-3 mr-1" />
                {familyAPlayers.length}
              </Badge>
            </div>
            <div className="space-y-2">
              {familyAPlayers.map(player => (
                <div 
                  key={player.id}
                  className={`p-3 rounded-lg ${
                    player.is_champion 
                      ? 'bg-clubhouse-gold/20 border border-clubhouse-gold' 
                      : 'bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{player.player_name}</span>
                    {player.is_champion && (
                      <Trophy className="w-4 h-4 text-clubhouse-gold" />
                    )}
                  </div>
                </div>
              ))}
              {familyAPlayers.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Waiting for players...
                </p>
              )}
            </div>
          </Card>

          {/* Family B */}
          <Card className="glass-panel p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-2xl font-bold elegant-text premium-text">{tournament.family_b_name}</h3>
              <Badge variant="outline" className="text-brand-cyan border-brand-cyan">
                <Users className="w-3 h-3 mr-1" />
                {familyBPlayers.length}
              </Badge>
            </div>
            <div className="space-y-2">
              {familyBPlayers.map(player => (
                <div 
                  key={player.id}
                  className={`p-3 rounded-lg ${
                    player.is_champion 
                      ? 'bg-brand-cyan/20 border border-brand-cyan' 
                      : 'bg-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{player.player_name}</span>
                    {player.is_champion && (
                      <Trophy className="w-4 h-4 text-brand-cyan" />
                    )}
                  </div>
                </div>
              ))}
              {familyBPlayers.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Waiting for players...
                </p>
              )}
            </div>
          </Card>
        </div>

        {/* Status */}
        <Card className="glass-panel p-6 text-center">
          <Badge className="mb-4" variant="secondary">
            {tournament.status}
          </Badge>
          <p className="text-muted-foreground">
            {tournament.status === 'waiting' && 'Waiting for all players to join...'}
            {tournament.status === 'family_a_playing' && `${tournament.family_a_name} is playing their tournament`}
            {tournament.status === 'family_b_playing' && `${tournament.family_b_name} is playing their tournament`}
            {tournament.status === 'finals' && 'Final match in progress!'}
          </p>
        </Card>
      </div>
    </div>
  );
};

export default FamilyTournament;
