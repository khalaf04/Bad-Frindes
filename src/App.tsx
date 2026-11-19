import { useCallback, useEffect, useState } from 'react';
import { GameBoard } from './components/GameBoard';
import { GameOverScreen } from './components/GameOverScreen';
import { RulesModal } from './components/RulesModal';
import { SetupScreen } from './components/SetupScreen';
import { SplashScreen } from './components/SplashScreen';
import { createMatch } from './game/engine';
import { GameState, PlayerConfig } from './game/types';

type AppScreen = 'TITLE' | 'SETUP' | 'PLAYING';

const DEFAULT_QUICK_PLAYERS: PlayerConfig[] = [
  { id: 'p1', name: 'أنت', isBot: false },
  { id: 'p2', name: 'الفضولي بوت', isBot: true },
  { id: 'p3', name: 'أبو وجهين بوت', isBot: true },
  { id: 'p4', name: 'ملك التصعيد بوت', isBot: true },
];

export default function App() {
  const [screen, setScreen] = useState<AppScreen>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'PLAYING';
      }
    }
    return 'TITLE';
  });

  const [lastConfigs, setLastConfigs] = useState<PlayerConfig[]>(DEFAULT_QUICK_PLAYERS);
  const [gameState, setGameState] = useState<GameState | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return createMatch(DEFAULT_QUICK_PLAYERS);
      }
    }
    return null;
  });

  const [rulesOpen, setRulesOpen] = useState(false);

  const isGameOver = Boolean(
    screen === 'PLAYING' && gameState?.phase === 'GAME_OVER' && gameState.gameOver
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    if (isGameOver) {
      document.body.dataset.state = 'gameover';
      document.body.style.overflow = 'hidden';
    } else if (screen === 'PLAYING') {
      document.body.dataset.state = 'playing';
      document.body.style.overflow = '';
    } else if (screen === 'SETUP') {
      document.body.dataset.state = 'setup';
      document.body.style.overflow = '';
    } else {
      document.body.dataset.state = 'title';
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [screen, isGameOver]);

  const handleStartMatch = useCallback((players: PlayerConfig[]) => {
    setLastConfigs(players);
    setGameState(createMatch(players));
    setScreen('PLAYING');
  }, []);

  const handlePlayAgain = useCallback(() => {
    setGameState(createMatch(lastConfigs));
    setScreen('PLAYING');
  }, [lastConfigs]);

  return (
    <>
      {screen === 'TITLE' && (
        <SplashScreen
          onStart={() => setScreen('SETUP')}
          onOpenRules={() => setRulesOpen(true)}
        />
      )}

      {screen === 'SETUP' && (
        <SetupScreen
          initialPlayers={lastConfigs}
          onBack={() => setScreen('TITLE')}
          onStartMatch={handleStartMatch}
        />
      )}

      {screen === 'PLAYING' && gameState && !isGameOver && (
        <GameBoard
          state={gameState}
          onUpdateState={setGameState}
          onExitToMenu={() => setScreen('SETUP')}
          onOpenRules={() => setRulesOpen(true)}
        />
      )}

      {isGameOver && gameState?.gameOver && (
        <GameOverScreen
          summary={gameState.gameOver}
          players={gameState.players}
          onPlayAgain={handlePlayAgain}
          onBackToSetup={() => setScreen('SETUP')}
        />
      )}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </>
  );
}
