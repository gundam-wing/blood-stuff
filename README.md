# blood-stuff

## Winter Ravine · Blood + blood-web

The ready-to-serve page is in `site/`. No build is needed to view it. Run the following and open http://localhost:3000 in a browser with WebAssembly and WebGL 2.

    python3 -m http.server 3000 --directory site

To rebuild, install Blood 0.0.25, Clang 19, and wasm-ld 19 on PATH, or set BLOOD_CC and BLOOD_WASM_LD to the compiler and linker. From the root run

    ./build.sh
    blood test

The shell script embeds the GLSL in app/shaders.blood. Edit the files in shaders/ to change shading. The ordinary build uses the included framework runtimes directly and needs no Node installation.

### Runtime boundary

    Browser input ── blood-dom ──► bw_event / bw_notify
                                           │
                               winter.wasm (Blood)
                              state, view, mesh, camera
                              atlas, light and draw passes
                                           │
    Browser DOM ◄── blood-dom ◄── binary BWOP messages
    WebGL 2 GPU ◄── blood-gpu ◄── nested BWGL batches

One zero-import WASM instance owns the app. A generic host in app/host.blood opens the Blood island and exports mount, event, notify, flush and close. The JavaScript runtime calls these exports and reads command batches from linear memory. No scene objects or camera calculations are implemented in JavaScript.

- app/main.blood generates the gorge and vegetation. app/mesh.blood writes XYZ, material tag and tint as five float32 values per vertex and uint32 triangle indices. app/foliage.blood rasterizes 16 leaf variants and creates a wrapped noise field.
- app/ui.blood owns the DOM view, two-finger tracking, camera, motion preference and animation scheduling. The leaf button focuses on the east bank. app/title.blood draws the two-line title in SVG. The scene opens directly in WebGL 2 with pause and replay controls.
- app/render.blood uploads buffers in 2 MiB chunks and records shadow, forest, water and post-processing passes. The cached forest color and depth are reused between camera changes. The water is procedurally animated. Geometry generation runs in WASM on the browser main thread during startup.
- HTML provides the static shell and CSS. GLSL runs on the GPU. The only scripts loaded are the two browser adapters.

### Framework provenance

[anomalyco/blood-web](https://github.com/anomalyco/blood-web/tree/0cad9e775519704e4b986a0b8c9a15ffa6078bd4) supplies vendor/web, the DOM adapter and the GPU adapter. See site/Blood-web-LICENSE.txt. The upstream DOM runtime is unchanged. gpu.patch records the full GPU changes against that revision. Opcodes 33–38 add buffer allocation, indexed draws, depth framebuffers, depth state, framebuffer blits and mipmaps. Both sides of the patch are already included. To rebuild the minified GPU adapter after editing vendor/blood-gpu.js, use Terser 5.44.1

    terser vendor/blood-gpu.js --module -c -m -o site/blood-gpu.min.js

[anomalyco/bloodshot](https://github.com/anomalyco/bloodshot/tree/f70174728f64da716c5bd2f9d7a85bed1019e6f7) supplies the Perlin noise implementation and the lens section of src/core/space/camera.blood. They are namespaced locally as winter. See site/Bloodshot-LICENSE.txt. The desktop renderer is not embedded.

### The trout

A brown trout enters upstream, leaps once in the middle pool, runs both falls and breaches from the plunge pool. Its shoulders open as it breaks the surface. Its legs extend into the pool, and it rises out of a crouch. The sequence starts by itself. The fish button replays it, dragging orbits around the trout, and Reset view ends it and returns to the photograph's viewpoint. With reduced motion set, nothing plays until the fish button is pressed.

- app/trout.blood builds one skinned mesh that stores two rest shapes, the trout and the husk, with the limbs folded inside the fish. The spine, face, arms and legs grow in separate phases. Each upper arm shares 32 edges with the chest and each thigh shares 32 with the pelvis. Cubic curves carry the skin from the expanding torso into each limb as the paired fins unfold. Limb length changes independently. Blood stores a swelling radius per vertex so the skin broadens around the emerging joints and settles as the limbs extend. The paired fin membranes become webbing anchored to the first segment of each digit. The arm mesh uses denser rings and blends adjacent bones across 12.4 cm at each elbow and 8.4 cm at each wrist. Small ripples in the skin travel along the surface during the change.
- app/motion.blood computes the swim at startup in 5 ms steps of playback time. Each scene unit represents one meter. Steering towards underwater waypoints, buoyancy, quadratic drag relative to the current and two brief launch strokes act on the center of mass. Nine probes along the body estimate immersion. The current follows the channel bend, slope and the travel coordinate used in shaders/scene.vert. These are approximate forces tuned for this scene. The model omits small waves, fin contact and fluid feedback.
- app/story.blood poses 47 bones. Water-relative speed and effort set the tail beat. The camera tracks a smoothed path. During free flight the center of mass follows gravity at 9.81 m/s², while the trout turns and flexes around it. The posed snout crosses the middle pool surface at approximately 3.68 and 4.32 seconds. A full tail stroke carries through the middle jump and settles back into the swimming rhythm on reentry. It breaches the plunge pool around 7.02 seconds. The last tail stroke fades as the fins unfold into arms. The growing body follows the jump arc through the apex at 7.59 seconds. From there, a choreographed descent carries the hips into the crouch. The animation returns to normal speed by 9.21 seconds. The landing splash and wake start when the midpoint between the ankles crosses the water surface. Once the feet settle, a two-bone solver holds the ankles 53.4 cm apart laterally and 44.4 cm apart along the facing direction. The knees track 30.4 cm apart as the pelvis rises. The inner thighs share the hip mesh and compress against one another near the pelvis as the stance opens.

- shaders/trout.frag paints both skins. Pigment, capillaries and pores follow the creature’s rest coordinates through the animation. Staggered scales fade at a distance. Blood computes the heartbeat from story time. shaders/vessels.glsl defines the pressure wave shared by the vertex, shadow and fragment shaders. It raises the skin from the chest out to the limbs while the surface shading preserves the fine ridges and underlying mottling. shaders/scene.frag refracts the fish through the water surface, and shaders/stamp.frag draws whatever is above it. shaders/spray.vert and shaders/spray.frag draw splashes and drips. At each waterfall the snout crossing starts a split in the water sheet. The last wet body probe sets the spray duration. Raised foam ridges flank the displaced trough and clusters of droplets follow ballistic arcs. The breach spray follows a ballistic arc. Runoff subsides while the arms unfold and starts again briefly on landing. shaders/post.frag holds the night grade and lamp.

The camera moves for most of the sequence, so the forest is redrawn on those frames. The moving swim shot uses a limit of 825,000 pixels, increasing to 1.5 million during the dive for the close shots. The camera widens on narrow screens while the arms unfold.

Drag the timeline to pause at any point in the 29.14-second sequence. Orbit or zoom while paused, then press Play to continue. With the slider focused, the arrow keys move 0.01 seconds at a time and Home or End jumps to either end. The slider uses playback seconds, with the standing idle loop at the right edge. Blood restores the pose, river phase, spray and lighting on each seek. The timeline hides in the leaf and ice views.

After the final head tilt settles, tap or click the mouth to make the jaw open and close once. This also works when playback is paused at the end. Dragging and pinching still control the camera. The hit test projects the curved line of the teeth through the same camera as the mesh. The response moves only the jaw bone and the geometry bound to it.

### Teeth and wet skin

The enamel used to sample a single value around each ring of the tooth mesh. Rotating the view exposed horizontal bands. Each of the 36 crowns now has a signed identity, coordinates across its face and a separate height from gum to tip. The tooth shader uses those coordinates for fine lengthwise marks, translucent edges and darker, warmer necks. The cutting surfaces close with triangle fans. Thin strands of saliva share the upper and lower jaw transforms.

The shoulders and ribs carry some of the trout’s original dark spots, pale halos and rust flecks under a deeper olive tint. These markings fade toward the sternum. The skin shader puts the rivulets and beads in the grown mesh's rest space. Film coverage darkens the underlying pigment and changes the width and intensity of the reflected light. A surface gradient gives the beads relief while two elongated reflections make them visible as the creature moves. These are real-time lighting approximations using the existing noise texture. No extra texture upload or rendering pass is required.

#### Reading behind the look

- [Kätsyri et al., 2015](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2015.00390/full) review the evidence for perceptual mismatch as one route to eeriness. The design uses worn human teeth and a fixed stare inside a fish skull.
- [Filament material model](https://google.github.io/filament/main/filament.html) describes a smooth dielectric coat over a rougher substrate. Here the coat breaks into wet patches across the ribs, shoulders and face.
- [GPU Gems 3, chapter 14](https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-14-advanced-techniques-realistic-real-time-skin) separates surface reflections from light scattered in tissue. This shader approximates tissue scattering with soft, warm light around the transition into shadow.
- [Physically Based Rendering, section 9.6](https://www.pbr-book.org/4ed/Reflection_Models/Roughness_Using_Microfacet_Theory) explains how small-scale roughness affects the spread of highlights. [Walter et al., 2007](https://doi.org/10.2312/EGWR/EGSR07/195-206) cover reflection and transmission at rough interfaces.

### Woodland

app/woodland.blood plants trees on both banks. Each trunk samples the bank edge across the width of its flared base. Beside the upper falls, where the river can overtop the soil, the roots also clear the water mesh. The fork in front of the pool grows from the east bank below the opening camera. The far stand starts beyond the end of the stream on the ridge in app/main.blood.

app/mesh.blood carries a local frame along each limb. For wood, the two material floats also store the outward normal, ring angle, initial radius and distance along the branch. shaders/scene.vert unpacks them and shaders/scene.frag uses them to wrap grain around each limb. Bark develops deeper fissures and more lichen on larger trunks. This uses the same 20 bytes per vertex as the other scenery.

### Frozen ledges and current

Tap the snowflake to look along the left overhang. Tap it again to return to the photograph's viewpoint. Drag and pinch also work in the ice view. The leaf icon opens the forest-floor view.

The old cliff used repeated nine-sided solids and left little room for an undercut. In app/shale.blood each bank now follows 21 beds sampled along the gorge. Shared cross sections locate the fractured rim, thin detached sheets and six clusters of drip ice. The shader uses each icicle's radial direction and height to approximate transmission, highlights and fluting against the cached bank color.

The water mesh in app/main.blood follows the two curved waterfall lips. It spaces rows 2.5 cm apart around the drops and 5 cm apart in the quieter reaches. Each water vertex stores foam coverage and the strength of the rolling crest. The lower pool has a longer trail of foam. Both pools preserve dark water beside the banks.

Blood also places bursts of six droplets just downstream of each fall. In shaders/scene.vert they share a launch time and direction, then fan out along individual arcs under gravity. Each drop faces the camera, stretches with its projected velocity and disappears behind the waves as it lands. These bursts run on river time independently of the trout’s splashes.

The noise texture in app/foliage.blood holds a repeating cellular pattern in its green and blue channels. The distance to the nearest site shapes the bubble hollow. The difference between the two nearest distances marks the rim. shaders/scene.frag layers two sizes of bubbles over moving foam, breaking the rims apart in clear water. The ice, water and spray share the foreground pass. The renderer caches the rock and forest layers until the camera changes.

The foam texture uses the nearest-point distances described by Steven Worley in *A Cellular Texture Basis Function* (SIGGRAPH 1996). The distinction between surface foam and airborne spray follows Ihmsen et al., *Unified Spray, Foam and Bubbles for Particle-Based Fluids* (2012). Here the renderer approximates both effects using the known waterfall geometry.

The Blood tests check bubble texture seams, spray placement, the posed center of mass against ballistic flight, the timing and position of water crossings, stroke effort, both creature shapes, joint continuity through the story, shared edges and opposite triangle winding around both shoulders and hips, the route over the falls, replay and reduced motion, bed ordering, the clearance under the main icicles, the camera toggle and the animated command buffer, along with the rest of the application and framework tests.
