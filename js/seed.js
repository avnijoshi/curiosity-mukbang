// Five sample topics. They are added only when a new vault is created with the "sample topics" box ticked.
// Update entries are real, dated items with their sources; quiz scores and review dates are made up.
window.CM = window.CM || {};
CM.sampleTopics = (today, addDays) => {
  const ago = n => addDays(today, -n), ahead = n => addDays(today, n);
  const ev = (d, score, weak = [], mode = 'review') => ({ date: ago(d), score, weak, mode, count: 3 });
  const mcq = (concept, prompt, options, answer, why) => ({ type: 'mcq', concept, prompt, options, answer, why });
  const open = (type, concept, prompt, answer, points) => ({ type, concept, prompt, answer, points });
  return [
    {
      id: 'sample-thinking', dish: 1, title: 'Thinking, Fast and Slow', type: 'book', authorOrChannel: 'Daniel Kahneman', sourceUrl: '',
      tags: ['psychology', 'decision-making', 'cognition', 'evidence'], createdAt: ago(41),
      summary: `## The one-paragraph version
Judgement runs on two modes. **System 1** is fast, automatic and always on. **System 2** is slow, effortful and lazy, so it usually signs off on whatever System 1 suggests.

## What I want to keep
- We answer an *easier* question than the one asked, and rarely notice the swap.
- Losses weigh more than equal gains, which bends choices away from expected value.
- Confidence tracks how *coherent* a story is, not how much evidence supports it.
- The outside view (base rates) beats the inside view (this case feels special).

> Practical habit: before a big decision, ask what usually happens to people in this position.`,
      keyConcepts: [
        { term: 'System 1 and System 2', gist: 'Fast automatic thinking and slow deliberate thinking, where the slow mode mostly endorses the fast one.' },
        { term: 'Substitution', gist: 'Swapping a hard question for an easier one and answering that instead.' },
        { term: 'Loss aversion', gist: 'A loss hurts more than an equal gain pleases, measured from a reference point.' },
        { term: 'Anchoring', gist: 'A number seen first pulls later estimates towards it, even when irrelevant.' },
        { term: 'Outside view', gist: 'Forecasting from how similar cases turned out, rather than from the details of this one.' }
      ],
      recommendations: [
        { title: 'Noise: A Flaw in Human Judgment', type: 'book', reason: 'Kahneman, Sibony and Sunstein move from bias to scatter: why the same case gets different verdicts.', url: '' },
        { title: 'Superforecasting', type: 'book', reason: 'Tetlock shows the outside view working in practice, with scored predictions.', url: '' },
        { title: 'Bounded rationality', type: 'concept', reason: "Herbert Simon's earlier frame: people satisfice under limits rather than fail at optimising.", url: '' }
      ],
      updates: [
        { id: 'u1', date: '2024-09-16', headline: 'Loss aversion may be less universal than student samples suggest', summary: 'Chapman, Snowberg and colleagues measured a representative sample and found a large share of people who emphasise gains over losses.', sourceUrl: 'https://cris.unibo.it/retrieve/fffcc5c1-a0d5-4a85-b917-220c6a821afd/rdae093.pdf', read: false },
        { id: 'u2', date: '2020-05-18', headline: 'Prospect theory holds up in a 19-country replication', summary: 'More than 4,000 people in 13 languages repeated the 1979 choices, and about 90% of the original contrasts replicated.', sourceUrl: 'https://www.publichealth.columbia.edu/news/global-study-confirms-influential-theory-behind-loss-aversion', read: true }
      ],
      masteryScore: 72, intervalDays: 7, reps: 3, ease: 2.5, step: 2, lastReviewedDate: ago(7), nextReviewDate: today,
      evaluationHistory: [ev(38, 45, ['Loss aversion', 'Outside view'], 'depth'), ev(17, 67, ['Outside view']), ev(7, 80, ['Anchoring'])],
      questions: [
        mcq('Substitution', 'A manager is asked "Will this candidate succeed here in three years?" and answers confidently after a charming interview. What most likely happened?', ['They weighed base rates and then adjusted', 'They answered "Did I like them?" instead', 'System 2 overrode a weak first impression', 'They were anchored by the salary figure'], 1, 'The hard forecast was swapped for an easy feeling. The confidence comes from the ease of the second question.'),
        mcq('Loss aversion', 'An investor holds a falling share because selling would "make the loss real", yet sells winners early. Which idea explains both halves?', ['Regression to the mean', 'The halo effect', 'Loss aversion around a reference point', 'The planning fallacy'], 2, 'The purchase price is the reference point. Below it people gamble to avoid locking in a loss; above it they protect the gain.'),
        mcq('Outside view', 'Your team says a rewrite will take four months. Which response best applies the outside view?', ['Ask the most senior engineer for a gut check', 'Break the work into smaller tasks and add them up', 'Look up how long comparable rewrites really took', 'Add 20% because estimates run short'], 2, 'Breaking work down is still the inside view. The outside view starts with a reference class of finished projects.'),
        open('short', 'System 1 and System 2', 'Why does knowing about a bias rarely stop you from having it? Use the two systems in your answer.', 'Biases are produced by System 1, which is automatic and cannot be switched off. Knowledge lives in System 2, which is slow, limited and only steps in when something signals trouble. Since a biased answer feels fluent, no signal arrives.', ['Biases come from automatic System 1 processes', 'System 2 has to notice a problem before it steps in', 'A biased answer feels right, so nothing prompts a check']),
        open('eli5', 'Anchoring', "Explain anchoring to a ten-year-old, using something from a shop.", 'If a toy has a big "was 50" sign and now costs 30, 30 feels cheap, because 50 got into your head first. If you had never seen the 50, you might think 30 is a lot.', ['Uses an everyday price or number', 'Shows that the first number changes how the second one feels', 'Avoids jargon'])
      ]
    },
    {
      id: 'sample-blackhole', dish: 0, title: 'How to Understand What Black Holes Look Like', type: 'youtube', authorOrChannel: 'Veritasium', sourceUrl: 'https://www.youtube.com/watch?v=zUyH3XhpLTo',
      tags: ['astrophysics', 'relativity', 'imaging', 'evidence'], createdAt: ago(23),
      summary: `## What the picture shows
The dark centre is not the event horizon. It is a **shadow** about 2.6 times larger, because gravity bends light that would otherwise have missed the hole.

## What I want to keep
- Light can orbit at the *photon sphere*, at 1.5 Schwarzschild radii.
- We see the far side of the disk, lifted above and below the hole by lensing.
- One side is brighter because the plasma there is moving towards us.`,
      keyConcepts: [
        { term: 'Event horizon', gist: 'The boundary past which light cannot escape, at one Schwarzschild radius for a non-spinning hole.' },
        { term: 'Photon sphere', gist: 'The radius where gravity bends light into an unstable circular orbit.' },
        { term: 'Black hole shadow', gist: 'The dark region in the image, about 2.6 times the event horizon, made by captured light rays.' },
        { term: 'Relativistic beaming', gist: 'Matter moving towards us near light speed looks brighter than matter moving away.' }
      ],
      recommendations: [
        { title: 'First Image of a Black Hole!', type: 'youtube', reason: "Veritasium's follow-up, recorded once the real image was out.", url: 'https://www.youtube.com/watch?v=S_GVbuddri8' },
        { title: 'Black hole accretion disk visualization', type: 'article', reason: "NASA's simulation shows how lensing folds the far side of the disk into view.", url: 'https://svs.gsfc.nasa.gov/13326/' },
        { title: 'Black Holes and Time Warps', type: 'book', reason: "Kip Thorne's long-form history of the idea, from paradox to observation.", url: '' }
      ],
      updates: [
        { id: 'u1', date: '2026-08-04', headline: 'M87* mapped in two radio colours', summary: 'A team led by Shao Zhan-Zhan found that emission switches from opaque to transparent right at the radius of the famous ring, which helps separate plasma effects from gravity.', sourceUrl: 'https://www.mpifr-bonn.mpg.de/announcements/2026/m87-in-two-colours', read: false },
        { id: 'u2', date: '2025-09-16', headline: 'Magnetic pattern around M87* flipped between 2017 and 2021', summary: 'New Event Horizon Telescope images show polarised light reversing direction, so the field near the hole is changing over a few years.', sourceUrl: 'https://eventhorizontelescope.org/new-eht-images-reveal-unexpected-polarization-flips-at-m87', read: true }
      ],
      masteryScore: 46, intervalDays: 7, reps: 1, ease: 2.36, step: 0, lastReviewedDate: ago(8), nextReviewDate: ago(1),
      evaluationHistory: [ev(20, 33, ['Photon sphere', 'Relativistic beaming'], 'depth'), ev(8, 55, ['Photon sphere'])],
      questions: [
        mcq('Black hole shadow', 'Why is the dark region in the image larger than the event horizon?', ['The telescope blurs the edge outwards', 'Gravity captures light that passes well outside the horizon', 'Dust in the disk blocks the light', 'The hole is spinning too fast to image'], 1, 'Rays aimed as far out as about 2.6 Schwarzschild radii still get bent inwards and captured, so no light reaches us from that wider region.'),
        mcq('Relativistic beaming', 'If the plasma orbited in the opposite direction, what would change in the picture?', ['The bright side would switch sides', 'The shadow would shrink', 'The ring would vanish', 'Nothing would change'], 0, 'Brightness asymmetry comes from motion towards or away from us. Reverse the motion and the bright side moves.'),
        mcq('Photon sphere', 'What happens to a photon placed exactly on the photon sphere?', ['It always falls in', 'It always escapes', 'It can orbit, but any nudge sends it in or out', 'It stops moving'], 2, 'The orbit at 1.5 Schwarzschild radii exists but is unstable.'),
        open('short', 'Black hole shadow', 'How can we see the back of an accretion disk that sits behind the black hole?', 'Light leaving the far side of the disk is bent over and under the hole by its gravity, then travels to us, so the back appears as an arc above and below the shadow.', ['Light from the far side is bent by gravity', 'It travels over or under the hole to reach us', 'It appears as an arc around the shadow']),
        open('eli5', 'Event horizon', 'Explain an event horizon to a five-year-old.', 'Imagine a river that flows faster and faster towards a waterfall. At some point even the fastest swimmer cannot get back. The event horizon is that point, and the swimmer is light.', ['Uses a picture a child knows', 'Shows there is a point of no return', 'Says that even light cannot get out'])
      ]
    },
    {
      id: 'sample-room', dish: 4, title: 'The Chinese Room', type: 'concept', authorOrChannel: 'John Searle, 1980', sourceUrl: 'https://plato.stanford.edu/entries/chinese-room/',
      tags: ['philosophy', 'mind', 'cognition', 'ai'], createdAt: ago(30),
      summary: `## The setup
A person who reads no Chinese sits in a room with a rulebook. Notes in Chinese come in; by following the rules, they pass sensible replies out. To people outside, the room *understands* Chinese. The person inside does not.

## Searle's claim
**Syntax is not enough for semantics.** Running the right program cannot, on its own, produce understanding.

## Best objections
- **Systems reply:** the person is only a part; the whole room understands.
- **Robot reply:** connect the symbols to cameras and hands, and meaning gets a foothold.
- **Brain simulator reply:** what if the rules copy a Chinese speaker's neurons?`,
      keyConcepts: [
        { term: 'Syntax and semantics', gist: 'The formal shape of symbols compared with what they mean.' },
        { term: 'Strong AI', gist: 'The claim that the right program would literally have a mind, which is what Searle attacks.' },
        { term: 'Systems reply', gist: 'Understanding belongs to the whole room, not to the person following rules.' },
        { term: 'Robot reply', gist: 'Symbols could gain meaning through causal contact with the world.' }
      ],
      recommendations: [
        { title: 'Computing Machinery and Intelligence', type: 'article', reason: "Turing's 1950 paper proposes the behavioural test that the room is designed to pass without understanding.", url: '' },
        { title: 'Understanding Is Not a Scalar', type: 'article', reason: 'A 2026 preprint that splits understanding into structural, self-modelling and phenomenal parts.', url: 'https://philsci-archive.pitt.edu/28365' },
        { title: 'Symbol grounding problem', type: 'concept', reason: "Harnad's follow-on question: how do symbols connect to anything at all?", url: '' }
      ],
      updates: [
        { id: 'u1', date: '2026-07-30', headline: "New paper turns Peirce against Searle's room", summary: 'Writing in Frontiers in Psychology, the authors argue that unrestricted conversation could not be sustained without at least partial semantic understanding, and extend the case to language models.', sourceUrl: 'https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2026.1900073/full', read: false }
      ],
      masteryScore: 63, intervalDays: 7, reps: 2, ease: 2.5, step: 2, lastReviewedDate: ago(5), nextReviewDate: ahead(2),
      evaluationHistory: [ev(27, 50, ['Robot reply'], 'depth'), ev(5, 72, ['Systems reply'])],
      questions: [
        mcq('Strong AI', 'Which claim is the Chinese Room aimed at?', ['Computers are useful for studying the mind', 'The right program alone is enough for a mind', 'Machines will never behave intelligently', 'Brains do not process information'], 1, 'Searle accepts that machines can be useful and can act intelligently. He denies that running a program is sufficient for understanding.'),
        mcq('Systems reply', 'How does Searle answer the systems reply?', ['He concedes the point', 'He says the rulebook would be too large', 'He has the person memorise the whole system', 'He says rooms cannot think'], 2, 'If the person internalises every rule, they are the whole system and, he says, still understand no Chinese.'),
        open('short', 'Syntax and semantics', 'A language model answers questions about lemons well. Give the strongest case that it does understand lemons, then the strongest case that it does not.', 'For: its internal representations capture how lemons relate to other things, and those relations support new correct inferences. Against: it has only ever handled tokens, with no causal contact with lemons, so the relations are never tied to the thing itself.', ['Gives a real argument for understanding, such as useful structure or inference', 'Gives a real argument against, such as lack of grounding', 'Connects the argument to syntax and semantics']),
        open('eli5', 'Syntax and semantics', 'Explain the Chinese Room to a curious eight-year-old.', "Pretend you have a magic book. When someone hands you a note in a language you can't read, the book tells you which squiggles to write back. People think you speak the language, but you're only copying squiggles.", ['Includes following rules without knowing the meaning', 'Shows that outsiders are fooled', 'Leaves the question open or states the puzzle simply'])
      ]
    },
    {
      id: 'sample-attention', dish: 2, title: 'Attention Is All You Need', type: 'article', authorOrChannel: 'Vaswani et al., 2017', sourceUrl: 'https://arxiv.org/abs/1706.03762',
      tags: ['ai', 'machine-learning', 'sequence-models'], createdAt: ago(16),
      summary: `## The idea
Drop recurrence. Let every token look at every other token directly, and weigh what it finds. The result is the **Transformer**, which trains in parallel and handles long-range links well.

## What I want to keep
- Each token makes a *query*, a *key* and a *value*.
- Scores are divided by \`sqrt(d_k)\` so the softmax does not saturate.
- Several heads let the model track different relations at once.
- With no recurrence, position has to be added in.`,
      keyConcepts: [
        { term: 'Self-attention', gist: 'Each token builds its new representation as a weighted mix of all tokens.' },
        { term: 'Query, key, value', gist: 'What a token looks for, what it advertises, and what it passes on when matched.' },
        { term: 'Scaling by sqrt(d_k)', gist: 'Keeps dot products from growing with dimension and squashing softmax gradients.' },
        { term: 'Positional encoding', gist: 'Information about order added to the input, because attention alone ignores order.' }
      ],
      recommendations: [
        { title: 'The Illustrated Transformer', type: 'article', reason: "Jay Alammar's diagrams make the query-key-value step click.", url: 'https://jalammar.github.io/illustrated-transformer/' },
        { title: 'Mamba: Linear-Time Sequence Modeling', type: 'article', reason: 'A strong alternative to attention, useful for seeing what attention costs.', url: 'https://arxiv.org/abs/2312.00752' },
        { title: 'Gated Attention for Large Language Models', type: 'article', reason: 'A small change to the 2017 recipe that won a best paper award at NeurIPS 2025.', url: 'https://arxiv.org/abs/2505.06708' }
      ],
      updates: [
        { id: 'u1', date: '2025-11-26', headline: 'Gated attention wins a NeurIPS 2025 best paper award', summary: "The Qwen team's paper adds a learned gate after attention, which improves training stability and reduces the pull of the first token.", sourceUrl: 'https://blog.neurips.cc/2025/11/26/announcing-the-neurips-2025-best-paper-awards/', read: false }
      ],
      masteryScore: 34, intervalDays: 7, reps: 1, ease: 2.36, step: 0, lastReviewedDate: ago(7), nextReviewDate: today,
      evaluationHistory: [ev(15, 25, ['Query, key, value', 'Scaling by sqrt(d_k)'], 'depth'), ev(7, 40, ['Scaling by sqrt(d_k)'])],
      questions: [
        mcq('Positional encoding', 'You remove positional encodings from a Transformer encoder and shuffle the words of a sentence. What happens to each word\'s output?', ['It changes completely', 'It stays the same, just in shuffled order', 'It becomes zero', 'Only the first word changes'], 1, 'Self-attention treats its input as a set. Without positions, reordering the input only reorders the output.'),
        mcq('Scaling by sqrt(d_k)', 'What goes wrong if you skip the division by sqrt(d_k) in a high-dimensional model?', ['Memory use doubles', 'Attention becomes uniform', 'Softmax saturates and gradients become tiny', 'The heads become identical'], 2, 'Large dot products push softmax towards a single spike, where its gradient is close to zero.'),
        mcq('Self-attention', 'Doubling the sequence length does what to the number of attention scores?', ['Leaves it unchanged', 'Doubles it', 'Roughly quadruples it', 'Halves it'], 2, 'Every token scores every token, so the count grows with the square of the length.'),
        open('short', 'Query, key, value', 'In "The trophy did not fit in the case because it was too big", describe what the query from "it" and the key from "trophy" are doing.', 'The query from "it" encodes a search for the noun it refers to. The key from "trophy" advertises a large object that could be too big. They match strongly, so the value from "trophy" flows into the new representation of "it".', ['The query expresses what "it" is looking for', 'The key says what "trophy" offers', 'A strong match means the value of "trophy" is mixed into "it"']),
        open('eli5', 'Self-attention', 'Explain self-attention as if to a five-year-old at a party.', "Everyone at the party can hear everyone. When you want to know something, you listen hardest to the friends who know about it, and only a little to the others.", ['Everyone can hear everyone', 'You listen more to some than to others', 'What you hear changes what you know'])
      ]
    },
    {
      id: 'sample-bronze', dish: 5, title: 'The Bronze Age Collapse', type: 'youtube', authorOrChannel: 'Fall of Civilizations, documentary', sourceUrl: 'https://www.youtube.com/watch?v=B965f8AcNbw',
      tags: ['history', 'archaeology', 'complex-systems', 'evidence'], createdAt: ago(75),
      summary: `## What happened
Around 1200 to 1100 BC, the connected palace societies of the eastern Mediterranean broke down within a few generations. Mycenaean Greece and the Hittite Empire fell; Egypt survived, diminished.

## What I want to keep
- No single cause works. Drought, migration, war, earthquakes and lost trade **compounded**.
- Bronze needs copper *and* tin, often from far apart, so trade was a point of failure.
- The "Sea Peoples" may be as much a symptom as a cause.
- Palace economies were efficient and brittle.`,
      keyConcepts: [
        { term: 'Systems collapse', gist: 'Failure that spreads because the parts depend on each other.' },
        { term: 'Palace economy', gist: 'Central stores collect and redistribute goods, which is efficient but fragile.' },
        { term: 'Sea Peoples', gist: 'Groups named in Egyptian records, now often read as displaced migrants as well as raiders.' },
        { term: 'Tin dependency', gist: 'Bronze relied on scarce tin carried over long trade routes.' }
      ],
      recommendations: [
        { title: '1177 B.C.: The Year Civilization Collapsed', type: 'book', reason: "Eric Cline's case for many interacting causes, in readable detail.", url: '' },
        { title: 'Eric Cline on 1177 BC', type: 'article', reason: 'A talk that condenses the book.', url: 'https://worldhistory.org/video/1820' },
        { title: 'Normal accidents', type: 'concept', reason: "Charles Perrow's theory of failure in tightly coupled systems fits the palaces surprisingly well.", url: '' }
      ],
      updates: [
        { id: 'u1', date: '2026-07-24', headline: 'Worst droughts came when several climate cycles lined up', summary: 'A Stockholm University model of 8,000 years, published in Science Advances, suggests that overlapping natural cycles, not one event, made the drought around the collapse so severe.', sourceUrl: 'https://www.su.se/english/news/articles/2026-07-24-unravelling-the-climate-behind-the-collapse-of-bronze-age-civilizations', read: false }
      ],
      masteryScore: 86, intervalDays: 21, reps: 5, ease: 2.6, step: 3, lastReviewedDate: ago(12), nextReviewDate: ahead(9),
      evaluationHistory: [ev(72, 60, ['Palace economy'], 'depth'), ev(55, 78), ev(33, 85), ev(12, 92)],
      questions: [
        mcq('Systems collapse', 'Which modern event is the closest analogy to how the Bronze Age network failed?', ['One bank closing after a robbery', 'A supply chain where one port closure halts factories on three continents', 'A company losing a popular product', 'A town flooding every spring'], 1, 'The key feature is failure that spreads through dependence, not the size of the first shock.'),
        mcq('Tin dependency', 'Why was the bronze economy unusually exposed to lost trade?', ['Bronze rusted quickly', 'Copper and tin rarely occur together, and tin travelled far', 'Only Egypt knew how to smelt', 'Iron was already cheaper'], 1, 'Losing either metal stops production, and tin routes were long.'),
        mcq('Sea Peoples', 'What is the main problem with blaming everything on the Sea Peoples?', ['They never existed', 'They arrived 500 years later', 'Their movement may itself have been caused by the crisis', 'They only attacked Greece'], 2, 'Displacement by drought and disorder can make migrants a result of the collapse as well as a contributor.'),
        open('short', 'Palace economy', 'Why might an efficient, centralised palace economy recover badly from a run of bad harvests?', 'Stores, records and decisions sit in one place, so when the centre fails there is no local backup. Specialised workers depend on rations, and scribal knowledge disappears with the palace.', ['Everything depends on one centre', 'Little redundancy or local backup', 'Specialists or records are lost when the centre fails']),
        open('eli5', 'Systems collapse', 'Explain systems collapse using a child\'s block tower.', "If every block leans on the others, pulling out one can bring them all down. It isn't that the one block was so important. It's that they were all holding each other up.", ['Blocks depend on each other', 'A small loss spreads', 'The problem is the connection, not only the first block'])
      ]
    }
  ].map(t => ({ ...t, sample: true, questions: t.questions.map((q, i) => ({ id: t.id + '-q' + i, asked: 0, ...q })) }));
};
