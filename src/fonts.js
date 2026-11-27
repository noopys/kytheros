// Body-text font option. 'current' = Pixelify Sans (live today), 'a' = VT323 + Silkscreen, 'b' = Space Grotesk.
// To switch the live game, change FONT_OPTION and redeploy. Preview builds (vite build --mode preview) also accept ?font=a|b.
import '@fontsource/vt323/400.css';
import '@fontsource/silkscreen/400.css';
import '@fontsource/silkscreen/700.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
export const FONT_OPTION = 'a';
const preview = import.meta.env.MODE !== 'production' ? new URLSearchParams(location.search).get('font') : null;
const opt = ['a', 'b', 'current'].includes(preview) ? preview : FONT_OPTION;
if (opt !== 'current') document.documentElement.classList.add('font-' + opt);
