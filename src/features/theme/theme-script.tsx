import { HEADING_FONTS, PALETTES, TEXT_FONTS } from "@/platform/look.ts";
import { LOOK_STORAGE_KEY, MODE_STORAGE_KEY } from "./storage-keys.ts";

const ids = (options: readonly { id: string }[]) => options.map((o) => o.id);
const ALLOWED = { palette: ids(PALETTES), headingFont: ids(HEADING_FONTS), textFont: ids(TEXT_FONTS) };

/**
 * Runs in <head> before the page paints, so a reload never flashes the
 * default theme: it applies the remembered look and this device's mode.
 * Only known values are applied; anything else falls back to the CSS defaults.
 */
const SCRIPT = `(function(){try{var d=document.documentElement;
var l=JSON.parse(localStorage.getItem(${JSON.stringify(LOOK_STORAGE_KEY)})||"null")||{};
var ok=${JSON.stringify(ALLOWED)};
for(var k in ok){if(ok[k].indexOf(l[k])>-1)d.dataset[k]=l[k]}
var m=localStorage.getItem(${JSON.stringify(MODE_STORAGE_KEY)});
if(m!=="light"&&m!=="dark")m=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
d.dataset.mode=m}catch(e){}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
