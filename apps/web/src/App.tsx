import { TextureDefinitions } from './board/textures.tsx';
import { BoardPage } from './pages/BoardPage.tsx';
import { asksForBoardPage } from './pages/settings.ts';

/** The page the address asks for. */
export function App() {
  return (
    <>
      <TextureDefinitions />
      {asksForBoardPage(window.location.search) ? <BoardPage /> : null}
    </>
  );
}
