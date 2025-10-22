import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Trophy, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import nineHoleLogo from '@/assets/vintage-logo.png';

const FamilyTrophy = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [mode, setMode] = useState<'menu' | 'create' | 'join'>('menu');
  const [familyName, setFamilyName] = useState('');
  const [tournamentCode, setTournamentCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreateTournament = async () => {
    if (!familyName.trim()) {
      toast({
        title: 'Family name required',
        description: 'Please enter your family name',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Generate tournament code
      const { data: codeData } = await supabase.rpc('generate_tournament_code');
      const code = codeData as string;

      // Create tournament
      const { data: tournament, error: tournamentError } = await supabase
        .from('family_tournaments')
        .insert({
          tournament_code: code,
          family_a_name: familyName,
          family_b_name: 'Waiting...',
          status: 'waiting',
        })
        .select()
        .single();

      if (tournamentError) throw tournamentError;

      // Add creator as first player
      const { error: playerError } = await supabase
        .from('family_tournament_players')
        .insert({
          tournament_id: tournament.id,
          user_id: user.id,
          family_side: 'family_a',
          player_name: user.email?.split('@')[0] || 'Player',
        });

      if (playerError) throw playerError;

      toast({
        title: 'Tournament created!',
        description: `Code: ${code}`,
      });

      navigate(`/family-tournament/${tournament.id}`);
    } catch (error: any) {
      console.error('Error creating tournament:', error);
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleJoinTournament = async () => {
    if (!tournamentCode.trim()) {
      toast({
        title: 'Code required',
        description: 'Please enter tournament code',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Find tournament
      const { data: tournament, error: findError } = await supabase
        .from('family_tournaments')
        .select('*')
        .eq('tournament_code', tournamentCode.toUpperCase())
        .single();

      if (findError) throw new Error('Tournament not found');

      // Check if user already in tournament
      const { data: existing } = await supabase
        .from('family_tournament_players')
        .select('*')
        .eq('tournament_id', tournament.id)
        .eq('user_id', user.id)
        .single();

      if (existing) {
        navigate(`/family-tournament/${tournament.id}`);
        return;
      }

      // Determine which family to join
      const { data: players } = await supabase
        .from('family_tournament_players')
        .select('family_side')
        .eq('tournament_id', tournament.id);

      const familyACount = players?.filter(p => p.family_side === 'family_a').length || 0;
      const familyBCount = players?.filter(p => p.family_side === 'family_b').length || 0;

      const familySide = familyBCount === 0 ? 'family_b' : (familyACount <= familyBCount ? 'family_a' : 'family_b');

      // Add player
      const { error: joinError } = await supabase
        .from('family_tournament_players')
        .insert({
          tournament_id: tournament.id,
          user_id: user.id,
          family_side: familySide,
          player_name: user.email?.split('@')[0] || 'Player',
        });

      if (joinError) throw joinError;

      toast({
        title: 'Joined tournament!',
        description: `You're on ${familySide === 'family_a' ? tournament.family_a_name : 'Family B'}`,
      });

      navigate(`/family-tournament/${tournament.id}`);
    } catch (error: any) {
      console.error('Error joining tournament:', error);
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-evening-navy via-background to-fairway-green/20 p-4 safe-areas">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => mode === 'menu' ? navigate('/home') : setMode('menu')}
            className="text-white hover:text-clubhouse-gold"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <img src={nineHoleLogo} alt="9-Hole" className="h-12" />
        </div>

        {/* Title */}
        <div className="text-center mb-8">
          <Trophy className="w-16 h-16 mx-auto mb-4 text-clubhouse-gold" />
          <h1 className="text-4xl font-bold elegant-text mb-2 text-white">
            Family Trophy
          </h1>
          <p className="text-muted-foreground">
            Compete for family glory!
          </p>
        </div>

        {mode === 'menu' && (
          <div className="grid gap-4 max-w-md mx-auto">
            <Card className="glass-panel p-8 hover:border-clubhouse-gold/50 transition-all cursor-pointer"
                  onClick={() => setMode('create')}>
              <div className="text-center">
                <Trophy className="w-12 h-12 mx-auto mb-4 text-clubhouse-gold" />
                <h2 className="text-2xl font-bold elegant-text mb-2">Create Tournament</h2>
                <p className="text-sm text-muted-foreground">
                  Start a new family tournament
                </p>
              </div>
            </Card>

            <Card className="glass-panel p-8 hover:border-brand-cyan/50 transition-all cursor-pointer"
                  onClick={() => setMode('join')}>
              <div className="text-center">
                <Users className="w-12 h-12 mx-auto mb-4 text-brand-cyan" />
                <h2 className="text-2xl font-bold elegant-text mb-2">Join Tournament</h2>
                <p className="text-sm text-muted-foreground">
                  Enter a tournament code to join
                </p>
              </div>
            </Card>
          </div>
        )}

        {mode === 'create' && (
          <Card className="glass-panel p-8 max-w-md mx-auto">
            <h2 className="text-2xl font-bold elegant-text mb-6">Create Tournament</h2>
            <div className="space-y-4">
              <div>
                <Label htmlFor="familyName">Your Family Name</Label>
                <Input
                  id="familyName"
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  placeholder="The Smiths"
                  className="mt-1"
                />
              </div>
              <Button
                onClick={handleCreateTournament}
                disabled={loading}
                className="w-full premium-button"
              >
                {loading ? 'Creating...' : 'Create Tournament'}
              </Button>
            </div>
          </Card>
        )}

        {mode === 'join' && (
          <Card className="glass-panel p-8 max-w-md mx-auto">
            <h2 className="text-2xl font-bold elegant-text mb-6">Join Tournament</h2>
            <div className="space-y-4">
              <div>
                <Label htmlFor="code">Tournament Code</Label>
                <Input
                  id="code"
                  value={tournamentCode}
                  onChange={(e) => setTournamentCode(e.target.value.toUpperCase())}
                  placeholder="ABC123"
                  className="mt-1 text-center text-2xl tracking-widest"
                  maxLength={6}
                />
              </div>
              <Button
                onClick={handleJoinTournament}
                disabled={loading}
                className="w-full premium-button"
              >
                {loading ? 'Joining...' : 'Join Tournament'}
              </Button>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default FamilyTrophy;
