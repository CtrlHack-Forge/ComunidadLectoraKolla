export const THEME_STORAGE_KEY = 'kolla-theme';

// Se ejecuta antes de dibujar la página para que no parpadee en claro
// cuando corresponde el tema oscuro.
export const themeScript = `(function(){var t=null;try{t=localStorage.getItem('${THEME_STORAGE_KEY}')}catch(e){}
if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
var r=document.documentElement;r.classList.toggle('dark',t==='dark');r.setAttribute('data-theme',t)})()`;
