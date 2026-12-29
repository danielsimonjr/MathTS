/**
 * Browser registration for bundled `@danielsimonjr/fourjs-*` modules.
 * Imported statically by `renderer.mts` so Chromium has synchronous access
 * without pulling FourJS into Node startup bundles (`index.js` / `main.mjs`).
 */
import * as FourGeometry from '@danielsimonjr/fourjs-geometry';
import * as FourMaterials from '@danielsimonjr/fourjs-materials';
import * as FourMath from '@danielsimonjr/fourjs-math';
import * as FourRender from '@danielsimonjr/fourjs-render';
import * as FourRenderCanvas from '@danielsimonjr/fourjs-render-canvas';
import * as FourRenderSvg from '@danielsimonjr/fourjs-render-svg';
import * as FourRenderWebgl from '@danielsimonjr/fourjs-render-webgl';
import * as FourRenderWebgpu from '@danielsimonjr/fourjs-render-webgpu';
import * as FourScene from '@danielsimonjr/fourjs-scene';
import { registerFourJsModules } from './fourjs-loader.mjs';

registerFourJsModules({
  '@danielsimonjr/fourjs-geometry': FourGeometry,
  '@danielsimonjr/fourjs-materials': FourMaterials,
  '@danielsimonjr/fourjs-math': FourMath,
  '@danielsimonjr/fourjs-render': FourRender,
  '@danielsimonjr/fourjs-scene': FourScene,
  '@danielsimonjr/fourjs-render-svg': FourRenderSvg,
  '@danielsimonjr/fourjs-render-canvas': FourRenderCanvas,
  '@danielsimonjr/fourjs-render-webgl': FourRenderWebgl,
  '@danielsimonjr/fourjs-render-webgpu': FourRenderWebgpu,
});
