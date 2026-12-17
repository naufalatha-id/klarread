export const SAMPLE_MATERIALS = [
  {
    id: 'computer-science',
    index: '01',
    discipline: 'Computer Science',
    title: 'Asymptotic Complexity & Binary Search Trees',
    meta: 'Algorithms · 2 min read',
    excerpt:
      'How balanced search structures maintain logarithmic lookup bounds when scaling to millions of ordered records.',
    rawText: `Asymptotic analysis provides a formal framework for evaluating how an algorithm's runtime and memory consumption scale relative to input size n, abstracting away hardware-specific constants. Big-O notation characterizes an upper bound on growth rate: a linear scan operates in O(n) time, whereas binary search on a sorted array achieves O(log n) by halving the candidate interval on every comparison.

When datasets require frequent insertions and deletions alongside ordered retrieval, a static sorted array becomes inefficient due to O(n) element shifting. Binary Search Trees (BSTs) resolve this by organizing nodes hierarchically so that every key in a node's left subtree is strictly smaller, and every key in its right subtree is strictly larger. However, inserting sorted data into an unguarded BST degrades its topology into a skewed linked list, collapsing search performance back to O(n). Self-balancing trees such as AVL trees and Red-Black trees enforce structural invariants via local rotations, guaranteeing a worst-case height of O(log n) across all dynamic operations.`,
    studyPack: {
      title: 'Asymptotic Complexity & Binary Search Trees',
      discipline: 'Computer Science',
      readingTime: '2 min',
      summaryPoints: [
        'Big-O notation measures how runtime or memory grows as input size increases, independent of hardware speed.',
        'Binary search reaches O(log n) by discarding half of the remaining data at each step, but requires sorted input.',
        'Unbalanced Binary Search Trees can degrade into linear chains (O(n)) when given pre-sorted insertions.',
        'Self-balancing trees (AVL, Red-Black) apply local node rotations to preserve O(log n) worst-case height.',
      ],
      eli5Text: `Imagine looking up a friend's name in a massive printed phone book. Instead of reading from page one (linear search), you open straight to the middle and decide whether to look left or right. Cutting the problem in half each time is O(log n) efficiency.

A Binary Search Tree works like a branching signpost for those names. If you add names in strict alphabetical order without reorganizing the signposts, you end up walking down one long straight hallway instead of a balanced tree. Self-balancing trees automatically rearrange nearby signposts whenever one side grows too tall, keeping every lookup short and predictable.`,
      glossary: [
        {
          term: 'Asymptotic analysis',
          definition:
            'A mathematical method for describing algorithm performance as input size approaches infinity.',
          analogy: 'Comparing fuel efficiency per 100 miles rather than timing a single short drive.',
        },
        {
          term: 'Structural invariants',
          definition:
            'Rules about tree balance or color properties that must remain true after every insertion or deletion.',
          analogy: 'Building codes that ensure every floor of a tower stays evenly supported.',
        },
        {
          term: 'Local rotations',
          definition:
            'Constant-time pointer swaps between a parent and child node that reduce tree height while preserving sorted order.',
          analogy: 'Shifting books slightly on a shelf to keep the divider centered without re-sorting the whole library.',
        },
      ],
      quiz: [
        {
          id: 'cs-q1',
          question: 'Why does an unbalanced Binary Search Tree degrade to O(n) lookup when keys are inserted in sorted order?',
          options: [
            'Every new node attaches to the same side, forming a single linear chain.',
            'Sorting keys causes hash collisions inside the root node.',
            'The tree switches from binary comparisons to breadth-first traversal.',
            'Memory allocation doubles after every leaf comparison.',
          ],
          correctIndex: 0,
          rationale:
            'Sorted insertions repeatedly place each new key as the right child of the previous node, creating height n instead of log n.',
        },
        {
          id: 'cs-q2',
          question: 'What primary limitation of a static sorted array do self-balancing BSTs solve?',
          options: [
            'Sorted arrays cannot support O(log n) binary search.',
            'Insertions and deletions in a sorted array require O(n) element shifting.',
            'Arrays cannot store numeric keys in contiguous memory.',
            'Sorted arrays require pointer rotations on every read.',
          ],
          correctIndex: 1,
          rationale:
            'While binary search on a sorted array is O(log n), inserting or removing an element shifts up to n neighbors.',
        },
        {
          id: 'cs-q3',
          question: 'How do AVL and Red-Black trees preserve O(log n) worst-case operation bounds?',
          options: [
            'By rebuilding the entire tree from scratch after every query.',
            'By enforcing balance invariants through O(1) local rotations.',
            'By restricting keys to integers smaller than the root.',
            'By caching every path in an auxiliary hash table.',
          ],
          correctIndex: 1,
          rationale:
            'Local rotations rebalance skewed subtrees immediately after updates without altering the sorted in-order traversal.',
        },
      ],
      flashcards: [
        {
          id: 'cs-f1',
          front: 'What does O(log n) time complexity signify intuitively?',
          back: 'Each step eliminates a fixed fraction (typically half) of the remaining search space, so doubling the input adds only one extra step.',
        },
        {
          id: 'cs-f2',
          front: 'State the core Binary Search Tree ordering invariant.',
          back: 'For any node N, every key in its left subtree is strictly less than N, and every key in its right subtree is strictly greater than N.',
        },
        {
          id: 'cs-f3',
          front: 'Why are tree rotations considered "local" operations?',
          back: 'They only reassign a small constant number of parent/child pointers around the imbalanced node, taking O(1) time.',
        },
      ],
    },
  },
  {
    id: 'biology',
    index: '02',
    discipline: 'Biology',
    title: 'Cellular Respiration & ATP Synthesis',
    meta: 'Cell Biology · 2 min read',
    excerpt:
      'Tracing how eukaryotic cells convert biochemical energy from glucose into usable adenosine triphosphate.',
    rawText: `Cellular respiration is the coordinated metabolic pathway through which eukaryotic cells oxidize nutrient molecules—principally glucose—to synthesize adenosine triphosphate (ATP), the universal energy currency of the cell. The process unfolds across three coupled stages: glycolysis in the cytosol, the citric acid cycle within the mitochondrial matrix, and oxidative phosphorylation along the inner mitochondrial membrane.

During glycolysis, one six-carbon glucose molecule is cleaved into two three-carbon pyruvate molecules, yielding a net gain of two ATP and two NADH electron carriers without requiring oxygen. In aerobic conditions, pyruvate enters the mitochondria and feeds the citric acid cycle, generating additional NADH and FADH2. These high-energy electron carriers subsequently donate electrons to the electron transport chain, driving protons across the inner membrane to establish an electrochemical gradient. ATP synthase harnesses this proton-motive force to phosphorylate ADP into roughly 28 to 32 molecules of ATP per glucose.`,
    studyPack: {
      title: 'Cellular Respiration & ATP Synthesis',
      discipline: 'Biology',
      readingTime: '2 min',
      summaryPoints: [
        'Cellular respiration converts chemical energy stored in glucose into ATP across three connected stages.',
        'Glycolysis splits glucose into two pyruvate molecules in the cytosol without needing oxygen (net 2 ATP).',
        'The citric acid cycle extracts high-energy electrons into carrier molecules (NADH and FADH2) inside the mitochondria.',
        'Oxidative phosphorylation uses a proton gradient and ATP synthase to generate the majority of cellular ATP.',
      ],
      eli5Text: `Think of glucose as an uncashed large bill, and ATP as the exact coins every machine inside your cells accepts. Cellular respiration is the currency exchange counter that breaks glucose down safely without wasting energy as heat.

First, in the outer workspace (cytosol), glycolysis snaps one 6-carbon glucose in half into two 3-carbon pieces, handing out 2 quick ATP coins. Next, inside the cell's power plant (mitochondria), those pieces are stripped of energized electrons. Finally, those electrons power pumps that fill a proton reservoir behind a membrane dam; as protons rush back through a molecular turbine called ATP synthase, they spin out dozens of fresh ATP coins.`,
      glossary: [
        {
          term: 'Oxidative phosphorylation',
          definition:
            'The final aerobic stage of respiration where electron transport powers ATP production via a proton gradient.',
          analogy: 'A hydroelectric dam using stored water pressure to spin turbines and generate electricity.',
        },
        {
          term: 'Proton-motive force',
          definition:
            'Potential energy stored in an unequal concentration and electrical charge of hydrogen ions across a membrane.',
          analogy: 'Air compressed inside a scuba tank waiting to rush out through a valve.',
        },
        {
          term: 'Electron carriers (NADH / FADH2)',
          definition:
            'Coenzymes that temporarily transport high-energy electrons from early metabolic reactions to the transport chain.',
          analogy: 'Rechargeable battery packs shuttling power from solar panels to the main grid.',
        },
      ],
      quiz: [
        {
          id: 'bio-q1',
          question: 'Where does glycolysis occur, and does it require molecular oxygen?',
          options: [
            'In the mitochondrial matrix; requires oxygen.',
            'In the cytosol; does not require oxygen.',
            'Across the outer nuclear envelope; requires oxygen.',
            'Inside the inner mitochondrial membrane; requires carbon dioxide.',
          ],
          correctIndex: 1,
          rationale:
            'Glycolysis takes place in the cytosol and proceeds anaerobically, producing 2 net ATP and 2 pyruvate per glucose.',
        },
        {
          id: 'bio-q2',
          question: 'What directly powers the enzyme ATP synthase during oxidative phosphorylation?',
          options: [
            'Direct cleavage of glucose molecules in the cytosol.',
            'Light absorption by mitochondrial pigments.',
            'The electrochemical proton gradient across the inner mitochondrial membrane.',
            'Passive diffusion of pyruvate out of the cell.',
          ],
          correctIndex: 2,
          rationale:
            'The electron transport chain pumps protons into the intermembrane space, creating the proton-motive force that drives ATP synthase.',
        },
        {
          id: 'bio-q3',
          question: 'What is the primary role of NADH and FADH2 in cellular respiration?',
          options: [
            'They serve as structural lipids in the cell membrane.',
            'They transport high-energy electrons to the electron transport chain.',
            'They directly cleave six-carbon glucose into pyruvate.',
            'They neutralize excess oxygen inside the cytosol.',
          ],
          correctIndex: 1,
          rationale:
            'NADH and FADH2 carry energized electrons harvested from glycolysis and the citric acid cycle to power proton pumping.',
        },
      ],
      flashcards: [
        {
          id: 'bio-f1',
          front: 'Name the three sequential stages of aerobic cellular respiration.',
          back: '1) Glycolysis (cytosol), 2) Citric acid cycle (mitochondrial matrix), and 3) Oxidative phosphorylation (inner mitochondrial membrane).',
        },
        {
          id: 'bio-f2',
          front: 'What are the net outputs of glycolysis from one glucose molecule?',
          back: '2 pyruvate molecules, 2 net ATP, and 2 NADH.',
        },
        {
          id: 'bio-f3',
          front: 'Why is oxygen essential for the final stage of respiration?',
          back: 'Oxygen acts as the terminal electron acceptor at the end of the electron transport chain, allowing electrons to keep flowing.',
        },
      ],
    },
  },
  {
    id: 'law-and-society',
    index: '03',
    discipline: 'Law & Society',
    title: 'Procedural Due Process & Administrative Fairness',
    meta: 'Constitutional Law · 2 min read',
    excerpt:
      'Examining how notice, impartial hearings, and proportionality protect individuals from arbitrary state decisions.',
    rawText: `Procedural due process is a foundational constitutional safeguard requiring government bodies to follow fair, transparent, and predictable procedures before depriving any person of life, liberty, or property. Unlike substantive due process—which scrutinizes whether a law unjustifiably restricts fundamental rights—procedural due process focuses on the mechanics of decision-making: adequate notice of proposed action, a meaningful opportunity to be heard, and adjudication by an impartial decision-maker.

In modern administrative law, courts evaluate procedural sufficiency using a balancing test that weighs three competing factors: the private interest affected by official action, the risk of erroneous deprivation under existing rules alongside the probable value of additional safeguards, and the government's fiscal and administrative interest. Consequently, terminating essential public benefits or academic enrollment typically demands formal pre-action hearings, whereas minor regulatory infractions may rely on streamlined written review followed by prompt post-action appeal.`,
    studyPack: {
      title: 'Procedural Due Process & Administrative Fairness',
      discipline: 'Law & Society',
      readingTime: '2 min',
      summaryPoints: [
        'Procedural due process requires fair decision-making steps before the state removes liberty or property.',
        'Its three core pillars are timely notice, a meaningful opportunity to be heard, and an impartial adjudicator.',
        'Courts calibrate how formal a hearing must be by balancing private stakes, error risk, and administrative burden.',
        'High-stakes deprivations require pre-action hearings, while low-stakes rules may use written review with appeal.',
      ],
      eli5Text: `Suppose a school decides to suspend a student or a city wants to revoke a business permit. Procedural due process does not ask whether the rule itself is good or bad—it asks whether the decision was made fairly.

Fairness starts with three basic promises: tell the person clearly what is happening and why (notice), let them share their side of the story before a final verdict (opportunity to be heard), and make sure the judge is neutral rather than personally invested (impartiality). When the stakes are life-changing, the process must be thorough upfront; for small penalties, a quick written review plus an appeal keeps things fair without grinding public services to a halt.`,
      glossary: [
        {
          term: 'Procedural due process',
          definition:
            'Constitutional rules governing how the state must conduct proceedings before imposing a deprivation.',
          analogy: 'Referee rules requiring a clear foul call and video review before ejecting a player from a match.',
        },
        {
          term: 'Substantive due process',
          definition:
            'Legal doctrine assessing whether a government law or policy itself violates fundamental rights regardless of procedure.',
          analogy: 'Questioning whether a rule is fair at all, rather than whether it was enforced politely.',
        },
        {
          term: 'Erroneous deprivation',
          definition:
            'The mistaken loss of a legal right, benefit, or property caused by inaccurate facts or rushed review.',
          analogy: 'Canceling someone’s train ticket because of a clerical typo without letting them show their receipt.',
        },
      ],
      quiz: [
        {
          id: 'law-q1',
          question: 'How does procedural due process differ from substantive due process?',
          options: [
            'Procedural due process governs the fairness of decision-making steps rather than the underlying policy goal.',
            'Procedural due process applies only to criminal trials, never administrative agencies.',
            'Substantive due process eliminates the need for notice or hearings.',
            'Procedural due process forbids any government agency from issuing fines.',
          ],
          correctIndex: 0,
          rationale:
            'Procedural due process evaluates how a decision is reached (notice, hearing, neutrality), while substantive due process evaluates the validity of the law itself.',
        },
        {
          id: 'law-q2',
          question: 'Which three elements form the baseline of procedural fairness?',
          options: [
            'Jury selection, monetary bail, and public broadcast.',
            'Adequate notice, opportunity to be heard, and an impartial decision-maker.',
            'Unanimous verdicts, mandatory counsel, and lifetime appeals.',
            'Written affidavits, legislative approval, and automatic injunctions.',
          ],
          correctIndex: 1,
          rationale:
            'Across administrative and judicial settings, notice, a meaningful hearing, and neutrality prevent arbitrary official action.',
        },
        {
          id: 'law-q3',
          question: 'In the administrative balancing test, why might minor infractions use written review instead of a formal live hearing?',
          options: [
            'Because administrative agencies are exempt from constitutional standards.',
            'Because low private stakes and low error risk are weighed against public administrative efficiency.',
            'Because written notices cannot be appealed in court.',
            'Because oral hearings are unconstitutional for regulatory matters.',
          ],
          correctIndex: 1,
          rationale:
            'Courts weigh the private interest and risk of error against government efficiency, requiring full pre-action hearings only where stakes warrant them.',
        },
      ],
      flashcards: [
        {
          id: 'law-f1',
          front: 'What are the three prongs of the procedural balancing test?',
          back: '1) The private interest affected, 2) The risk of erroneous deprivation and value of extra safeguards, and 3) The government’s administrative/fiscal burden.',
        },
        {
          id: 'law-f2',
          front: 'Define "adequate notice" in administrative fairness.',
          back: 'Timely, clear communication informing the affected party of the proposed action, legal basis, and how to contest it.',
        },
        {
          id: 'law-f3',
          front: 'Why must an adjudicator be impartial?',
          back: 'An unbiased decision-maker ensures outcomes rest on evidence and law rather than personal interest or institutional prejudice.',
        },
      ],
    },
  },
];

export function buildFallbackStudyPack(rawText) {
  const words = rawText.trim().split(/\s+/).filter(Boolean);
  const sentences = rawText
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.trim().length > 15);

  const previewPoints = sentences.slice(0, 4).map((s) => s.trim());
  const firstHeading = words.slice(0, 6).join(' ');

  return {
    title: `${firstHeading}${words.length > 6 ? '…' : ''}`,
    discipline: 'Custom Material',
    readingTime: `${Math.max(1, Math.ceil(words.length / 180))} min`,
    summaryPoints:
      previewPoints.length > 0
        ? previewPoints
        : [
            'Your study passage has been structured into readable segments for focused review.',
            'Live Gemini API simplification will synthesize tailored key points in Sprint 2.',
          ],
    eli5Text: `This workspace preview displays your pasted material (${words.length} words) inside KlarRead's accessible reading canvas.\n\nIn Sprint 1 (Demo Mode), sample materials load full AI-structured ELI5 explanations, glossaries, quizzes, and flashcards. Custom pasted passages preserve your source text cleanly and include starter active-recall prompts ready for Gemini API integration in Sprint 2.`,
    glossary: [
      {
        term: 'Active recall',
        definition:
          'A study method that strengthens memory by retrieving answers from mind rather than passively rereading.',
        analogy: 'Testing yourself on route directions instead of staring at the map.',
      },
      {
        term: 'Cognitive load',
        definition:
          'The total mental effort required to hold and process information in working memory.',
        analogy: 'Trying to carry too many loose items without a tray.',
      },
    ],
    quiz: [
      {
        id: 'custom-q1',
        question: 'Which study workflow minimizes passive rereading and learning waste?',
        options: [
          'Combining plain-language reading with immediate active recall checks.',
          'Highlighting every sentence on the page in bright colors.',
          'Reading dense walls of text continuously without breaks.',
          'Skipping comprehension checks until exam day.',
        ],
        correctIndex: 0,
        rationale:
          'Pairing accessible comprehension with immediate quizzes or flashcards exposes knowledge gaps early.',
      },
      {
        id: 'custom-q2',
        question: 'How does KlarRead handle custom material when running in Demo Mode?',
        options: [
          'It crashes with an API key error.',
          'It falls back gracefully to a structured local study workspace.',
          'It uploads user notes to a third-party server for storage.',
          'It disables all reading and quiz tabs.',
        ],
        correctIndex: 1,
        rationale:
          'KlarRead guarantees uninterrupted reliability by serving a structured client-side study workspace whenever live AI is offline or unconfigured.',
      },
    ],
    flashcards: [
      {
        id: 'custom-f1',
        front: 'Why break dense study text into a Key Point Summary and Plain Language view?',
        back: 'Reducing visual and linguistic complexity frees working memory to focus on core concepts rather than decoding jargon.',
      },
      {
        id: 'custom-f2',
        front: 'What is the purpose of the Dual-Pane Workspace?',
        back: 'Keeping adaptive reading on the left and active evaluation on the right eliminates tab-switching friction.',
      },
    ],
  };
}
