# Journey of a Prompt

An interactive 3D simulation of what happens between hitting **Send** in an AI chat and getting the answer back. Made for people with no background in the internet or AI.

What happens when you hit **Send** in ChatGPT? The opening follows a prompt from the phone, through a possible undersea route, to a data center. A blue envelope brings the reply back. Then you explore six stops in detail. The clock tracks the 20 seconds from Send to reply in this example.

1. **Your phone**: the words become 1s and 0s, then get locked.
2. **Through the air**: Wi-Fi carries the prompt to the desk router. The home’s fiber connection carries it to the internet provider.
3. **The internet** shows a Florida to New York route, then asks what would change if the computers were overseas. Follow the cable from the beach to the seafloor and look inside.
4. **Data center**: the front door, then the GPU chips where the AI lives.
5. **Inside the AI** pairs each piece of the prompt with its number, shows how the words relate to each other and follows the math behind each new prediction, even the comma after Paris.
6. **Trip home** follows an example reply back to the router and over Wi-Fi to the phone. The whole answer appears together. A miniature replays the journey and shows where the example spends most of its 20 seconds.

The screen shows a title and one short line at a time, so the picture does the explaining.

## Run it

There is no build step. Start the local preview with Python 3.9 or newer:

```bash
git clone https://github.com/diegocp01/journey-of-a-prompt.git
cd journey-of-a-prompt
python3 scripts/serve.py 4173
```

Then open <http://localhost:4173>.

An internet connection is needed: the 3D engine, textures and models are loaded at runtime (see Credits).

## Files

- `index.html`: the page and its buttons.
- `css/styles.css`: the look of the clock, captions and buttons.
- `js/copy.js`: all on-screen text, in English and Spanish.
- `js/phone-grip.js` and `js/handset.js`: a photo-textured grip with shaped fingers, a bending thumb, reflective glass and a modeled handset around the interactive display.
- `js/hand.js`: the 3D fallback for the phone grip.
- `js/nature.js`: fir trees built from twig and bark photos, scattered plants and rocks, and the daylight sky. Distant tree stands use views baked from the same trees.
- `js/florida-trees.js`: palms and live oaks for the Florida side. The firs stay in New York.
- `js/city.js`: the towns at each end of the trip.
- `js/provider-street.js`: the internet provider's office, its street and a service van, with brick, asphalt and concrete from photos.
- `js/intro.js` and `js/intro-miniatures.js` build the tabletop for the opening and the recap. `js/miniature-coast.js` gives the shore and cable the same elevation profile and animates the water around the ship. The procedural sand, grass and sediment texture is bundled in `assets/land/miniature-land.webp`.
- `js/cable-cutaway.js`: the cable cut open on the sea floor, with its layers sliding out and laser light in the glass threads.
- `js/caustics.js`: moving light patterns in the shallow cable cutaway. The deep dive uses a camera light.
- `js/earth.js`: the globe's land, water, clouds, atmosphere and city lights. `js/globe-route.js` draws the gold pulse from Florida to New York.
- `js/envelope.js` and `js/byte-stage.js`: the folding message envelope, letter tiles and moving locks.
- `js/home.js` and `js/home-textiles.js`: the garden cottage, furnished office, woven rug and framed print along the return flight.
- `js/writing-desk.js`: the walnut desk, spun-brass lamp, linen-bound book and illuminated sill. The modeled olive shoots and vented router are in `js/desk-olive.js` and `js/desk-router.js`.
- `js/cable-profile.mjs` defines the three cable paths, duct spacing and shoreline slopes. `js/seafloor.js` uses those paths to keep rock outcrops and vegetation clear of the cables. `js/ocean-fish.js` animates the fish.
- `js/data-center.js` and `js/silicon.js`: the entrance, security gate, and server racks. `js/gpu-board.js` builds the GPU boards the camera moves in on.
- `js/chip-world.js` builds the six settings inside the chip, including the curved library behind the example probabilities on screen 16. The shelves illustrate training. The prediction uses patterns learned during training.
- `js/capital-models.js`: the small Paris and the coins that show the two meanings of “capital.”
- `js/model-pieces.js`: the physical teaching pieces inside the AI.
- `js/main.js`: the 3D world, the story steps and the controls.

## Controls

- **Main button** (or Enter, Space, right arrow): next step. Nothing advances on its own.
- **←** (or left arrow): go back one step.
- Select the screen counter in the lower left to jump to any stop.
- Spanish: add `?lang=es` to the address.
- A recorded AI guide speaks as each screen opens. If the browser requires a gesture for sound, Start plays the introduction and then opens the phone. Auto-play lets the current recording finish before advancing.

## Recorded narration

The 21 English and 21 Spanish MP3s ship in `assets/narration/`. Playback uses these saved files. The tour and recording tool share the ordered scripts in `js/narration-lines.mjs`. Each lesson has a stable filename in both languages.

When replacing a recording, listen through the last sentence and check the animation in that language. `js/voice-cues.mjs` stores offsets in seconds from the start of the audio. On screen 1, check that the Send button lights up on the spoken cue, the envelope crosses the water as the cable is mentioned and the camera pulls back for the reply. On screens 2 and 5 the guide points out the Send arrow and the Wi-Fi symbol. The tower appears when the guide switches to mobile data. On screen 7, Florida lights up before New York. On screen 8, check that the camera starts on land, follows the envelope through the surf, then zooms in on the red cable before the guide introduces the steel armor. On screen 9 the globe starts to appear just before the guide mentions the red lines. On screen 10 the camera surfaces as the guide reaches the shore. On screen 12 the chip sits between the question and the next-token placeholder. On screen 13, watch the whole message split into five pieces. Each number appears next to its word. The guide reads 9029 while “capital” lights up, then introduces the term “token.” Check the city and money illustrations on screen 14 against their spoken cues. On screen 15 the coins sink and Paris lights up as the guide says what France tells us. On the way home, check the Wi-Fi handoff on screen 19. On screen 20, the lock opens and the phone shows how `01010000` becomes the first letter of Paris. The full reply appears together. The closing miniature follows the narration on screen 21. The 20-second example timer is separate from playback time.

On screens 15–18, check the connection between “capital” and “France,” the example probabilities, then the calculation below the layers. On the word “comma,” the punctuation should appear on the right. It then becomes the next input on the left. The reply grows one token at a time, ending with the period.

The saved English and Spanish recordings for screens 8 and 18 include brief ElevenLabs V3 sound effects. The speech generator produces voice alone. When replacing either clip, mix a soft whoosh under the fiber pulses or a light tap at each token arrival and recheck the timing against the new voice.

To replace a recording, edit its script and remove that clip’s MP3. Run `node --env-file=.env.local scripts/generate-narration.mjs` with Node 22+ and a local `OPENAI_API_KEY`. The generator uses OpenAI text to speech and skips clips that already exist. For hosting, publish `index.html`, `assets/`, `js/`, and `css/`.

## Simplifications

The tour follows one example. The timer, reply delivery and route can differ for a real request.

- The envelope stands for a message carried in packets. The lock illustrates [TLS protection in transit](https://www.rfc-editor.org/rfc/rfc8446.html). The gate represents service authorization. The colored scramble is an illustration of encrypted bytes.
- The phone uses Wi-Fi to reach a home router. This home has [fiber service](https://www.att.com/blog/what-is-fiber-internet-answers-to-common-questions/). The tower illustrates a separate [cellular radio link](https://wireless.fcc.gov/fact1.pdf). The tour skips address lookup and intermediate hops.
- The Florida to New York example can travel over land. The dive imagines an overseas destination to explain [submarine cables](https://www.itu.int/digital-resilience/submarine-cables/). The beach cables are shown exposed so you can trace them. Routes, thicknesses and depths are drawn for visibility. Green represents [infrared light](https://www.thefoa.org/user/). The size label gives the nominal cladding diameter of [single-mode fiber](https://www.itu.int/epublications/publication/itu-t-g-652-2024-08-characteristics-of-a-single-mode-optical-fibre-and-cable). A survey light reveals the [dark seafloor](https://oceanservice.noaa.gov/facts/light_travel.html).
- Each prompt is 24 bytes in [UTF-8](https://www.rfc-editor.org/rfc/rfc3629). Other text can use several bytes per character. Token IDs come from encoding the full prompt with [`o200k_base`](https://developers.openai.com/cookbook/examples/how_to_count_tokens_with_tiktoken). The space before each subsequent word is included in its ID. In these two examples each word fits in one [token](https://help.openai.com/en/articles/4936856-understanding-and-counting-tokens). Other words can split into smaller pieces.
- The colored vectors, [attention](https://arxiv.org/abs/1706.03762) links and probabilities are illustrative. Each number under a grid shows one sample component. The chart groups all remaining tokens together. Its percentages illustrate how likely each token is to come next. They do not measure whether a fact is true.
- [Training](https://help.openai.com/en/articles/7842364-how-chatgpt-and-our-foundation-models-are-developed) teaches the model patterns it uses with the prompt. Given “The capital of France is,” the model can assign a much higher probability to “ Paris” than to “ Lyon.” This example chooses the most likely token. [Sampling](https://huggingface.co/docs/transformers/en/generation_strategies) can select other tokens.
- Screen 17 shows one small multiply-and-add example. A single dense layer multiplying a 4,096 × 4,096 matrix by a vector uses over 16 million multiplications. The [amount of computation](https://proceedings.mlsys.org/paper_files/paper/2023/file/c4be71ab8d24cdfb45e3d06dbfca2780-Paper-mlsys2023.pdf#page=3) varies by model. The diagram simplifies the layers and uses example numbers.
- Screen 18 shows ordinary generation one token at a time. The new token goes through the layers. The model can [reuse stored attention keys and values](https://huggingface.co/docs/transformers/en/cache_explanation) from earlier tokens. In these two replies, `o200k_base` assigns separate tokens to the comma and final period.

Run `node --test tests/*.mjs` to check the examples in both languages and the playback handoff.

## Credits

- [three.js](https://threejs.org) (MIT), loaded from jsDelivr.
- Globe imagery by [Solar System Scope](https://www.solarsystemscope.com/textures/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), adapted from the [Three.js r170 Earth example](https://github.com/mrdoob/three.js/blob/r170/examples/webgpu_tsl_earth.html). Daylight, city lights, and packed relief/cloud imagery are resized and bundled as WebP.
- Textures and 3D models from [Poly Haven](https://polyhaven.com) (CC0). The ocean floor bundles the color and normal maps from [Gravelly Sand](https://polyhaven.com/a/gravelly_sand) and the surface texture from [Rock Boulder Cracked](https://polyhaven.com/a/rock_boulder_cracked).
- The daylight sky uses the upper hemisphere of [Kloofendal 48d Partly Cloudy](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), a CC0 panorama from Poly Haven.
- Woodland bark, fir boughs and ground use the local [Fir Tree 01](https://polyhaven.com/a/fir_tree_01) and [Forrest Ground 01](https://polyhaven.com/a/forrest_ground_01) maps from Poly Haven (CC0).
- Cottage upholstery and lawn use [Brown Leather](https://polyhaven.com/a/brown_leather), [Fabric Pattern 07](https://polyhaven.com/a/fabric_pattern_07) and [Grass Ground](https://polyhaven.com/a/grass_ground) (CC0), bundled with the scene.
- Desk grain from [Wood Table 001](https://polyhaven.com/a/wood_table_001) (CC0), bundled with the scene.
- The main phone and hand image and the olive leaf, ivory marble and speckled stoneware surface textures were created with ImageGen.
- Fallback hand model from [Babylon.js Assets](https://github.com/BabylonJS/Assets/blob/master/core/HandMeshes/r_hand_rhs.glb) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), bundled locally and posed with skin, curved nails, smoothing and a modeled forearm.
- Look and pacing inspired by Charles Zheng's reel about a photo crossing the Pacific in 200 ms.
