# readme-island

**A 3D island for your GitHub profile. Your visitors build it.**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/night.svg">
  <img src="assets/day.svg" width="100%" alt="A floating island with a mountain, a railway, a lake that ends in a waterfall, and 24 buildings. In dark mode it is night and the windows are lit.">
</picture>

Someone opens your profile, picks a lighthouse or a chai stall and a colour, and a minute later it stands there with everyone else's. The train comes out of the mountain, the big wheel turns, a whale swims by, and when it's evening where you live, the lights go on.

Click the island and it opens in 3D, where you can turn it, visit the houses and [try a building on any free spot](https://waji200.github.io/readme-island/?waji200) before you ask for it.

**See it live and build something: [github.com/waji200](https://github.com/waji200)**

## Put one on your profile

You need the repository that shows on your profile, the one named after you ([how to make it](https://docs.github.com/en/account-and-profile/how-tos/profile-customization/managing-your-profile-readme)). In a clone of it, run:

```bash
npx github:waji200/readme-island init
git add -A && git commit -m "Add an island" && git push
```

That adds a workflow, a form for visitors, and the island itself between two markers in your README. Move the markers wherever you like. There's no server, no account and no token to create.

## What visitors can build

<img src="assets/buildings.svg" width="800" alt="Twenty-four buildings, from a house and a lighthouse to a castle, a rocket and a big wheel">

Twenty-four buildings in six colours, on 81 spots. Visitors say where they'd like to be: by the water, by the railway, up the hill or next to someone. In 3D they point at the exact spot. Everyone has one building, and building again swaps it.

They can also send fireworks, a rainbow, rain, snow or balloons, which stay for six hours.

## Make it yours

Everything is in `island/island.json`:

```json
{
  "timezone": "Europe/Lisbon",
  "landmarks": [
    { "plot": "K7", "building": "lighthouse", "colour": "coral", "name": "my-best-project", "url": "https://github.com/you/my-best-project" },
    { "plot": "I2", "building": "windmill", "colour": "marigold", "name": "The mill" }
  ],
  "neighbours": []
}
```

- **Landmarks** are yours and stay put. One with a `url` gets a name sign, and in 3D a button that opens it, which is a nice way to show your projects.
- **Plots** run from A to L and 1 to 12, and some are lake, rail or mountain. See how it looks at every time of day with `npx github:waji200/readme-island preview`.
- **To take a building down**, open an issue titled `island: remove their-name`. Only you can do that for others.

## How it works

GitHub removes scripts from READMEs, so the island there is one SVG file. Each building is a short function that hands panels to a brush, and there are two brushes. [One](src/brush.js) projects them, shades them for the time of day and writes plain shapes, with CSS for the movement. [The other](web/brush.js) puts the same panels on the graphics card with three.js. That way the picture and the 3D page can't drift apart. Both stand still for people who ask their system for less motion.

A visitor's click opens an issue form. The Action reads the answers, commits the new picture, replies and closes the issue.

**Strangers write those issues, so nothing they type reaches your page.** Only answers from the form's own lists and the names of real spots count, and the only other thing shown is their GitHub username. The Action has no dependencies.

When the island is full, whoever has been there longest makes room. If you get a lot of visitors, you may want to mute issue emails for that repository.

## Contributing

New buildings are welcome. One is a short function in [`src/buildings.js`](src/buildings.js) made of boxes, cones, roofs and balls. `node scripts/assets.js` redraws the pictures above, and `npx serve` shows it in 3D.

```bash
npm install
npm test
```

## Licence

MIT © [Wajahat Baig](https://github.com/waji200)
