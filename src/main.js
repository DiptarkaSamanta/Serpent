import { Game } from './game/Game.js';
import { MainMenu } from './ui/MainMenu.js';
import { HUD } from './ui/HUD.js';
import { PauseMenu } from './ui/PauseMenu.js';
import { GameOver } from './ui/GameOver.js';
import { SettingsModal } from './ui/Settings.js';
import { WorldSelection } from './ui/WorldSelection.js';
import { CustomizationModal } from './ui/Customization.js';
import { SnakeSelectionModal } from './ui/SnakeSelectionModal.js';
import { GameModesModal } from './ui/GameModesModal.js';
import { UpgradesModal } from './ui/UpgradesModal.js';
import { AchievementsModal } from './ui/AchievementsModal.js';
import { CreditsModal } from './ui/CreditsModal.js';
import { MobileControls } from './ui/MobileControls.js';

function checkWebGLSupport() {
  try {
    const testCanvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (testCanvas.getContext('webgl2') || testCanvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('game-canvas');
  const uiLayer = document.getElementById('ui-layer');
  const fallback = document.getElementById('webgl-fallback');

  if (!checkWebGLSupport()) {
    fallback.classList.remove('hidden');
    return;
  }

  const mainMenu = new MainMenu(uiLayer);
  const hud = new HUD(uiLayer);
  const pauseMenu = new PauseMenu(uiLayer);
  const gameOver = new GameOver(uiLayer);
  const settingsModal = new SettingsModal(uiLayer);
  const worldSelection = new WorldSelection(uiLayer);
  const customization = new CustomizationModal(uiLayer);
  const snakeSelection = new SnakeSelectionModal(uiLayer);
  const gameModesModal = new GameModesModal(uiLayer);
  const upgradesModal = new UpgradesModal(uiLayer);
  const achievementsModal = new AchievementsModal(uiLayer);
  const creditsModal = new CreditsModal(uiLayer);
  const mobileControls = new MobileControls(uiLayer, canvas);

  let game;

  const ui = {
    mainMenu,
    hud,
    pauseMenu,
    gameOver,
    settingsModal,
    worldSelection,
    customization,
    snakeSelection,
    gameModesModal,
    upgradesModal,
    achievementsModal,
    creditsModal,
    mobileControls,
    showMainMenu() {
      hud.hide();
      pauseMenu.hide();
      gameOver.hide();
      mainMenu.show();
      if (game) mainMenu.refresh(game.progression);
    },
    showGameplayHUD() {
      mainMenu.hide();
      pauseMenu.hide();
      gameOver.hide();
      hud.show();
    },
    updateTouchControls(isPlaying) {
      if (!game) return;
      mobileControls.setMode(game.progression.data.settings.touchControls || 'auto', isPlaying);
    }
  };

  try {
    game = new Game(canvas, ui);
    window.__NEON_GAME__ = game;
  } catch (err) {
    console.error('Failed to initialize NEON SERPENT:', err);
    fallback.classList.remove('hidden');
    return;
  }

  mainMenu.refresh(game.progression);

  mainMenu.bindActions({
    onPlay: () => game.startNewRun(),
    onSnakes: () => snakeSelection.show(game.progression),
    onWorlds: () => worldSelection.show(game.progression),
    onModes: () => gameModesModal.show(game.progression),
    onCustomize: () => customization.show(game.progression),
    onUpgrades: () => upgradesModal.show(game.progression),
    onAchievements: () => achievementsModal.show(game.progression),
    onSettings: () => settingsModal.show(game.progression.data.settings),
    onCredits: () => creditsModal.show()
  });

  hud.bindActions({
    onPause: () => game.pauseGame(),
    onMute: () => {
      const muted = game.audio.toggleMute();
      game.progression.data.settings.muted = muted;
      game.progression.save();
    },
    onAbility: (idx) => game.activateAbility(idx),
    onSwitchDimension: () => game.switchDimension()
  });

  mobileControls.bindHandlers({
    onDirection: (dx, dz) => {
      if (game.state.isGameplayActive()) {
        game.controller.enqueueDirection(dx, dz);
      }
    },
    onAbility0: () => game.activateAbility(0),
    onAbility1: () => game.activateAbility(1),
    onSwitchDim: () => game.switchDimension(),
    onPause: () => game.pauseGame()
  });

  pauseMenu.bindActions({
    onResume: () => game.resumeGame(),
    onRestart: () => game.startNewRun(),
    onSettings: () => settingsModal.show(game.progression.data.settings),
    onMainMenu: () => game.enterMainMenu()
  });

  gameOver.bindActions({
    onRetry: () => game.startNewRun(),
    onMainMenu: () => game.enterMainMenu()
  });

  settingsModal.onChange = (nextSettings) => {
    game.applySettings(nextSettings);
    if (game.state.current === 'MAIN_MENU') {
      game.worldMgr.loadWorld(game.progression.data.selectedWorld, nextSettings.quality);
    }
  };
  settingsModal.onReset = () => {
    game.progression.resetAll();
    settingsModal.hide();
    game.enterMainMenu();
  };

  worldSelection.onSelect = (worldId) => {
    game.progression.data.selectedWorld = worldId;
    game.progression.save();
    game.worldMgr.loadWorld(worldId, game.progression.data.settings.quality);
    mainMenu.refresh(game.progression);
  };

  gameModesModal.onSelect = (modeId) => {
    game.progression.data.selectedMode = modeId;
    game.progression.save();
    mainMenu.refresh(game.progression);
  };

  upgradesModal.onChange = () => {
    mainMenu.refresh(game.progression);
  };

  customization.onUpdate = (patch) => {
    Object.assign(game.progression.data.customization, patch);
    game.progression.save();
    game.snake.applyCustomization(game.progression.data.customization);
  };
  customization.onOpenSnakeSelector = () => {
    snakeSelection.show(game.progression);
  };

  snakeSelection.onSelect = (snakeType) => {
    game.progression.data.customization.snakeType = snakeType;
    game.progression.save();
    game.snake.applyCustomization(game.progression.data.customization);
    mainMenu.refresh(game.progression);
  };
  snakeSelection.onTailChange = (tailStyle) => {
    game.progression.data.customization.tailStyle = tailStyle;
    game.progression.save();
    game.snake.applyCustomization(game.progression.data.customization);
  };

  // Close open menu modals on backdrop click or Escape
  const menuModals = [
    snakeSelection,
    worldSelection,
    gameModesModal,
    customization,
    upgradesModal,
    achievementsModal,
    settingsModal,
    creditsModal
  ];
  for (const modal of menuModals) {
    modal.root.addEventListener('click', (e) => {
      if (e.target === modal.root) modal.hide();
    });
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      for (const modal of menuModals) {
        if (!modal.root.classList.contains('hidden')) {
          modal.hide();
          e.stopPropagation();
          return;
        }
      }
    }
  }, true);
});
