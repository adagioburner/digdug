import { TextureDefinitions } from './board/textures.tsx';
import { BoardPage } from './pages/BoardPage.tsx';
import { GamePage } from './pages/GamePage.tsx';
import { asksForBoardPage } from './pages/settings.ts';

/** The page the address asks for: the game, unless it names the board page. */
export function App() {
  return (
    <>
      <TextureDefinitions />
      {asksForBoardPage(window.location.search) ? <BoardPage /> : <GamePage />}
    </>
  );
}
