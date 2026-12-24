// Starts the game if this browser can run it. If not, the page stays a plain, readable portfolio.

function canRunGame() {
  if (!window.THREE || !window.CANNON) return false;
  return !!document.createElement('canvas').getContext('webgl');
}

if (canRunGame()) {
  const page = document.documentElement;
  page.classList.add('game');
  try {
    const { start } = await import('./game.js');
    await start();
  } catch (error) {
    page.classList.remove('game');
    console.error('The game could not start, so the plain page is shown instead.', error);
  }
}
