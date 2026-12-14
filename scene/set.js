// Dan's own set (world.set: 'own'): the locked 15-room description from film.mjs
// built by the engine kit exactly as before, plus the stage 4/5 look the kit
// cannot attach by itself — a description-object set never returns `look`, so
// setOpts.post on its own would be silently ignored. This file is the wiring
// the engine's s4_env set does for its film: light rig (places.mjs) ->
// createPost (stage 4) -> createRigShade (stage 5). No geometry changes:
// acting, cast, sets, props, cameras and voice are untouched by this pass.
// Engine modules are imported by trying the layouts this film runs in
// (template films/<film>/set.js, and the dan-creatorize render harness where
// the engine is served beside the project), first hit wins.
import { rigPlaces } from './places.mjs';

const load = async rel => {
  let err;
  for (const base of ['../../world/look/', '../cartoon/world/look/', '/cartoon/world/look/'])
    try { return await import(base + rel); } catch (e) { err = e; }
  throw err;
};

export async function buildSet(THREE, scene, opts, kit) {
  const [{ createLightRig }, { createPost }, { createRigShade }] = await Promise.all(
    [load('lights.js'), load('post.js'), load('rigshade.js')]);
  // the rooms as locked, with one indoor sun for the set surfaces: from the
  // window side (behind-left, lower than the kit's noon default), warm lit
  // faces and a warm-neutral shadow instead of the kit's outdoor blue
  const set = kit(opts.desc, { lightDir: [-.55, .62, .5], lit: [1.05, 1.0, .92], shade: [.66, .65, .72] });
  const rig = createLightRig(THREE, rigPlaces());
  rig.update(0);
  const look = opts.post ? createPost(THREE, rig, opts.post) : undefined;
  if (look && opts.post.shade) look.shading = createRigShade(THREE, rig, opts.post.shade);
  return { ...set, rig, look,
    // The engine's cast-shadow map frames ONE bounds box for the whole film;
    // the locked mega-set spans x -14..1414, which would make the map useless
    // (and its sun camera near plane negative). Frame the opening office, so
    // the hook gets real cast shadows; every room keeps the contact blobs and
    // the rigshade form shadow. Per-room shadow reframing is an engine change,
    // flagged for the environment pass — not smuggled into post/shading.
    bounds: { x: [-14, 14], z: [-3.5, 8] },
    update: t => { rig.update(t); if (set.update) set.update(t); } };
}
