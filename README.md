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
- app/ui.blood owns the DOM view, two-finger tracking, camera, motion preference and animation scheduling. The scene opens directly in WebGL 2 with pause and replay controls.
- app/render.blood uploads buffers in 2 MiB chunks and records shadow, forest, water and post-processing passes. The cached forest color and depth are reused between camera changes. The water is procedurally animated. Geometry generation runs in WASM on the browser main thread during startup.
- HTML provides the static shell and CSS. GLSL runs on the GPU. The two framework adapters handle graphics and input. site/sound.js connects the Blood transport to Web Audio.

### Sound

Enable **Sound** beside Play, then press the fish to replay the sequence from the beginning. The speaker starts muted. Pausing or scrubbing silences the mix. Press Play after seeking. Reset returns to the unaltered river. The final pose holds an eerie loop until you pause, reset or replay.

The stereo mix renders offline with [blood-sound](https://github.com/anomalyco/blood-sound/tree/c9f7bd96ef55c3e8da36bf093099c1ed94ca916d). The waterfall has a low, shared roar. The source for the splashes in sound/water.wav is an original Sound-generated foley recording. The renderer cuts it into separate slaps, sprays and droplets, with a reversed wash just before the breach. Each bank adds a separate wash of spray and short pockets of foam. The pockets resonate at different fixed frequencies to avoid a rising whistle. Each waterfall has separate sounds for the tail clearing the lip and the fish hitting the pool below. A short splash marks the middle jump at 3.682 s and a heavier one marks reentry at 4.322 s. The current slows to roughly a third of its speed before the final breach at 7.006 s. The ankles enter the water at 8.234 s and the feet hit the bed at 8.303 s.

At **5.56 s** a continuous Shepard–Risset tone starts rising against the slowing water. Six sine waves glide upward an octave apart. A fixed window centered at 272 Hz fades each wave out at the top and back in at the bottom. The rise accelerates through 3.4 octaves, then slows over the landing to one octave every two seconds. It dips under the gasp and scream as the jaw opens and continues throughout the final pose. Each oscillator resets at its silent edge so the pitch, phase and stereo position repeat every 12 seconds. The tone is added after the river crossfade to keep its level steady across the loop.

At the breach, sound/rift.blood stretches two seconds of the current into 32 seconds with two phase vocoder passes. As the fish hangs in the air, one copy almost freezes while another runs backward. Three sawtooth oscillators surge as the shoulders open. Two beat against each other and the third wavers across a tritone. The bass cuts out just before the feet hit the water, then returns as a lower aftershock. Moving resonances and saturated echoes linger beyond the landing. The splashes enter the mix separately so they stay on the simulation clock. The water contacts and the voice feed the same dark stereo reverb. Its first reflections trail the direct sound by about 60 ms. The current pulls back just before the long cry while the Shepard tone continues.

The first gasp opens at 6.947 s, crests around 8.75 s and hints at “why.” At **20.34 s** the mouth opens again. In sound/voice.blood, the speech synthesizer draws out the word across three phonemes. A copy shifted down eight semitones sits behind the wet throat sounds. A second copy rises 10.6 semitones with a narrow boost near 2.75 kHz. It breaks through twice around the open jaw between 22.34 and 24.54 s, with a catch in the middle that exposes the lower throat. A lower growl starts before the consonant and continues into the exhale. Its irregular pulses excite the chest and throat. On the final pose, **tap the mouth** to cycle through a bark, a deeper snarl and a higher wail. Each lasts 1.12 s and works while paused.

The skeleton and audio renderer share the jaw curve, the mouth tap and the playback clock in app/cues.blood and app/curve.blood. The opening controls the vocal tract, chest growl and layered vowel. The render checks that the loudest 60 ms of each vocal lands at or above 90% jaw travel. The pose tests also measure the angle of the animated jaw relative to the skull. The tests compare the eight water cues and the bed impact against the simulated contacts within one millisecond. If the swim or the jaw keys change, update these cues and render the audio again.

The sound design draws on [Blumstein et al. on nonlinear sound in film](https://doi.org/10.1098/rsbl.2010.0333), [Arnal et al. on the acoustic roughness of screams](https://doi.org/10.1016/j.cub.2015.06.043) and [the role of bubbles in water drop sounds](https://doi.org/10.1038/s41598-018-27913-0).

Blood publishes the playback time or transport state through `#controls[data-audio]`. A separate `data-gape` clock drives the mouth tap. The browser preloads the three short reactions when sound is enabled, fetches the longer tracks on demand and fades between positions. Small clock corrections ease in over 100 ms to keep frame jitter out of the pitch. The 42 s scene master loops from 42 back to 30 s, after the timeline reaches its last pose. The 24 s reset master loops back to 4 s. Keep the loop points in site/sound.js in sync with sound/ravine.blood.

#### Rebuilding the audio

The MP3s are included. To change the synthesis, use Blood **0.0.30**, Clang 19 and FFmpeg with libmp3lame. Keep the scene compiler at 0.0.25. From the project root run

    git clone https://github.com/anomalyco/blood-sound.git ../blood-sound
    BLOOD_TOOLCHAIN=0.0.30 ./sound/render.sh

If you already have the repository, skip the clone and set BLOOD_SOUND_DIR to its path. The script extracts the pinned revision into a temporary workspace, checks and builds the synthesis code in sound/, writes 48 kHz WAV masters to target/ and updates all five MP3s in site/. The scene build is independent.

### Framework provenance

[anomalyco/blood-web](https://github.com/anomalyco/blood-web/tree/0cad9e775519704e4b986a0b8c9a15ffa6078bd4) supplies vendor/web, the DOM adapter and the GPU adapter. See site/Blood-web-LICENSE.txt. The upstream DOM runtime is unchanged. gpu.patch records the full GPU changes against that revision. Opcodes 33–38 add buffer allocation, indexed draws, depth framebuffers, depth state, framebuffer blits and mipmaps. Both sides of the patch are already included. To rebuild the minified GPU adapter after editing vendor/blood-gpu.js, use Terser 5.44.1

    terser vendor/blood-gpu.js --module -c -m -o site/blood-gpu.min.js

[anomalyco/bloodshot](https://github.com/anomalyco/bloodshot/tree/f70174728f64da716c5bd2f9d7a85bed1019e6f7) supplies the Perlin noise implementation and the lens section of src/core/space/camera.blood. They are namespaced locally as winter. See site/Bloodshot-LICENSE.txt. The desktop renderer is not embedded.

### The trout

A brown trout enters upstream, leaps once in the middle pool, runs both falls and breaches from the plunge pool. Its shoulders twist open above the water, one knee tucks and the arms spread. It drops feet first through a crown of spray, folds into a crouch and rises. The sequence starts by itself. The fish button replays it, dragging orbits around the trout, and Reset view ends it and returns to the photograph's viewpoint. With reduced motion set, nothing plays until the fish button is pressed.

- app/trout.blood builds one skinned mesh that stores two rest shapes, the trout and the husk, with the limbs folded inside the fish. The spine, face, arms and legs grow in separate phases. Each upper arm shares 32 edges with the chest and each thigh shares 32 with the pelvis. Cubic curves carry the skin from the expanding torso into each limb as the paired fins unfold. Limb length changes independently. Blood stores a swelling radius per vertex so the skin broadens around the emerging joints and settles as the limbs extend. The paired fin membranes become webbing anchored to the first segment of each digit. The arm mesh uses denser rings and blends adjacent bones across 12.4 cm at each elbow and 8.4 cm at each wrist. Small ripples in the skin travel along the surface during the change.
- app/motion.blood computes the swim at startup in 5 ms steps of playback time. Each scene unit represents one meter. Steering towards underwater waypoints, buoyancy, quadratic drag relative to the current and two brief launch strokes act on the center of mass. Nine probes along the body estimate immersion. The current follows the channel bend, slope and the travel coordinate used in shaders/scene.vert. These are approximate forces tuned for this scene. The model omits small waves, fin contact and fluid feedback.
- app/story.blood poses 47 bones. Water-relative speed and effort set the tail beat. The camera tracks a smoothed path. During free flight the center of mass follows gravity at 9.81 m/s², while the trout turns and flexes around it. The posed snout crosses the middle pool surface at approximately 3.68 and 4.32 seconds. A full tail stroke carries through the middle jump and settles back into the swimming rhythm on reentry.

#### The final breach

Scrub from **6.9 to 9.2 seconds** to see the last kick, the change in midair and the landing. Playback time drives the physics. The separate story clock controls how quickly each part of the mesh changes.

| Playback | Motion |
| --- | --- |
| 7.00 s | The snout breaks the surface. The tail finishes its push while submerged. A narrow sheet of water follows the fish up. |
| 7.73 s | The center of mass peaks about 2.12 m above the pool. The shoulders and hips turn in opposite directions as the fins open into limbs. |
| 8.23 s | The midpoint between the ankles crosses the mean surface. The pelvis is dropping at about 5 m/s. Entry speed controls the spray. |
| 8.30 s | The feet reach the bed. The knees and torso fold, followed by the elbows and wrists. The pelvis rebounds slightly as the splash collapses. |

Blood integrates the last stroke while the tail is wet, then continues the free-flight parabola through the apex until entry. The pose solver estimates the trunk center with 32 elliptical slices. As the limbs extend, each arm takes up to 5.5% of the total mass and each leg takes up to 14.5%. The solver translates all 47 bones together so the changing pose preserves that trajectory.

To locate reentry, Blood first solves the airborne pose without any foot constraints. It finds the ankle crossing by bisection and samples the hip velocity on either side. Quadratic drag slows the plunge through the last 30 cm of water. A critically damped spring takes over at bed contact with the same velocity. A two-bone solver holds the ankles 53.4 cm apart laterally and 44.4 cm apart along the facing direction as the figure recovers. The mass fractions, drag and stiffness are tuned for this creature.

The water shader displaces the pool into a broken rim around a temporary cavity. Drops follow gravity, with a delayed second burst as the cavity closes. A wave packet travels downstream with the current and spreads at about 0.52 m/s relative to it, using the deep-water approximation for a wavenumber of 9 rad/m. The splash is a procedural approximation. It does not feed forces back into the character.

[Lauritzen et al. (2005)](https://doi.org/10.1111/j.0022-1112.2005.00799.x) describe launch speed and angle in salmon leaps. [Truscott et al. (2014)](https://doi.org/10.1146/annurev-fluid-011212-140753) review water entry and cavity formation. [Gekle and Gordillo (2010)](https://doi.org/10.1017/S0022112010003526) examine jets from collapsing cavities.

#### Water around the limbs

Watch the hands from **10.1 to 14.1 seconds**. The left fingertips enter first. The right hand follows, and both wrists dip toward the water as the torso folds. The fingertips skim the surface again around **20 to 22 seconds**.

- `app/contacts.blood` locates each leg at the mean waterline, blending between the thigh and shin as the knee dips. The water piles up on the upstream side, splits around the limb and closes behind it in a pair of foamy wakes.
- Each hand samples all five fingers and the wrist. The contact point moves up the forearm during a deep stroke. Palm velocity and the change in immersion determine how much spray the stroke produces.
- Blood retains 12 intervals of hand motion at 20 Hz. The water shader carries ripples downstream while the spray shader launches drops from the original contact points. Seeking reconstructs the same intervals from the pose, so the drops stay on their arcs when the hands move away.

#### Rendering and playback

- shaders/trout.frag paints both skins. Pigment, capillaries and pores follow the creature’s rest coordinates through the animation. Staggered scales fade at a distance. Blood computes the heartbeat from story time. shaders/vessels.glsl defines the pressure wave shared by the vertex, shadow and fragment shaders. It raises the skin from the chest out to the limbs while the surface shading preserves the fine ridges and underlying mottling. shaders/scene.frag refracts the fish through the water surface, and shaders/stamp.frag draws whatever is above it. shaders/spray.vert and shaders/spray.frag draw splashes and drips. At each waterfall the snout crossing starts a split in the water sheet. The last wet body probe sets the spray duration. Raised foam ridges flank the displaced trough and clusters of droplets follow ballistic arcs. Runoff subsides while the arms unfold and starts again briefly on landing. shaders/post.frag holds the night grade and lamp.

The camera moves for most of the sequence, so the forest is redrawn on those frames. The moving swim shot uses a limit of 825,000 pixels, increasing to 1.5 million during the dive for the close shots. The camera leads the launch and follows the descent. The lamp tracks the airborne torso, and the lens widens on narrow screens while the arms unfold.

Drag the timeline to pause at any point in the 29.14-second sequence. Orbit or zoom while paused, then press Play to continue. With the slider focused, the arrow keys move 0.01 seconds at a time and Home or End jumps to either end. The slider uses playback seconds, with the standing idle loop at the right edge. Blood restores the pose, river phase, spray and lighting on each seek.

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

The old cliff used repeated nine-sided solids and left little room for an undercut. In app/shale.blood each bank now follows 21 beds sampled along the gorge. Shared cross sections locate the fractured rim, thin detached sheets and six clusters of drip ice. The shader uses each icicle's radial direction and height to approximate transmission, highlights and fluting against the cached bank color.

The water mesh in app/main.blood follows the two curved waterfall lips. It spaces rows 2.5 cm apart around the drops and the fishman’s stance and 5 cm apart in the quieter reaches. The columns narrow in the plunge pool to resolve the smaller wakes around the limbs. Each water vertex stores foam coverage and the strength of the rolling crest. The lower pool has a longer trail of foam. Both pools preserve dark water beside the banks.

Blood also places bursts of six droplets just downstream of each fall. In shaders/scene.vert they share a launch time and direction, then fan out along individual arcs under gravity. Each drop faces the camera, stretches with its projected velocity and disappears behind the waves as it lands. These bursts run on river time independently of the trout’s splashes.

The noise texture in app/foliage.blood holds a repeating cellular pattern in its green and blue channels. The distance to the nearest site shapes the bubble hollow. The difference between the two nearest distances marks the rim. shaders/scene.frag layers two sizes of bubbles over moving foam, breaking the rims apart in clear water. The ice, water and spray share the foreground pass. The renderer caches the rock and forest layers until the camera changes.

The foam texture uses the nearest-point distances described by Steven Worley in *A Cellular Texture Basis Function* (SIGGRAPH 1996). The distinction between surface foam and airborne spray follows Ihmsen et al., *Unified Spray, Foam and Bubbles for Particle-Based Fluids* (2012). Here the renderer approximates both effects using the known waterfall geometry.

The Blood tests check bubble texture seams, spray placement, the posed center of mass against ballistic flight, the timing and position of water crossings, stroke effort, both creature shapes, joint continuity through the story, shared edges and opposite triangle winding around both shoulders and hips, the route over the falls, replay and reduced motion, bed ordering, the clearance under the main icicles, the camera toggle and the animated command buffer, along with the rest of the application and framework tests.
