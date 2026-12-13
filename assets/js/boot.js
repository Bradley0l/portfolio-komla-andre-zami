/* Chargé dans le <head> de chaque page, avant le premier affichage (fichier séparé : la CSP interdit les scripts en ligne).
   - Classe « js » : le CSS sait que les animations seront pilotées par main.js.
   - Pages d'accueil (<html data-opening>) : pose le voile de l'animation d'ouverture, une fois par visite,
     jamais avec « réduire les animations ». main.js joue ensuite l'animation. */
(function (d) {
  d.classList.add('js');
  if (!d.hasAttribute('data-opening')) return;
  try {
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !sessionStorage.getItem('intro-vue')) {
      sessionStorage.setItem('intro-vue', '1');
      d.classList.add('intro-pending');
      d.setAttribute('data-intro-t0', String(Math.round(performance.now()))); // début du voile, lu par main.js
      setTimeout(function () { d.classList.remove('intro-pending'); }, 4500); // filet si main.js ne se charge pas
    }
  } catch (e) {}
})(document.documentElement);
