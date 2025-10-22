import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import nineHoleLogo from "@/assets/vintage-logo.png";

const Rules = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen p-4 sm:p-8 bg-gradient-to-br from-evening-navy via-background to-fairway-green/20">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-2 sm:gap-4">
          <Button
            variant="ghost"
            onClick={() => navigate("/home")}
            className="text-premium-cream hover:text-clubhouse-gold p-1 sm:p-2"
          >
            <ArrowLeft className="w-4 h-4 mr-1 sm:mr-2" />
            <span className="text-sm sm:text-base">Back</span>
          </Button>
          <img 
            src={nineHoleLogo} 
            alt="Nine Hole" 
            className="w-12 h-12 sm:w-16 sm:h-16 object-contain" 
          />
          <h1 className="text-2xl sm:text-4xl font-bold elegant-text">Nine Hole Golf</h1>
        </div>

        <p className="text-lg text-premium-cream italic">
          The Card Game of Golf
        </p>

        {/* Rules of the Game */}
        <Card className="glass-panel p-6">
          <h2 className="text-2xl font-bold elegant-text mb-4 text-clubhouse-gold">
            Rules of the Game
          </h2>
          <p className="text-premium-cream leading-relaxed">
            Match wits and win! Object is to shoot the lowest score. After nine holes,
            the lowest score wins!
          </p>
          <p className="text-premium-cream leading-relaxed mt-3">
            Read rules through before starting. Don't miss the last section, "Shaving Off Strokes."
          </p>
        </Card>

        {/* Setting the Order of Play */}
        <Card className="glass-panel p-6">
          <h2 className="text-2xl font-bold elegant-text mb-4 text-clubhouse-gold">
            Setting the Order of Play
          </h2>
          <p className="text-premium-cream leading-relaxed">
            Players select a card, lowest card deals. For ties, reselect until tie is broken.
            Player seated to the dealer's left starts and play continues to pass clockwise.
          </p>
        </Card>

        {/* Preparing Your Course */}
        <Card className="glass-panel p-6">
          <h2 className="text-2xl font-bold elegant-text mb-4 text-clubhouse-gold">
            Preparing Your Course
          </h2>
          <p className="text-premium-cream leading-relaxed mb-3">
            Shuffle all cards (136 total). Card stroke values range from 0 (Mulligan) to 12
            (Out of Bounds) with ten of each card value. There are also six Hole-In-One
            cards valued at <strong>-5 strokes</strong>. The deck has been sized to support up to 6 players.
          </p>
          <p className="text-premium-cream leading-relaxed mb-3">
            Deal each player <strong>eight cards, facedown</strong>. Keeping cards face down,
            each player arranges cards into two rows of four cards across, creating an
            individual playing area.
          </p>
          <p className="text-premium-cream leading-relaxed">
            Place remaining cards in a facedown stack in the center. Turn over top card to
            form a discard pile.
          </p>
        </Card>

        {/* Teeing Off */}
        <Card className="glass-panel p-6">
          <h2 className="text-2xl font-bold elegant-text mb-4 text-clubhouse-gold">
            Teeing Off
          </h2>
          <p className="text-premium-cream leading-relaxed mb-3">
            All players tee off by <strong>turning over any two cards</strong>. The tee shot
            is the only time two cards are turned over.
          </p>
          <p className="text-premium-cream leading-relaxed mb-3">
            After teeing off (turning over two cards), the player to the left of dealer
            starts play. The player may choose to draw the top card from the deck or from
            the discard pile.
          </p>
          <div className="bg-background/30 p-4 rounded-lg mt-4 space-y-3">
            <p className="font-semibold text-sunset-amber">If the player draws from the deck:</p>
            <ul className="list-disc list-inside space-y-2 text-premium-cream ml-4">
              <li>Player may use the drawn card to replace either a face up or facedown card and discard the replaced card, OR</li>
              <li>Player may discard the drawn card and then turn over any facedown card</li>
            </ul>
            
            <p className="font-semibold text-sunset-amber mt-4">If the player draws from the discard pile:</p>
            <ul className="list-disc list-inside space-y-2 text-premium-cream ml-4">
              <li>Player may use the drawn card to replace either a face up or facedown card and discard the replaced card</li>
            </ul>
          </div>
          <p className="text-premium-cream leading-relaxed mt-4">
            After discarding, play passes clockwise to the next player.
          </p>
        </Card>

        {/* Advancing Down the Fairway */}
        <Card className="glass-panel p-6">
          <h2 className="text-2xl font-bold elegant-text mb-4 text-clubhouse-gold">
            Advancing Down the Fairway
          </h2>
          <p className="text-premium-cream leading-relaxed mb-3">
            Play continues in order with all players drawing, then turning over or replacing
            a card as they shoot for the lowest score.
          </p>
          <p className="text-premium-cream leading-relaxed font-semibold">
            Players must turn over or replace a card on every turn. A player may replace a
            face up card repeatedly, as long as one facedown card remains.
          </p>
          <p className="text-premium-cream leading-relaxed mt-3 italic">
            With some strategic thinking and a little luck of the draw, you can turn a wayward
            shot into a stroke of genius!
          </p>
        </Card>

        {/* Lining Up the Final Putt */}
        <Card className="glass-panel p-6">
          <h2 className="text-2xl font-bold elegant-text mb-4 text-clubhouse-gold">
            Lining Up the Final Putt
          </h2>
          <p className="text-premium-cream leading-relaxed">
            When a player has only one facedown card remaining, that player has the option of
            <strong> skipping a turn</strong> in order to line up that perfect final putt.
          </p>
          <p className="text-premium-cream leading-relaxed mt-3">
            To skip a turn, the player draws, then discards without replacing or turning over
            the last facedown card. Play moves to the next player. A player may skip turns
            repeatedly.
          </p>
        </Card>

        {/* Putting Out */}
        <Card className="glass-panel p-6">
          <h2 className="text-2xl font-bold elegant-text mb-4 text-clubhouse-gold">
            Putting Out
          </h2>
          <p className="text-premium-cream leading-relaxed mb-3">
            When a player replaces or turns over the last facedown card, showing eight face up
            cards, <strong>play ends for that player</strong>.
          </p>
          <p className="text-premium-cream leading-relaxed">
            All other players then take <strong>one last shot</strong>, drawing one last card.
            After all players have taken their last shot, all remaining facedown cards are
            turned over and individual scores are counted and posted on the score card.
          </p>
        </Card>

        {/* Tallying Individual Scores */}
        <Card className="glass-panel p-6">
          <h2 className="text-2xl font-bold elegant-text mb-4 text-clubhouse-gold">
            Tallying Individual Scores
          </h2>
          <p className="text-premium-cream leading-relaxed mb-4">
            Count strokes according to the <strong>face value of each card</strong>. (The
            negative value of the Hole-in-One card removes strokes from the score.)
          </p>
          <p className="text-premium-cream leading-relaxed font-semibold mb-4">
            Before counting, be sure to check the position of all cards to determine any point
            reduction situations. (See Shaving Off Strokes below.)
          </p>
        </Card>

        {/* Starting the Next Hole */}
        <Card className="glass-panel p-6">
          <h2 className="text-2xl font-bold elegant-text mb-4 text-clubhouse-gold">
            Starting the Next Hole
          </h2>
          <p className="text-premium-cream leading-relaxed">
            Cards are shuffled and dealt, by the player to the left of the last dealer, for
            the next hole. All players tee off. The player to the left of the dealer starts play.
          </p>
        </Card>

        {/* Ending the Game */}
        <Card className="glass-panel p-6">
          <h2 className="text-2xl font-bold elegant-text mb-4 text-clubhouse-gold">
            Ending the Game
          </h2>
          <p className="text-premium-cream leading-relaxed">
            Play continues for nine holes. After the last hole, scores for all nine holes are
            tallied and <strong>the lowest overall score wins</strong>. Ties may be decided by
            a sudden death playoff.
          </p>
        </Card>

        {/* Shaving Off Strokes - The Most Important Section! */}
        <Card className="glass-panel p-6 border-2 border-clubhouse-gold">
          <h2 className="text-2xl font-bold elegant-text mb-4 text-clubhouse-gold">
            ⛳ Shaving Off Strokes
          </h2>
          <p className="text-premium-cream leading-relaxed mb-6">
            Improve your score by paying close attention to the lie of your cards! The
            following configurations will shave strokes off your score:
          </p>

          {/* Matching Two-cards */}
          <div className="bg-background/30 p-4 rounded-lg mb-4">
            <h3 className="font-bold text-sunset-amber mb-2">Matching Two-cards</h3>
            <p className="text-premium-cream">
              Same face cards in top row and directly below in bottom row cancel each other
              out for <strong>0 strokes</strong>.
            </p>
            <div className="mt-2 text-sm text-muted-foreground">
              Example: If position 1 (top left) and position 5 (bottom left) both have a "7",
              that column = 0 points
            </div>
          </div>

          {/* Matching Four-cards */}
          <div className="bg-background/30 p-4 rounded-lg mb-4">
            <h3 className="font-bold text-sunset-amber mb-2">Matching Four-cards</h3>
            <p className="text-premium-cream">
              Two same face cards in top row and two directly below in bottom row cancel each
              other out for <strong>0 strokes</strong>.
            </p>
            <div className="mt-2 text-sm text-muted-foreground">
              Example: Positions 1 & 2 both have "5" and positions 5 & 6 both have "5" =
              both columns score 0
            </div>
          </div>

          {/* Six-cards */}
          <div className="bg-background/30 p-4 rounded-lg mb-4">
            <h3 className="font-bold text-sunset-amber mb-2">Six-cards</h3>
            <p className="text-premium-cream">
              Three same face cards in top row and three directly below in bottom row cancel
              each other out for no strokes, <strong>PLUS a -2 stroke bonus</strong>.
            </p>
            <div className="mt-2 text-sm text-muted-foreground">
              Example: All three columns match (e.g., all "3"s) = 0 points + subtract 2 strokes
            </div>
          </div>

          {/* Matching Eight-cards */}
          <div className="bg-background/30 p-4 rounded-lg mb-4">
            <h3 className="font-bold text-sunset-amber mb-2">Matching Eight-cards</h3>
            <p className="text-premium-cream">
              Four same face cards in top row and four directly below in bottom row cancel
              each other out for no strokes, <strong>PLUS a -20 stroke bonus</strong>.
            </p>
            <div className="mt-2 text-sm text-muted-foreground">
              Example: All eight cards are "9"s = 0 points + subtract 20 strokes = -20 total!
            </div>
          </div>

          {/* Hole-in-One Exception */}
          <div className="bg-background/30 p-4 rounded-lg mb-4">
            <h3 className="font-bold text-sunset-amber mb-2">Hole-in-One Exception</h3>
            <p className="text-premium-cream">
              If you have matching Hole-in-One cards (-5 value), they do <strong>not cancel
              out the strokes</strong>. Score each card at its face value of -5.
            </p>
            <div className="mt-2 text-sm text-muted-foreground">
              Example: Two Hole-in-One cards in same column = -10 points (not 0)
            </div>
          </div>

          {/* Hole-in-One Bonus */}
          <div className="bg-background/30 p-4 rounded-lg">
            <h3 className="font-bold text-sunset-amber mb-2">Four Hole-in-One Bonus</h3>
            <p className="text-premium-cream">
              Four Hole-in-One cards in top row and two directly below in bottom row equals
              <strong> a total of -30 strokes</strong> (-5 for each card).
            </p>
            <div className="mt-2 text-sm text-muted-foreground">
              This is the ultimate score in Nine Hole Golf!
            </div>
          </div>

          <div className="mt-6 p-4 bg-clubhouse-gold/10 rounded-lg border border-clubhouse-gold/30">
            <p className="text-premium-cream font-semibold italic">
              💡 Pro Tip: Strategic card placement in columns is key to achieving these
              bonuses and shaving strokes off your score!
            </p>
          </div>
        </Card>

        {/* FAQ Section */}
        <Card className="glass-panel p-6">
          <h2 className="text-2xl font-bold elegant-text mb-6 text-clubhouse-gold">
            Frequently Asked Questions
          </h2>
          
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-sunset-amber mb-2">Q: How many players can play?</h3>
              <p className="text-premium-cream">
                A: The game supports 2-6 players. Our digital version supports both
                solo play against AI and multiplayer games with up to 6 players.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-sunset-amber mb-2">Q: Can I look at my facedown cards?</h3>
              <p className="text-premium-cream">
                A: No! Part of the strategy is remembering which cards you've seen and making
                calculated decisions about which cards to replace.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-sunset-amber mb-2">Q: What happens if the deck runs out?</h3>
              <p className="text-premium-cream">
                A: Shuffle the discard pile (except the top card) and use it as the new deck.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-sunset-amber mb-2">Q: Can I replace the same card multiple times?</h3>
              <p className="text-premium-cream">
                A: Yes! As long as you have at least one facedown card remaining, you can
                replace any face-up card repeatedly.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-sunset-amber mb-2">Q: Do Hole-in-One cards (-5) cancel out when matched?</h3>
              <p className="text-premium-cream">
                A: No, this is an important exception! Matching Hole-in-One cards still count
                as -5 each. They do NOT cancel to 0 like other matching cards.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-sunset-amber mb-2">Q: What's the best strategy?</h3>
              <p className="text-premium-cream">
                A: Focus on: (1) Keeping low-value cards, (2) Creating matching columns for
                0 points, (3) Remembering your facedown cards, and (4) Watching what other
                players discard!
              </p>
            </div>

            <div>
              <h3 className="font-bold text-sunset-amber mb-2">Q: Can I skip my turn?</h3>
              <p className="text-premium-cream">
                A: Only when you have exactly one facedown card remaining. You can then
                strategically skip turns to "line up your final putt" and wait for the
                perfect card.
              </p>
            </div>

            <div>
              <h3 className="font-bold text-sunset-amber mb-2">Q: What's the lowest possible score?</h3>
              <p className="text-premium-cream">
                A: Theoretically, if you got all four Hole-in-One cards matched perfectly in
                columns, you could achieve -30 strokes in a single round!
              </p>
            </div>
          </div>
        </Card>

        {/* Back Button */}
        <div className="flex justify-center pb-8">
          <Button
            onClick={() => navigate("/home")}
            className="btn-premium"
            size="lg"
          >
            Back to Home
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Rules;
