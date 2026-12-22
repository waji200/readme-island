# readme-island

**A small 3D island for your GitHub profile. Your visitors build it.**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/night.svg">
  <img src="assets/day.svg" width="800" alt="A floating island with a windmill, houses, a lighthouse, cafés, a pond and a waterfall. In dark mode it is night and the windows are lit.">
</picture>

Someone opens your profile, clicks the island, picks a lighthouse or a café and a colour, and a minute later it stands there with everyone else's. The mill turns, smoke rises, and when it's evening where you live, the lights go on.

**See it live and build something: [github.com/waji200](https://github.com/waji200)**

## Put one on your profile

You need the repository that shows on your profile, the one named after you ([how to make it](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme)). In a clone of it, run:

```bash
npx github:waji200/readme-island init
git add -A && git commit -m "Add an island" && git push
```

That adds a workflow, a form for visitors, and the island itself between two markers in your README. Move the markers wherever you like. There's no server, no account and no token to create.

## What visitors can build

<img src="assets/buildings.svg" width="800" alt="House, clock tower, lighthouse, windmill, café, observatory, garden, little forest and camp">

Each comes in six colours, and visitors say where they'd like to be: by the water, on the edge, in the middle, or next to someone. Everyone has one building. Building again swaps it.

## Make it yours

Everything is in `island/island.json`:

```json
{
  "timezone": "Europe/Lisbon",
  "landmarks": [
    { "plot": "C6", "building": "lighthouse", "colour": "coral", "name": "my-best-project", "url": "https://github.com/you/my-best-project" },
    { "plot": "B2", "building": "windmill", "colour": "marigold", "name": "The mill" }
  ],
  "neighbours": []
}
```

- **Landmarks** are yours and stay put. One with a `url` gets a name sign, which is a nice way to show your projects.
- **Plots** run from A to H and 1 to 8. See how it looks at every time of day with `npx github:waji200/readme-island preview`.
- **To take a building down**, open an issue titled `island: remove their-name`. Only you can do that for others.

## How it works

GitHub removes scripts from READMEs, so the island is one SVG file. A 3D engine of about 170 lines ([`src/mesh.js`](src/mesh.js)) projects each building, shades it for the time of day and writes plain shapes. The movement is CSS inside the picture, and it stops for people who ask their system for less motion.

A visitor's click opens an issue form. The Action reads the answers, commits the new picture, replies and closes the issue.

**Strangers write those issues, so nothing they type reaches your page.** Only answers from the form's own lists count, and the only other thing shown is their GitHub username. The Action has no dependencies.

When the island is full, whoever has been there longest makes room. If you get a lot of visitors, you may want to mute issue emails for that repository.

## Contributing

New buildings are welcome. One is a short function in [`src/buildings.js`](src/buildings.js) made of boxes, cones, roofs and balls. `node scripts/assets.js` redraws the pictures above so you can see it.

```bash
npm install
npm test
```

## Licence

MIT © [Wajahat Baig](https://github.com/waji200)
