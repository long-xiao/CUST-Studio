(() => {
  const film = document.getElementById('film');
  const open = () => { film.open = true; };
  document.querySelector('#quick17 a').addEventListener('click', open);
  if (location.hash === '#film') open();
  window.addEventListener('hashchange', () => { if (location.hash === '#film') open(); });
})();