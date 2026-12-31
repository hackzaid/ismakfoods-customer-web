import type { CSSProperties } from "react";
import armLeft from "./brand/chef-arm-left.webp";
import armRight from "./brand/chef-arm-right.webp";
import blink from "./brand/chef-blink.webp";
import body from "./brand/chef-body.webp";
import disc from "./brand/chef-disc.webp";
import { DOT_INDEX, FOODS, ISMAK, TAGLINE } from "./brand/lettering";
import { Smile } from "./logo-loader";

const LAYERS = { disc, "arm-left": armLeft, "arm-right": armRight, body, blink };

/**
 * Decides, before the first paint, whether the launch logo plays: once per browser session, only when the
 * visit opens on the home page, and never under reduced motion. If the artwork is not ready within a second
 * the logo is skipped rather than keeping anyone waiting; a tap or a key press closes it early.
 */
const SCRIPT = `(function(){try{
var r=document.documentElement,k="ismakfoods.launch",seen=sessionStorage.getItem(k);
sessionStorage.setItem(k,"1");
if(seen||location.pathname!=="/"||matchMedia("(prefers-reduced-motion: reduce)").matches)return;
var end=function(){r.removeAttribute("data-launch");removeEventListener("pointerdown",end);removeEventListener("keydown",end)};
var play=function(){if(r.getAttribute("data-launch")!=="wait")return;r.setAttribute("data-launch","play");setTimeout(end,2100)};
r.setAttribute("data-launch","wait");
addEventListener("pointerdown",end);addEventListener("keydown",end);
setTimeout(function(){if(r.getAttribute("data-launch")==="wait")end()},1000);
Promise.all(${JSON.stringify(Object.values(LAYERS).map((layer) => layer.src))}.map(function(u){var i=new Image();i.src=u;return i.decode()})).then(play,end);
}catch(e){}})()`;

/** Goes in the root layout, so it runs once per full page load and never on in-app navigation. */
export function LaunchScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}

/** The full-screen launch logo. Hidden unless LaunchScript switches it on; the motion itself is all CSS. */
export function LaunchLogo() {
  return (
    <div className="launch" aria-hidden>
      <div className="launch__logo">
        <svg className="launch__lettering" viewBox="0 0 858 393" focusable="false">
          <path className="launch__ismak" fillRule="evenodd" d={ISMAK} />
          <path className="launch__foods" fillRule="evenodd" d={FOODS} />
          {TAGLINE.map((d, index) => (
            <path key={index} className={index === DOT_INDEX ? "launch__letter launch__letter--dot" : "launch__letter"} style={{ "--i": index } as CSSProperties} fillRule="evenodd" d={d} />
          ))}
        </svg>
        <div className="launch__smile"><div className="launch__smile-window"><Smile className="launch__smile-stroke" /></div></div>
        <div className="launch__hop">
          <div className="launch__chef">
            {/* Background images, so a page that does not play the logo never downloads them. */}
            {Object.entries(LAYERS).map(([name, layer]) => <div key={name} className={`launch__layer launch__layer--${name}`} style={{ backgroundImage: `url(${layer.src})` }} />)}
          </div>
        </div>
      </div>
    </div>
  );
}
