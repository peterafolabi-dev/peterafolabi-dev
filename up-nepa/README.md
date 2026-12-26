# UP NEPA

One street in Lagos, one small generator, one night. NEPA takes the light at 19:00 and you have the only generator.
Pull the rope, wire the neighbours, watch the load, and survive till 06:00.

- **The rules are a small, tested simulation** (`src/game.js`): watts, litres an hour, money, a street that gets angry, and NEPA visits that differ every night. A careful player saves about 75% of the night and a lazy one is chased out by 22:20. The tests play 60 full nights to keep it that way.
- **The street is built in code** (`src/world.js`, three.js). No model files.
- **So is every sound** (`src/sound.js`, Web Audio): the engine strains with the load, crickets sing when it stops, and a crowd shouts when NEPA returns.
- Pull the rope with a finger or the mouse, press the space bar, or shake your phone.

```bash
npm install && npm run dev
npm test
```

Play it: [up-nepa-ebon.vercel.app](https://up-nepa-ebon.vercel.app)
