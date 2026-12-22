import { Experience } from './scene/Experience';
import { PhotorealLayer } from './ui/PhotorealLayer';
import { HeroOverlay } from './ui/HeroOverlay';
import { DollhouseOverlay } from './ui/DollhouseOverlay';
import { WalkthroughOverlay } from './ui/WalkthroughOverlay';
import { DebugCalibratorHUD } from './scene/DebugCalibrator';

export function App() {
  return (
    <div className="relative w-screen h-screen overflow-hidden">
      <Experience />
      <PhotorealLayer />
      <HeroOverlay />
      <DollhouseOverlay />
      <WalkthroughOverlay />
      <DebugCalibratorHUD />
    </div>
  );
}

export default App;
