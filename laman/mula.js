// Dimuat sebelum permainan, supaya kegagalan memuat app.js masih boleh diberitahu.
addEventListener(
  'error',
  () => {
    if (!window.ready) document.getElementById('play').textContent = 'Failed to load. Refresh the page.';
  },
  true,
);
