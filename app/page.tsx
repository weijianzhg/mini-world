/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- The application is a keyboard-operated 3D game surface. */
'use client';
import { useEffect, useRef, useState } from 'react';
import {
  Globe2,
  Volume2,
  VolumeX,
  CircleHelp,
  Maximize,
  Minimize,
  Plus,
  Minus,
  LocateFixed,
  Trees,
  Waves,
  MountainSnow,
  Sprout,
  Star,
  Circle,
  RectangleHorizontal,
  Diamond,
  Triangle,
  Hexagon,
  Shapes,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Footprints,
  Hand,
  MousePointer2,
  X,
  Sun,
  Moon,
  MapPin,
  House,
  BedDouble,
  ArrowUpFromLine,
  Navigation,
  RotateCcw,
} from 'lucide-react';
import { REGIONS, type Region } from '@/lib/game/world';
import { registerGameTools } from '@/lib/game/webmcp';
import type { Game, GameState } from '@/lib/game/scene';
const regionIcons = {
  forest: Trees,
  desert: Sprout,
  ocean: Waves,
  snow: MountainSnow,
};
const shapeIcons: Record<string, typeof Star> = {
  star: Star,
  circle: Circle,
  rectangle: RectangleHorizontal,
  diamond: Diamond,
  triangle: Triangle,
  hexagon: Hexagon,
};
function Portrait({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 44 44" className="portrait" aria-hidden="true">
      <circle cx="22" cy="22" r="21" fill={color} opacity=".23" />
      <path d="M7 39Q22 24 37 39Q22 48 7 39" fill={color} />
      <circle cx="22" cy="20" r="14" fill="#604532" />
      <rect x="10" y="12" width="24" height="23" rx="11" fill="#ffcf97" />
      <path d="M9 15Q11 0 23 2Q34 3 35 15" fill={color} />
      <rect x="6" y="12" width="32" height="5.5" rx="2.75" fill={color} />
      <path
        d="M6 16Q22 19 38 16"
        stroke="#623b28"
        strokeOpacity=".3"
        strokeWidth="1.6"
        fill="none"
      />
      {[17, 27].map((x) => (
        <ellipse key={x} cx={x} cy="23" rx="1.6" ry="2.1" fill="#493024" />
      ))}
      <path
        d="M19 28Q22 31 25 28"
        stroke="#8b4834"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
const initial: GameState = {
  selectedPerson: 'sunny',
  selectedAnimal: null,
  animalRest: null,
  floor: 0,
  floorCount: 1,
  changingFloor: false,
  people: [],
  insideHouse: null,
  region: 'forest',
  swimming: false,
  stars: 0,
  treasures: [],
  visited: ['forest'],
  moving: false,
  zoom: 35,
  ready: false,
};
export default function Home() {
  const dialog = useRef<HTMLDialogElement>(null);
  const host = useRef<HTMLDivElement>(null),
    label = useRef<HTMLDivElement>(null),
    game = useRef<Game | null>(null),
    toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [state, setState] = useState(initial),
    [dusk, setDusk] = useState(false),
    [reset, setReset] = useState(false),
    [sound, setSound] = useState(false),
    [full, setFull] = useState(false),
    [toast, setToast] = useState(''),
    [error, setError] = useState(false);
  function message(text: string) {
    setToast(text);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2800);
  }
  useEffect(() => {
    let cancelled = false;
    let unregister: undefined | (() => void);
    import('@/lib/game/scene')
      .then(({ createGame }) => {
        if (cancelled || !host.current || !label.current) return;
        try {
          game.current = createGame(
            host.current,
            label.current,
            setState,
            message,
          );
          unregister = registerGameTools(game.current);
          (window as unknown as { __miniWorld?: Game }).__miniWorld =
            game.current;
        } catch (e) {
          console.error('Mini World could not start', e);
          setError(true);
        }
      })
      .catch(() => setError(true));
    const fullChange = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', fullChange);
    return () => {
      cancelled = true;
      unregister?.();
      game.current?.dispose();
      delete (window as unknown as { __miniWorld?: Game }).__miniWorld;
      document.removeEventListener('fullscreenchange', fullChange);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);
  function openHelp() {
    setReset(false);
    game.current?.setPaused(true);
    dialog.current?.showModal();
  }
  function changeLight() {
    game.current?.setDusk(!dusk);
    setDusk(!dusk);
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      message('Try the full-screen button in your browser.');
    }
  }
  function toggleSound() {
    const next = !sound;
    setSound(next);
    game.current?.setSound(next);
  }
  const region = REGIONS[state.region];
  const selectedPhase = state.people.find(
    (p) => p.id === state.selectedPerson,
  )?.phase;
  return (
    <main
      className={`game-shell ${dusk ? 'dusk' : ''}`}
      onPointerDownCapture={(e) => {
        // Pointer users keep Space mapped to jumping. Keyboard users retain button focus.
        if (
          e.pointerType === 'mouse' &&
          e.target instanceof Element &&
          e.target.closest('button') &&
          !dialog.current?.open
        ) {
          e.preventDefault();
          host.current?.focus({ preventScroll: true });
        }
      }}
      aria-label="Mini World exploration game"
    >
      <div className="skylight" aria-hidden="true" />
      <div
        ref={host}
        className="world-canvas"
        data-testid="world-canvas"
        role="application"
        tabIndex={0}
        aria-label="Explore the planet. Arrow keys or W A S D to move. Space to hop. Tap to walk, drag to turn, scroll to zoom."
      />
      <div ref={label} className="player-label">
        You!
      </div>
      <header className="game-header">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true" />
          <div>
            <h1>Mini World</h1>
            <p>
              <MapPin size={14} />
              {region.name}
            </p>
          </div>
        </div>
        <div className="top-actions panel">
          <button
            className="round-button"
            onClick={changeLight}
            title={dusk ? 'Daylight' : 'Evening'}
            aria-label={dusk ? 'Switch to daylight' : 'Switch to evening'}
          >
            {dusk ? <Sun /> : <Moon />}
          </button>
          <button
            className="round-button"
            aria-label={sound ? 'Turn sound off' : 'Turn sound on'}
            aria-pressed={sound}
            title={sound ? 'Mute' : 'Sound on'}
            onClick={toggleSound}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            className="round-button"
            aria-label="How to play"
            title="How to play"
            onClick={openHelp}
          >
            <CircleHelp />
          </button>
          <button
            className="round-button fullscreen-button"
            title="Full screen"
            aria-label={full ? 'Exit full screen' : 'Enter full screen'}
            onClick={fullscreen}
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
        </div>
      </header>
      <section
        className="collection panel"
        aria-label={`${state.stars} of 12 shapes found`}
      >
        <div className="score">
          <Shapes size={19} />
          <strong>{state.stars} / 12</strong> shapes
        </div>
        <div className="shape-shelf" aria-label="Shape collection">
          {state.treasures.map((t) => {
            const Icon = shapeIcons[t.kind];
            return (
              <span
                key={t.kind}
                title={`${t.kind}: ${t.found} of ${t.total}`}
                aria-label={`${t.kind}: ${t.found} of ${t.total}`}
                className={t.found ? 'found' : ''}
                style={{ '--token-color': t.color } as React.CSSProperties}
              >
                <Icon />
                <small>{t.found}</small>
              </span>
            );
          })}
        </div>
        {state.stars === 12 ? (
          <button className="find" onClick={openHelp}>
            <RotateCcw />
            Play again
          </button>
        ) : (
          <button
            className="find"
            onClick={() => game.current?.findShape()}
            title="Get directions to the nearest shape"
          >
            <Navigation />
            Find a shape
          </button>
        )}
      </section>
      <div className="zoom-stack panel">
        <div className="zoom-control">
          <button
            aria-label="Zoom in"
            disabled={state.zoom >= 100}
            onClick={() => game.current?.zoomBy(12)}
          >
            <Plus size={21} />
          </button>
          <div className="zoom-divider" />
          <button
            aria-label="Zoom out"
            disabled={state.zoom <= 0}
            onClick={() => game.current?.zoomBy(-12)}
          >
            <Minus size={21} />
          </button>
        </div>

        <button
          className="round-button home-button"
          title="Find my explorer"
          aria-label="Find my explorer"
          onClick={() => game.current?.home()}
        >
          <LocateFixed />
        </button>
      </div>
      <nav className="people-picker panel" aria-label="Choose a person">
        {state.people.map((friend) => (
          <button
            key={friend.id}
            className={state.selectedPerson === friend.id ? 'selected' : ''}
            aria-label={`Choose ${friend.name}`}
            aria-pressed={state.selectedPerson === friend.id}
            onClick={() => game.current?.selectPerson(friend.id)}
            style={{ '--friend-color': friend.color } as React.CSSProperties}
          >
            <Portrait color={friend.color} />
            <span>{friend.name}</span>
            {friend.insideHouse && (
              <House className="at-home-icon" aria-label="Inside a house" />
            )}
          </button>
        ))}
      </nav>
      {state.animalRest && (
        <aside className="house-visit panel" aria-label="Animal home">
          <House />
          <span>
            {state.animalRest.homeName}
            {state.animalRest.phase === 'sleeping'
              ? ' · Sleeping'
              : state.animalRest.phase === 'going-home'
                ? ' · Going home…'
                : ''}
          </span>
          {state.animalRest.phase === 'outside' ? (
            <button onClick={() => game.current?.restAnimal()}>
              Go home & rest
            </button>
          ) : (
            <button onClick={() => game.current?.wakeAnimal()}>
              {state.animalRest.phase === 'sleeping'
                ? 'Wake up & come outside'
                : 'Stay outside'}
            </button>
          )}
        </aside>
      )}
      {state.insideHouse && (
        <aside className="house-visit panel">
          <House />
          {state.floorCount > 1 && (
            <div className="floor-controls">
              <span>
                {state.changingFloor
                  ? 'On the stairs…'
                  : state.floor === 0
                    ? 'Ground floor'
                    : 'Upstairs'}
              </span>
              <button
                disabled={state.changingFloor}
                onClick={() =>
                  game.current?.changeFloor(state.floor === 0 ? 1 : 0)
                }
              >
                {state.floor === 0 ? 'Go upstairs' : 'Go downstairs'}
              </button>
            </div>
          )}
          <span>
            {state.people.find((p) => p.id === state.selectedPerson)?.name} is{' '}
            {state.people.find((p) => p.id === state.selectedPerson)?.phase ===
            'sleeping'
              ? 'resting'
              : selectedPhase === 'seated'
                ? 'at the table'
                : 'inside'}
          </span>
          <button
            className="bed-button"
            disabled={state.changingFloor}
            onClick={() =>
              state.people.find((p) => p.id === state.selectedPerson)?.phase ===
              'sleeping'
                ? game.current?.wakeUp()
                : game.current?.useBed()
            }
          >
            <BedDouble size={18} />
            {state.people.find((p) => p.id === state.selectedPerson)?.phase ===
            'sleeping'
              ? 'Wake up'
              : 'Use bed'}
          </button>
          <button
            className="table-button"
            disabled={state.changingFloor}
            onClick={() =>
              selectedPhase === 'seated'
                ? game.current?.standUp()
                : game.current?.useTable()
            }
          >
            {selectedPhase === 'seated' ? 'Stand up' : 'Use table'}
          </button>
          {selectedPhase === 'seated' && (
            <button
              className="drink-button"
              onClick={() => game.current?.drinkWater()}
            >
              Drink water
            </button>
          )}
          <button onClick={() => game.current?.leaveHouse()}>
            Come outside
          </button>
        </aside>
      )}
      <nav className="region-dock panel" aria-label="Choose a place to explore">
        {(Object.keys(REGIONS) as Region[]).map((r) => {
          const Icon = regionIcons[r];
          return (
            <button
              key={r}
              className={`region-button ${r} ${state.region === r ? 'active' : ''}`}
              aria-label={`Explore ${REGIONS[r].short}`}
              aria-pressed={state.region === r}
              onClick={() => game.current?.goTo(r)}
            >
              <div className="region-icon">
                <Icon />
                {state.visited.includes(r) && <i className="visit-dot" />}
              </div>
              <span>{REGIONS[r].short}</span>
            </button>
          );
        })}
      </nav>
      <div className="control-hint">
        <MousePointer2 /> Click to walk <i /> Drag to turn <i /> Scroll to zoom
      </div>
      <div className="touch-pad" aria-label="Movement controls">
        {[
          ['ArrowUp', ArrowUp, 'Move forward'],
          ['ArrowLeft', ArrowLeft, 'Move left'],
          ['ArrowDown', ArrowDown, 'Move backward'],
          ['ArrowRight', ArrowRight, 'Move right'],
        ].map(([key, Icon, name]) => {
          const I = Icon as typeof ArrowUp;
          return (
            <button
              key={key as string}
              aria-label={name as string}
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                game.current?.setDirection(key as string, true);
              }}
              onPointerUp={() =>
                game.current?.setDirection(key as string, false)
              }
              onPointerCancel={() =>
                game.current?.setDirection(key as string, false)
              }
              onLostPointerCapture={() =>
                game.current?.setDirection(key as string, false)
              }
              onContextMenu={(e) => e.preventDefault()}
            >
              <I size={20} />
            </button>
          );
        })}
      </div>
      <button
        className="jump-button"
        aria-label={state.swimming ? 'Splash' : 'Hop'}
        onClick={() => game.current?.jump()}
      >
        <ArrowUpFromLine size={19} />
        <span>{state.swimming ? 'Splash' : 'Hop'}</span>
        <kbd>SPACE</kbd>
      </button>
      {toast && (
        <output className="toast" aria-live="polite">
          {toast}
        </output>
      )}
      {!state.ready && (
        <div className="loading-world">
          {error ? (
            <div className="error-message">
              <Globe2 />
              <h2>Let’s wake up your world</h2>
              <p>
                This game needs a browser with 3D graphics enabled. Try
                reloading, or open it in a recent Chrome or Safari browser.
              </p>
              <button
                className="play-button"
                onClick={() => window.location.reload()}
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              <Globe2 />
              <p>Opening Mini World…</p>
            </>
          )}
        </div>
      )}
      <dialog
        ref={dialog}
        className="help-dialog panel"
        aria-labelledby="guide-title"
        onClose={() => {
          game.current?.setPaused(false);
          host.current?.focus();
        }}
      >
        <button
          className="round-button close"
          aria-label="Close guide"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <h2 id="guide-title">How to play</h2>
        <div className="help-items">
          <div>
            <Footprints />
            <p>
              <strong>Go for a walk</strong>Tap a spot or use the arrows or
              WASD. Press Space to hop. Walk into the sea to swim.
            </p>
          </div>
          <div>
            <Hand />
            <p>
              <strong>Look around</strong>Drag the planet. Scroll or pinch to
              zoom. The crosshair brings you back to your explorer.
            </p>
          </div>
          <div>
            <House />
            <p>
              <strong>Visit a friend</strong>Tap a person or animal to play as
              them. Tap a house to go in. Animals stay on their own island.
            </p>
          </div>
          <div>
            <Star />
            <p>
              <strong>Find all 12 shapes</strong>Tap a shape to collect it, or
              choose “Find a shape” for help. Your collection stays on this
              device.
            </p>
          </div>
        </div>
        {reset ? (
          <div className="reset-confirm">
            <strong>Clear all collected shapes?</strong>
            <button onClick={() => setReset(false)}>Cancel</button>
            <button
              onClick={() => {
                game.current?.resetShapes();
                dialog.current?.close();
              }}
            >
              Clear shapes
            </button>
          </div>
        ) : (
          <div className="help-actions">
            <button
              className="play-button"
              onClick={() => dialog.current?.close()}
            >
              Back to the world
            </button>
            {state.stars > 0 && (
              <button onClick={() => setReset(true)}>Reset shapes</button>
            )}
          </div>
        )}
      </dialog>
    </main>
  );
}
