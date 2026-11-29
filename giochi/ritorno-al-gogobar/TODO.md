# Ritorno al GoGoBar — open tasks

Everything the user has asked for that isn't finished yet, newest requests appended at the bottom of each section.
When a task is done it moves to "Done" with the commit. (Kept up to date by Claude during the sessions.)

## Open

### Level 1 (Ayurá)
- [x] The grey birds (palomas) show their whole dive before attacking: they stop to aim for 0.6 s and a dotted line runs from them to a red cross where they'll hit. _Done (18ea59c)._
- [x] The tintero asks for **3 photos of birds** taken with the flash ("¿Me toma tres foticos de pájaros, mijo?") before giving the tinto; the phone is now a **small camera**. _Done (464f85b)._
- [x] If Vito doesn't have the camera yet, the tintero hints **subtly** where to find it: after asking for the photos, "¿Y camarita no tiene? A un turista se le cayó una allá abajo por el río... donde tocan la papayera de diciembre. Qué cosa" (the camera is on the quay under the bridge). _Done (464f85b)._

- [x] The "FOTO DI UCCELLI n/3" counter appears (and photos count) only after Vito has talked to the tintero. _Done (18ea59c)._

### Level 2 (La Vía de la Moda)
- [x] The tailor (old man at the paradero) says hello and, in a Medellín tone, asks for an arepa ("¡Hola! ¿Tiene una arepita, mijo?"); he gives the shadow-dash jacket after receiving **two arepas** (not hungry, just asking).
  _Done (464f85b, conversation in 33fde45); tested 2026-11-29: thrown arepas count, the jacket arrives on its line of the second conversation._
- [x] Fix props that look floating or sunk all over the level (the salchipapa cart at the start, many trees, concrete pillars...).
  _Done (464f85b): near-sidewalk props moved onto their real ground line, tree trunks joined to the crowns, obstacle poles down to the far sidewalk, benches with legs, the glorieta lamp and pole on the ground; plus the arepa grill._
- [x] The gym's mini trampoline always bounces (higher holding jump); the punching bags (they looked like red curtains: now drawn as real boxing bags) bounce you when you land on top, and push you away from the side. _Done (18ea59c)._
- [x] Arepa cooldown 1 s, flash cooldown 2 s. _Done (18ea59c)._
- [x] Level-2 obstacles readable: the ride background is desaturated and hazier, every obstacle has a drop shadow; one language: DUCK under what hangs from above (with a fringe marking the danger line: flower garland, tassels, chains, red-white band), JUMP over what rises from below (street vendors' umbrellas replace the hanging shop signs). _Done (18ea59c)._
- [x] When Vito walks into the gym Pauli greets him: "HOLIIIIIIII!" (every time he comes in). _Done (18ea59c)._
- [x] The **gym circuit** is now a **race against Pauli** (↑ on the mat, "¡A QUE NO ME GANA, FLACO!", 3-2-1): up on the rack, a held bounce on the mini-trampoline to ring the boxing bell in the ceiling recess (a floor jump can't reach it), past the treadmill to the end, back over the tire to the mat between the punching bags. She runs the same course on her own timing; beat her for the protein shake (+1 max life). _Done (464f85b); tune her speed after playtesting._
- [x] The **glorieta** as a second rooftop ride, in the rain (more traffic, more vehicle changes). _Done (27ded34): you land on the Santa María shelter roof from the rooftops, then buseta → crouch under the GLORIETA SANTA MARIA gantry → jump the mango-biche stall → the camion stopped at the red light → crouch under the traffic-light head → shadow-dash through the billboard → the taxi at the bahía → crouch under the ITAGUI banner → the alley corner. Wet street (reflections, headlights, spray), the far lane in the haze, motos weaving, buses leaving the terminus empty; the near sidewalk props drawn in front of the vehicles; walkable on foot too; the bench works. Engine: several rides per level, and a stopped vehicle no longer kills someone walking past its front. Autopilot 8/8 runs without damage._
- [x] **Remake the park** (Parque de las Chimeneas: "the park is horrible"). _Done (7aeaa59): vendors under their awnings (obleas, mango biche, raspao, frutas), three ladrillera chimneys to climb, fountain, guayacanes, the white church and the rainbow; the perforated-steel canopy on two column bundles with the ITAGUI letters and the GoGoldBar on top (from the tall chimney: jump + air dash). The tall chimney is hollow: miss the jump, crouch into the oven mouth and climb back up inside the flue. Played through from the alley to the end screen._
- [x] Review the **alley** (callejón) and the **rooftops** (techos) so they match the new style and the "clear obstacles" rule. _Done (4068241): real objects instead of blocks. Rooftops: the neighbour's culata, the black tank (a way back to the pergola), the cuarto de San Alejo, the zinc-roofed tango terrace on guadua posts, sábanas with poles to the ground, the obra negra, the red-and-white lattice tower on its concrete feet (PELIGRO NO SUBIR), the pink house (the long leap from the tower now fair), the SE VENDE building. Alley: the blue house with its zaguán and reja (dash), the brick house on columns with motos under it and the hidden patio de ropas (GoGoldBar), the green house with the musicians' GARAJE, the trench with the PELIGRO sawhorse. Routes checked in the live game: 23/23 rooftops, 18/18 alley, 5/5 room transitions._
- [x] The hung sheets (sábanas, tile 'n') were all magenta: each sheet now has its own colour (pink, sky blue, yellow, mint), picked from the tile where it starts, and the back flap painted behind matches it _(6bab909)_.
- [ ] More color, cables, plants and "stuff" on the houses (partly done) — keep it in mind for the remaining rooms.
- [x] The "small shop" jump obstacle (the vendor umbrella) no longer floats or clips with buses: it's now a mango-biche stall (cart with wheels, fruit display, flag-coloured panel) on the far sidewalk, drawn behind the traffic, with its pole visible between the roof and the umbrella, which sits a few px higher above the roofs. _Done (18ea59c)._
- [x] The tailor (shadow jacket) and the mazamorra vendor (level 1) lock Vito in the conversation: it can't be walked past or ignored.
  _Done (33fde45), tested 2026-11-29 (all the level-2 checks, the ride autopilot, and a new conversation test: frozen traffic, one line per jump, no jump when closing, the cup still arrives when skipping fast, the finish still reachable). Fixed while testing: the camera keeps catching up during a conversation, and Vito stands idle instead of freezing mid-stride (commit below)._
- [x] Vehicles hurt only when Vito is **above an asphalt column** (never over a sidewalk, platform, hatch, shaft or manhole), only with their **front**, and only if Vito was **in front** of them the moment before (walking from behind along a vehicle and reaching its front does nothing). _Done (18ea59c)._
- [x] The sewer shortcut's exit is hidden and one-way: inside the Metroplús platform the shaft is a fake wall (seen only from inside), and on top a hatch painted like the sidewalk lets you through from below only (you can stand on it, not drop into it). _Done (18ea59c)._

### General
- [ ] The user must paste `firebase/regole.json` into the Firebase console (GoGoldBar storage rules are not deployed automatically).
- [x] **Language selector (ITA / ESP)** (user, 2026-11-29): the player picks Italian or Spanish. Decided: the HUD, notices, menus, Vito's lines and the NPC dialogue switch (NPCs get an Italian translation in ITA); signs, graffiti and shop names stay in Medellín Spanish. _Done (42e4734): on the title screen ←/→ (or the d-pad) picks ITALIANO / ESPAÑOL; the page has an ITA/ESP switch next to ← GoGoBar; the choice is saved, and switching changes even the lines already on screen. One line left as written in both languages: Vito's '...CHE CALLARO' (an in-joke I didn't want to translate wrong)._
- [x] **Clearer items** (user, 2026-11-29): the pickups and the HUD boxes must make obvious what each item is and what it does (arepa, camera/flash, buñuelo, mazamorra, tinto, the jacket...). _Done (463ea1e): the pickups are redrawn bigger (the arepa with grill marks, the camera with lens and flash, buñuelo, mazamorra cup) and glow on the ground with a shadow and a sparkle; the HUD boxes are bigger, with a keycap under each (Q / E, X / Y on the pad) that blinks when the item is new; a box for the jacket with its SHIFT/B; a coffee cup with a draining bar while the tinto lasts; the bird-photo counter n/3 under the camera; health gained shows as +◆ next to Vito and the refilled HUD diamonds flash._
- [x] **Diegetic explanations of the items** (user, 2026-11-29): explain each item inside the world (who gives it and what they say, signs, graffiti), not with pop-up text, in line with the "no pop-up help" rule. _Done (463ea1e): no item pop-ups left. Finding the camera or the arepas, Vito says what they're for; the abuela says the arepitas distract the loquitos; the tailor says the jacket goes through grilles like a shadow; the tintero says the tinto makes you run like a shot; the food sellers' lines already said it. The keys stay in the level-1 graffiti (Q AREPA, E FLASH) and on the HUD keycaps._
- [x] **Rename the game** (user, 2026-11-29): **"Ritorno al GoGoBar"** instead of "La Vitossea", everywhere (the game was not published yet). _Done: the title screen, the page title, texts, docs; the folder and URL are now giochi/ritorno-al-gogobar/; the internal GoGoldBar ids (ritorno_…), the browser storage keys and the test hook (window.__ritorno) are renamed too; the git branch is now ritorno-al-gogobar. (c9fb6fd)_
- [x] **The prologue's Metro signs switch language too** (user, 2026-11-29): they are the tutorial, so in ITA they are in Italian (an exception to "signs stay in Spanish"). _Done (9facf14): CAMMINA / SPAZIO SALTA / ESCI in the car, SHIFT ROTOLA / USCITA on the platform; the station name AYURA stays. They switch live too._
- [ ] **Spikes are hard to see** (user, 2026-11-29): make the rebar spikes clearly readable everywhere.
- [ ] **Pauli goes back to her place after the race** (user, 2026-11-29).
- [ ] **The tailor asks for an arepa right away** (user, 2026-11-29): his first line is the request, no small talk first.
- [ ] **Vito doesn't answer in conversations** (user, 2026-11-29): only the other person speaks.
- [ ] **Buses leave as soon as Vito lands on them** (user, 2026-11-29): with Vito landing on a stopped bus, it leaves after a short beat wherever he lands (instead of its 3.5 s timer); without Vito, or with Vito already riding when it reaches a stop, the stop works as before.
- [ ] **More cars when Vito walks on the street** (user, 2026-11-29): when he's down on the asphalt, the traffic gets denser.
- [ ] **A pop-up screen for each new item** (user, 2026-11-29): when an item is discovered, a screen explains how to use it (its key) and what it does. (This replaces the earlier "no pop-up help" rule for items.)

## Rules the user gave (keep applying them)
- Obstacles must be **clear** among the visual noise, natural for Medellín, and never the same color as the vehicles (no yellow on yellow); hitboxes match what's drawn.
- Vehicles never vanish under Vito; on the street a vehicle's **front** kills, falling on the asphalt doesn't hurt; the whole air column above a sidewalk is safe.
- Multiple ways to reach a point (secrets like the sewer, shortcuts).
- Don't let props cover landmarks (the cart covered the paradero); nothing floats.
- No co-author lines in commits; work on the `ritorno-al-gogobar` branch; run `strumenti/versioni.py` before committing .js changes; have a helper agent review.

## Done (recent)
- Level 2 rebuilt as a ride on the roofs of the traffic (La 52), with crouch, vehicle changes, terminals instead of turns (200226e).
- Clearer obstacles (silleta of the Feria de las Flores, bridge, gálibo, droguería/minutos signs, billboard), the sewer with the 4th GoGoldBar, instant death only from a vehicle's front, longer street (f1ac30f).
- The gym rebuilt at street level like the real Wellness Funcional (brick building, zinc awning, banner, flag, rolled-up shutter, navy interior with the logo, mirror, trampoline) (464f85b).
- Level 1: swimming in the river (no damage), rush-hour traffic from the bench with motos weaving (30% without helmet) (68b6a82).
