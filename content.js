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
    { lens: 'Nurture', title: 'Plan one easy meal', body: 'Choose something already in your kitchen that takes 20 minutes or less.' },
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
  // The rest of the library opens with Flow. Ids match their photos (art/recipes/lk-*.webp).
  lockedRecipes: [
    { id: 'lk-hotchoc', name: 'Cardamom tahini hot chocolate', phase: 'Luteal', cal: 230, mins: 8,
      ingredients: ['1 cup milk or oat milk', '1 tbsp cocoa powder', '1 tbsp tahini', '2 tsp maple syrup', 'Pinch of ground cardamom'],
      steps: ['Warm the milk until it steams.', 'Whisk in cocoa, tahini, maple and cardamom.', 'Keep whisking until smooth and frothy.', 'Pour into a mug.'],
      addins: [{ item: 'Pinch of sea salt', why: 'deepens the chocolate', cal: 0 }, { item: '1 tsp sesame seeds on top', why: 'crunch', cal: 17 }],
      why: 'Tahini is made from sesame, the luteal seed in seed cycling. A warm, slow drink for evenings that want comfort.' },
    { id: 'lk-tomato', name: 'Roasted tomato white bean soup', phase: 'Menstrual', cal: 340, mins: 35,
      ingredients: ['2 cups cherry tomatoes', '1 can white beans, drained', '2 cups vegetable broth', '2 cloves garlic', '1 tbsp olive oil'],
      steps: ['Roast tomatoes and garlic with the oil at 425°F for 20 minutes.', 'Add to a pot with the beans and broth.', 'Simmer 5 minutes.', 'Blend until smooth or leave chunky. Serves 2.'],
      addins: [{ item: '1 tbsp pumpkin seeds', why: 'crunch and a menstrual-phase seed', cal: 45 }, { item: 'Torn basil', why: 'freshness', cal: 1 }],
      why: 'Mostly hands-off, which suits lower-energy days. Beans add fibre and plant protein to a simple soup.' },
    { id: 'lk-goddess', name: 'Herby green goddess grain bowl', phase: 'Follicular', cal: 480, mins: 20,
      ingredients: ['1 cup cooked farro or rice', '1 cup chopped cucumber and greens', '1/2 cup chickpeas', '3 tbsp green herb yoghurt dressing'],
      steps: ['Blend yoghurt with a handful of herbs and lemon for the dressing.', 'Pile grain, greens and chickpeas in a bowl.', 'Spoon the dressing over the top.'],
      addins: [{ item: '1 tbsp ground flax', why: 'a follicular-phase seed', cal: 37 }, { item: '1/4 avocado', why: 'creaminess', cal: 60 }],
      why: 'Fresh and bright for days when you feel like trying something new. Easy to batch for two lunches.' },
    { id: 'lk-cucumber', name: 'Chilled cucumber yoghurt soup', phase: 'Ovulatory', cal: 190, mins: 10,
      ingredients: ['2 cucumbers, chopped', '1 cup plain yoghurt', 'Juice of half a lemon', 'Handful of dill or mint', 'Pinch of salt'],
      steps: ['Blend everything until smooth.', 'Chill at least 30 minutes.', 'Stir before serving. Serves 2.'],
      addins: [{ item: '1 tbsp sunflower seeds', why: 'crunch and an ovulatory-phase seed', cal: 50 }, { item: 'Drizzle of olive oil', why: 'richness', cal: 40 }],
      why: 'No cooking, cool and light. A good fit for warm days or when you want something quick between plans.' }
  ],
  // Circle extras. Nothing here is scheduled yet; the app says so plainly.
  circle: {
    collections: [
      { name: 'Perimenopause Journal pages', note: 'Planned' },
      { name: 'Seasonal Journal', note: 'Planned' },
      { name: 'Moon Journal', note: 'Planned' }
    ]
  },
  // Feature switches. Recipes are hidden until the dietitian review is done (Will, 2026-12-21).
  // Set recipes: true to bring back the Pantry tab, the daily recipe and recipe saves.
  flags: { recipes: false },
  tiers: [
    { id: 'seed', name: 'Seed', month: 'Free', year: 'Free', desc: 'Daily card and check-in, Garden Match levels 1 to 15, the daily Flow Puzzle plus 3 practice puzzles, Harvest Stack, 3 Aura Flow portraits a week, first Cycle Map layer.', descRecipes: 'Daily card and check-in, Garden Match levels 1 to 15, the daily Flow Puzzle plus 3 practice puzzles, 10 recipes, first Cycle Map layer.' },
    { id: 'flow', name: 'Flow', month: '$6.99/mo', year: '$49.99/yr', desc: 'Every Cycle Map layer, every Garden Match level, unlimited Flow Puzzles and the Deep size, unlimited Aura Flow portraits and frames, the Sunday Pattern Letter and printable pages.', descRecipes: 'Every Cycle Map layer, every Garden Match level, unlimited Flow Puzzles and the Deep size, the full recipe library with add-ins, the Sunday Pattern Letter and printable pages.', main: true },
    { id: 'circle', name: 'Circle', month: '$12.99/mo', year: '$99.99/yr', desc: 'Everything in Flow, plus a monthly live workshop, new collections included and 15% off printed journals.' }
  ],
  // Rhythm Cards: one is revealed with each day's first check-in. Collected
  // cards are never lost. Draft copy, in brand voice.
  deck: [
    { id: 'c01', kind: 'Reframe', text: "You're not inconsistent. You're rhythmic." },
    { id: 'c02', kind: 'Reframe', text: 'Rest is part of the rhythm, not a break from it.' },
    { id: 'c03', kind: 'Nurture', text: 'Feed the day you are having, not the day you planned.' },
    { id: 'c04', kind: 'Align', text: 'Your experience is the authority. Averages describe groups, not you.' },
    { id: 'c05', kind: 'Design', text: 'Plan in seasons, not sprints.' },
    { id: 'c06', kind: 'Inspire', text: 'Done and shared beats perfect and hidden.' },
    { id: 'c07', kind: 'Real', text: 'Productivity culture called. You let it go to voicemail.' },
    { id: 'c08', kind: 'Nurture', text: 'A warm bowl and an early night are a strategy.' },
    { id: 'c09', kind: 'Align', text: 'Noticing is the skill. Everything else follows.' },
    { id: 'c10', kind: 'Design', text: 'Put the big things where you usually have room.' },
    { id: 'c11', kind: 'Inspire', text: 'Some weeks you plant. Some weeks you harvest.' },
    { id: 'c12', kind: 'Real', text: "Your to-do list doesn't know what day of your cycle it is. You do." },
    { id: 'c13', kind: 'Reframe', text: 'Low energy is information, not failure.' },
    { id: 'c14', kind: 'Nurture', text: 'Options, not rules.' },
    { id: 'c15', kind: 'Align', text: 'Patterns appear when you stop judging the data.' },
    { id: 'c16', kind: 'Design', text: 'Leave one evening this week unplanned, on purpose.' },
    { id: 'c17', kind: 'Inspire', text: 'Your best ideas may not keep office hours.' },
    { id: 'c18', kind: 'Real', text: 'You are allowed to cancel plans with yourself, too.' },
    { id: 'c19', kind: 'Reframe', text: 'Self-trust is built one small check-in at a time.' },
    { id: 'c20', kind: 'Nurture', text: 'Water, a walk, a window. Start there.' },
    { id: 'c21', kind: 'Align', text: 'What felt heavy last cycle may feel light this one.' },
    { id: 'c22', kind: 'Design', text: 'Capacity is a budget. Spend it on purpose.' },
    { id: 'c23', kind: 'Inspire', text: 'Make something small today and let it be enough.' },
    { id: 'c24', kind: 'Real', text: 'Hustle is not a hormone.' }
  ],
  // Together: everything is preset, so nothing typed is ever shared.
  together: {
    questions: [
      { id: 'q01', text: 'What helped most this week?', answers: ['Rest', 'Good food', 'Moving my body', 'Saying no'] },
      { id: 'q02', text: 'How full is your cup today?', answers: ['Nearly empty', 'Half', 'Mostly full', 'Overflowing'] },
      { id: 'q03', text: 'What are you craving more of?', answers: ['Quiet', 'Company', 'Sleep', 'Something new'] },
      { id: 'q04', text: 'Where did your energy go this week?', answers: ['Work', 'People I love', 'My home', 'Myself'] },
      { id: 'q05', text: 'What would make tomorrow easier?', answers: ['An early night', 'One less task', 'A real meal', 'Fresh air'] },
      { id: 'q06', text: 'How are you speaking to yourself lately?', answers: ['Harshly', 'Neutral', 'Kindly', 'Still learning'] },
      { id: 'q07', text: 'Which part of your rhythm surprised you?', answers: ['My energy', 'My mood', 'My focus', 'My appetite'] },
      { id: 'q08', text: 'What did you let go of this week?', answers: ['A plan', 'A worry', 'A should', 'Nothing yet'] }
    ],
    notes: [
      "You're not behind. You're in rhythm.",
      'Rest counts. It always did.',
      'Your pace is allowed.',
      'Someone out there is having the same kind of day. You are not alone in it.',
      'Low energy is information, not failure.',
      'You showed up today. That is enough.',
      'Be as gentle with yourself as you would be with a friend.',
      'Some weeks you plant. Some weeks you harvest.',
      'Your body is not a problem to solve.',
      'You can begin again at any hour.',
      'A small step still moves you.',
      'Thinking of you, whoever you are.'
    ],
    dailyNotes: 3
  },
  // Aura Flow: aura colors come from the member's check-in, phase and her own choices.
  // The readings use aura color tradition for reflection; the camera only takes the portrait.
  glow: {
    colors: [
      { id: 'rosewood', name: 'Rosewood', word: 'Tender', hex: '#D98C86', meaning: 'Softness, rest and care. A color for days when gentleness is the wise choice.', ask: 'What would feel kind to you in the next hour?', option: 'Leave one thing undone on purpose today.', aura: 'In aura color tradition, rosewood is the color of a soft, caring heart. It often shows up when you are giving a lot or need some of that care back.', gift: "You notice what people need, and you're good at making things feel safe.", care: 'Let some of the care you give flow back to you today.' },
      { id: 'ember', name: 'Ember', word: 'Driven', hex: '#E0875A', meaning: 'Warmth and momentum. A color for wanting to start, move or say yes.', ask: 'Where do you want to put this warmth first?', option: 'Pick the one task that would feel good to finish.', aura: 'Ember is a warm, active color in aura tradition, linked with drive, courage and getting things moving.', gift: 'You can turn an idea into a first step quickly.', care: 'Pace the fire, so it warms you without burning you out.' },
      { id: 'honey', name: 'Honey', word: 'Bright', hex: '#EDB95C', meaning: 'Lightness, play and easy company. A color for reaching outward.', ask: 'Who would you like to share something good with?', option: 'Send one message you have been meaning to send.', aura: 'Honey gold is a sunny color in aura tradition, linked with joy, confidence and easy connection.', gift: 'Your lightness lifts the people around you.', care: 'Make room for play, not only for tasks.' },
      { id: 'sage', name: 'Sage', word: 'Steady', hex: '#98BE8C', meaning: 'Steadiness and slow growth. A color for tending what is already in motion.', ask: 'What small routine is holding you up right now?', option: 'Do the next small step, then stop.', aura: 'Sage green is a grounded color in aura tradition, linked with growth, balance and steady care.', gift: 'You keep things growing with patient, small steps.', care: 'Trust slow progress. It still counts.' },
      { id: 'lagoon', name: 'Lagoon', word: 'Clear', hex: '#5EAAA6', meaning: 'Clarity and calm focus. A color for sorting, deciding and seeing plainly.', ask: 'What do you already know that you have not said out loud?', option: 'Write down the one decision you are ready to make.', aura: 'Lagoon teal is a calm, clear color in aura tradition, linked with focus, insight and seeing things as they are.', gift: 'You can cut through noise and find the next clear step.', care: 'Protect some quiet time so that clarity has space.' },
      { id: 'tide', name: 'Tide', word: 'Open', hex: '#7099CC', meaning: 'Honest words and open listening. A color for conversations.', ask: 'What would you say if you said it simply?', option: 'Say one true thing, kindly.', aura: 'Tide blue is a communicating color in aura tradition, linked with honesty, expression and listening.', gift: 'Your words land when they are simple and true.', care: 'Say what you mean, and leave space to hear back.' },
      { id: 'lavender', name: 'Lavender', word: 'Dreamy', hex: '#B09ED4', meaning: 'Imagination and wandering thought. A color for ideas that are not ready yet.', ask: 'What are you daydreaming about lately?', option: 'Give an idea ten unhurried minutes on paper.', aura: 'Lavender is a dreaming color in aura tradition, linked with imagination, intuition and creative ideas.', gift: 'You see possibilities before others do.', care: 'Write the ideas down before they drift off.' },
      { id: 'plum', name: 'Plum', word: 'Inward', hex: '#956FA6', meaning: 'Depth and turning inward. A color for noticing what sits underneath.', ask: 'What are you feeling that you have been too busy to name?', option: 'Take five quiet minutes with no input.', aura: 'Plum is a deep color in aura tradition, linked with reflection, inner wisdom and turning inward.', gift: 'You understand things at a deeper level when you give them time.', care: 'Let yourself go quiet without calling it falling behind.' },
      { id: 'pearl', name: 'Pearl', word: 'Quiet', hex: '#EFE6D6', meaning: 'Space and a blank page. A color for pausing before the next thing.', ask: 'What could you make room for by doing less?', option: 'Clear one small surface, on your desk or in your day.', aura: 'Pearl is a light, open color in aura tradition, linked with new beginnings, space and a clean slate.', gift: 'You can start fresh without carrying everything with you.', care: 'Clear a little space before you fill it again.' }
    ],
    // Where each color sits on the portrait, and the question that position asks.
    places: [
      { id: 'crown', name: 'Your crown', line: 'The energy around you today' },
      { id: 'left', name: 'Your left side', line: 'What you are releasing' },
      { id: 'right', name: 'Your right side', line: 'What you are moving toward' }
    ],
    phaseColor: { Menstrual: 'rosewood', Follicular: 'sage', Ovulatory: 'honey', Luteal: 'plum', 'Week 1': 'rosewood', 'Week 2': 'sage', 'Week 3': 'honey', 'Week 4': 'plum' },
    // From today's check-in: the strongest score suggests what you reach for, the softest what you set down.
    high: { Energy: 'ember', Mood: 'honey', Focus: 'lagoon', Capacity: 'sage' },
    low: { Energy: 'pearl', Mood: 'rosewood', Focus: 'lavender', Capacity: 'tide' },
    honest: 'Aura Flow is for reflection and fun. Your aura colors are read from your check-in, your phase and your choices; the camera takes the portrait. It is not a medical or scientific reading.',
    phaseNote: { Menstrual: 'In your menstrual days, an aura like this often asks for rest and fewer demands.', Follicular: 'In your follicular days, an aura like this often leans toward fresh starts and new plans.', Ovulatory: 'In your ovulatory days, an aura like this often reaches outward, toward people and conversation.', Luteal: 'In your luteal days, an aura like this often turns inward, toward finishing and sorting.' },
    freePerWeek: 3,
    frames: [
      { id: 'cream', name: 'Cream film', flow: false },
      { id: 'gold', name: 'Gold edge', flow: true },
      { id: 'tint', name: 'Phase tint', flow: true }
    ]
  },
  milestones: [
    { at: 3, title: 'First sprouts', text: 'Three check-ins. Your garden has started.' },
    { at: 7, title: 'First bloom', text: 'Seven check-ins. Your first flower has opened.' },
    { at: 14, title: 'Half a cycle', text: 'Fourteen check-ins. Patterns are starting to show.' },
    { at: 28, title: 'Full circle', text: 'Twenty-eight check-ins. A whole rhythm, in your own words.' }
  ],
  support: [
    'Periods that suddenly change a lot, stop for three months or more, or are very heavy',
    'Pain that stops you doing everyday things',
    'Low mood, anxiety or thoughts of harming yourself that last or feel overwhelming',
    'Any symptom that worries you'
  ]
};
