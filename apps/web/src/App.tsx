import { TextureDefinitions } from './board/textures.tsx';
import { OnlinePage } from './online/OnlinePage.tsx';
import { BoardPage } from './pages/BoardPage.tsx';
import { GamePage } from './pages/GamePage.tsx';
import { asksForBoardPage, onlineRouteFrom } from './pages/settings.ts';

/** The page the address asks for: the game on this device, unless it names another (Q64). */
export function App() {
  return (
    <>
      <TextureDefinitions />
      <Page />
    </>
  );
}

function Page() {
  const { search } = window.location;
  if (asksForBoardPage(search)) return <BoardPage />;
  return onlineRouteFrom(search) === null ? <GamePage /> : <OnlinePage />;
}
