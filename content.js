// Draft pilot content. Every recipe and fact card needs review by a registered
// dietitian or clinician before public launch. Calories are rough estimates.
// Fact cards marked source: null need a citation before they ship.
window.NV_CONTENT = {
  lenses: {
    Nurture: { color: 'var(--nurture)', blurb: 'Home, body, rest and nourishment' },
    Align: { color: 'var(--align)', blurb: 'Feelings, cycles, relationships and reflection' },
    Design: { color: 'var(--design)', blurb: 'Plans, goals, projects and learning' },
    Inspire: { color: 'var(--inspire)', blurb: 'Creating, sharing and finishing' }
  },
  prompts: [
    { lens: 'Nurture', title: 'What can come off your plate this week?', body: 'If your capacity feels lower today, name one thing to drop, delay or hand off.' },
    { lens: 'Align', title: 'What did your body tell you today?', body: 'One sentence is enough. Patterns show up in small notes over time.' },
    { lens: 'Design', title: 'Pick the one task that matters most', body: 'Plan around the energy you have today, not the energy you wish you had.' },
    { lens: 'Inspire', title: 'Finish something small', body: 'Send the email, post the draft, close the tab. Done counts.' },
    { lens: 'Nurture', title: 'Plan one easy meal', body: 'Choose something from your pantry that takes 20 minutes or less.' },
    { lens: 'Align', title: 'Who do you want to be around this week?', body: 'Notice which people leave you with more energy, and which leave you with less.' },
    { lens: 'Design', title: 'Look one week ahead', body: 'Where in your rhythm will next week fall? Put the big things where you usually have room.' },
    { lens: 'Inspire', title: 'Share one thing you made', body: 'A photo of dinner, a sketch, an idea. Your rhythm includes output too.' },
    { lens: 'Nurture', title: 'Ten minutes of rest, on purpose', body: 'Rest you plan for counts more than rest you feel guilty about.' },
    { lens: 'Align', title: 'Read back last week', body: 'Skim your notes from seven days ago. Anything you recognise in today?' },
    { lens: 'Design', title: 'Make one decision you have been circling', body: 'Write the options. Pick one. You can revise it in your next cycle.' },
    { lens: 'Inspire', title: 'Notice what you want to say', body: 'Write the first line of something, then stop. That is enough for today.' }
  ],
  facts: [
    { text: 'Cycle length varies a lot from person to person. Anything from about 24 to 38 days can be typical.', evidence: 'strong', source: null },
    { text: 'Research suggests appetite can rise in the luteal phase for some people. Your own map will show whether it does for you.', evidence: 'emerging', source: null },
    { text: 'Many people notice changes in sleep across their cycle, but the pattern differs between people.', evidence: 'emerging', source: null },
    { text: 'Claims that each cycle phase reliably changes how well you think are not supported by current evidence.', evidence: 'strong', source: null },
    { text: 'Seed cycling is popular, but there is not yet good evidence that it changes hormone levels. Enjoy the seeds for their fibre and flavour.', evidence: 'not yet known', source: null },
    { text: 'Writing down how you feel, even briefly, can help you notice patterns you would otherwise forget.', evidence: 'emerging', source: null },
    { text: 'Hormonal contraception changes or removes the natural cycle. Rhythm mode still lets you track how you feel.', evidence: 'strong', source: null },
    { text: 'Your experience is the authority. Averages describe groups, not you.', evidence: 'our principle', source: null }
  ],
  recipes: [
    { id: 'hotpot', name: 'Golden sesame hot pot', phase: 'Luteal', cal: 420, mins: 25, free: true,
      ingredients: ['1 cup cooked rice noodles', '2 cups vegetable broth', '1 cup chopped greens', '1/2 cup firm tofu, cubed', '1 tbsp sesame seeds'],
      steps: ['Warm the broth until it simmers.', 'Add tofu and cook 5 minutes.', 'Stir in greens until they wilt.', 'Pour over noodles and top with sesame seeds.'],
      addins: [{ item: '1 tsp grated ginger', why: 'warmth and flavour', cal: 2 }, { item: '1 soft-boiled egg', why: 'extra protein', cal: 70 }],
      why: 'Sesame fits the luteal half of a seed-cycling routine. A warm, filling bowl suits days when you want comfort food.' },
    { id: 'datebites', name: 'Pumpkin seed date bites', phase: 'Menstrual', cal: 180, mins: 15, free: true,
      ingredients: ['8 soft dates, pitted', '1/2 cup pumpkin seeds', '2 tbsp ground flax', '1 tbsp cocoa powder'],
      steps: ['Blend everything until it sticks together.', 'Roll into 8 balls.', 'Chill 10 minutes. Serving is 2 bites.'],
      addins: [{ item: 'Pinch of sea salt', why: 'balances sweetness', cal: 0 }, { item: '1 tbsp nut butter', why: 'richer texture', cal: 95 }],
      why: 'No-bake and quick for low-energy days. Pumpkin and flax are the menstrual and follicular seeds in seed cycling.' },
    { id: 'peabowl', name: 'Spring pea grain bowl', phase: 'Follicular', cal: 450, mins: 20, free: true,
      ingredients: ['1 cup cooked quinoa', '1 cup peas', '1/2 cup feta or white beans', 'Lemon juice', 'Handful of mint'],
      steps: ['Warm the peas for 3 minutes.', 'Toss with quinoa, lemon and mint.', 'Top with feta or beans.'],
      addins: [{ item: '1 tbsp ground flax', why: 'fibre and a follicular seed', cal: 37 }, { item: '1/2 avocado', why: 'creaminess', cal: 120 }],
      why: 'Bright and fresh, for days when you feel like trying something new.' },
    { id: 'tonic', name: 'Citrus ginger tonic', phase: 'Ovulatory', cal: 90, mins: 5, free: true,
      ingredients: ['1 orange, juiced', '1 tsp grated ginger', '1 cup sparkling water', 'Ice'],
      steps: ['Stir orange juice and ginger together.', 'Top with sparkling water and ice.'],
      addins: [{ item: '1 tsp honey', why: 'sweetness', cal: 21 }, { item: 'Sprig of rosemary', why: 'aroma', cal: 0 }],
      why: 'A light drink for social, busy days.' },
    { id: 'misobowl', name: 'Miso sweet potato bowl', phase: 'Luteal', cal: 480, mins: 35, free: true,
      ingredients: ['1 medium sweet potato, cubed', '1 cup cooked brown rice', '1 tbsp miso', '1 tbsp sunflower seeds', 'Handful of spinach'],
      steps: ['Roast sweet potato at 425°F for 25 minutes.', 'Whisk miso with 2 tbsp warm water.', 'Layer rice, spinach and sweet potato; drizzle the miso.', 'Finish with sunflower seeds.'],
      addins: [{ item: '1/2 cup chickpeas', why: 'extra protein', cal: 135 }, { item: 'Sesame oil drizzle', why: 'nutty flavour', cal: 40 }],
      why: 'Sunflower seeds fit the luteal half of seed cycling. Roasted sweet potato is an easy, filling base.' },
    { id: 'beetdip', name: 'Quick beet and yoghurt dip', phase: 'Any phase', cal: 70, mins: 10, free: true,
      ingredients: ['1 cooked beet', '1/2 cup plain yoghurt', '1 small garlic clove', 'Salt'],
      steps: ['Blend everything until smooth.', 'Serve with crackers or vegetables. Serving is 1/4 cup.'],
      addins: [{ item: '1 tbsp tahini', why: 'richer dip', cal: 90 }],
      why: 'Takes 10 minutes and works in any phase.' },
    { id: 'oats', name: 'Warm cinnamon flax oats', phase: 'Menstrual', cal: 320, mins: 10, free: true,
      ingredients: ['1/2 cup rolled oats', '1 cup milk of choice', '1 tbsp ground flax', '1/2 tsp cinnamon'],
      steps: ['Simmer oats in milk for 5 minutes.', 'Stir in flax and cinnamon.'],
      addins: [{ item: '1/2 cup berries', why: 'colour and fibre', cal: 40 }, { item: '1 tbsp maple syrup', why: 'sweetness', cal: 52 }],
      why: 'A warm, easy breakfast for slower mornings.' },
    { id: 'chickpeas', name: 'Crispy lemon chickpeas', phase: 'Follicular', cal: 210, mins: 30, free: true,
      ingredients: ['1 can chickpeas, drained and dried', '1 tbsp olive oil', 'Zest of 1 lemon', 'Salt'],
      steps: ['Toss chickpeas with oil and salt.', 'Roast at 425°F for 25 minutes, shaking once.', 'Toss with lemon zest. Serving is 1/2 cup.'],
      addins: [{ item: 'Smoked paprika', why: 'smoky flavour', cal: 0 }],
      why: 'A crunchy snack you can make ahead for the week.' },
    { id: 'smoothie', name: 'Mango sunflower smoothie', phase: 'Ovulatory', cal: 300, mins: 5, free: true,
      ingredients: ['1 cup frozen mango', '1 cup milk of choice', '1 tbsp sunflower seed butter'],
      steps: ['Blend until smooth.'],
      addins: [{ item: 'Handful of spinach', why: 'greens without the taste', cal: 7 }, { item: '1 scoop protein powder', why: 'extra protein', cal: 110 }],
      why: 'Fast fuel for full days.' },
    { id: 'kraut', name: 'Five-day quick sauerkraut', phase: 'Any phase', cal: 15, mins: 20, free: true,
      ingredients: ['1/2 head cabbage, thinly sliced', '1 tsp salt'],
      steps: ['Massage cabbage with salt for 10 minutes until juicy.', 'Pack tightly in a clean jar under its own liquid.', 'Leave at room temperature 5 days, then refrigerate. Serving is 1/4 cup.'],
      addins: [{ item: '1 grated carrot', why: 'sweetness and colour', cal: 25 }, { item: 'Caraway seeds', why: 'classic flavour', cal: 0 }],
      why: 'A fermented-foods starter. Follow safe fermentation steps and discard anything that smells off or grows mould.' }
  ],
  lockedRecipes: [
    { name: 'Cardamom tahini hot chocolate', phase: 'Luteal' },
    { name: 'Roasted tomato white bean soup', phase: 'Menstrual' },
    { name: 'Herby green goddess grain bowl', phase: 'Follicular' },
    { name: 'Chilled cucumber yoghurt soup', phase: 'Ovulatory' }
  ],
  tiers: [
    { id: 'seed', name: 'Seed', month: 'Free', year: 'Free', desc: 'Daily card and check-in, current cycle, 10 recipes, first Cycle Map layer.' },
    { id: 'flow', name: 'Flow', month: '$6.99/mo', year: '$49.99/yr', desc: 'Every Cycle Map layer, the full recipe library with add-ins, the Sunday Pattern Letter, printable pages and export.', main: true },
    { id: 'circle', name: 'Circle', month: '$12.99/mo', year: '$99.99/yr', desc: 'Everything in Flow, plus a monthly live workshop, new collections included and 15% off printed journals.' }
  ],
  support: [
    'Periods that suddenly change a lot, stop for three months or more, or are very heavy',
    'Pain that stops you doing everyday things',
    'Low mood, anxiety or thoughts of harming yourself that last or feel overwhelming',
    'Any symptom that worries you'
  ]
};
