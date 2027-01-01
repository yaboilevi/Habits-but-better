// Habit research shown as widgets on the Stats page. Text is taken from overhaul/research/02-condensed-cited.md and 03-suggested-habits.md.
// Numbers in [brackets] point to the Sources list. Plain text only: the page escapes it.
window.RESEARCH = {
  intro: 'What the studies say about forming and keeping habits, and the starter habits built from them. Citation numbers match the Sources widget.',
  sections: [
    {
      id: 'form',
      title: 'How habits form and what breaks them',
      summary: 'Timing, misses, and what makes a habit automatic.',
      points: [
        'Automaticity rises along a curve that levels off. In Lally et al. (2010) the time to reach it varied widely between people. The "66 days" figure is a median estimate from the study, and the model projected 18 to 254 days for different people. Do not use 66 as a fixed target [1][2].',
        'Missing one opportunity did not materially change the formation curve in Lally et al. (2010) [1]. Repeated misses had a cumulative effect and lowered the maximum automaticity reached [3].',
        'Breaking an existing habit needs more effortful strategies than forming a new one [3].',
        'Habits are learned links between a context and a response. Repetition in a stable context builds them, and the cued response then fires without a goal mediating it [4].',
        'Past behaviour predicts future behaviour directly mainly when the behaviour is frequent and the context is stable. Otherwise intention does more of the work [5].',
        'In a meta-analysis of 267 studies, habit and intention each independently predicted behaviour. Habit effects were stronger for behaviours with high opportunity for habit formation and lower complexity [6].',
        'In health psychology, habit is defined as a cue-driven process, not simply frequent behaviour [7].'
      ]
    },
    {
      id: 'keep',
      title: 'What helps keep a habit',
      summary: 'If-then plans, reminders, and what the evidence says about tracking.',
      points: [
        'If-then plans (implementation intentions) link a situation to a response [8]. A meta-analysis of 94 tests (over 8,000 participants) found d = 0.65 on goal attainment, beyond goal intention alone [9]. Later narrower meta-analyses report smaller effects, so expect less than 0.65 in practice.',
        'In a review of 115 habit apps, reminders helped repetition but hindered automaticity. Event-based cues increased automaticity. Positive reinforcement had little effect [10].',
        'A gym-habit study found that consistency, low behavioural complexity, and a supportive environment predicted habit formation. About four sessions a week for six weeks was the minimum to form the habit [11].',
        'Self-monitoring: a consistent link to weight loss was found across 22 studies, but the evidence was judged weak. Paper diaries were most common [12].'
      ]
    },
    {
      id: 'streaks',
      title: 'Streaks, missed days, and recovery',
      summary: 'Why a broken streak can hurt, and what helps people recover.',
      points: [
        'Logged intact streaks raised later engagement more than logged broken streaks, across seven studies. The effect was stronger when people blamed themselves for the break and weaker when the streak could be repaired [23].',
        'The authors suggest apps might avoid focusing on broken streaks, but say more research is needed [23].',
        'Dieters in a field study (8-day intake tracking) did not overeat after a diet violation. This contrasts with lab studies [24].',
        'Supporting streaks: some people report that a broken streak hardened their resolve. This is practitioner opinion and has not been checked against the original source [25].',
        'Against heavy streak pressure: a 2026 design review warns that prompts and streak pressure can create fatigue. This is practitioner opinion and has not been checked [27].',
        'A vendor analysis of 859 streak designs discusses loss aversion in streak design. It is not peer-reviewed, and it does not show that a missed day has little effect on habit formation [26].'
      ]
    },
    {
      id: 'health',
      title: 'Health-backed habits and evidence strength',
      summary: 'Movement, sleep, screens, mindfulness, social contact, writing, and spaced practice.',
      points: [
        'Daily movement: WHO 2020 guidelines [15]. Strong (guideline). 150 to 300 minutes of moderate or 75 to 150 minutes of vigorous activity a week; muscle strengthening on 2 or more days a week (adults).',
        'Consistent sleep schedule: CDC sleep guidance [16]. Strong (guideline). 7 or more hours for adults; the same bedtime and wake time, including weekends.',
        'Screen cutoff before bed: Hale & Guan 2015 systematic review [17]. Moderate; observational, mostly children and adolescents. Most of 67 studies linked screen use to worse sleep.',
        'Mindfulness or meditation: Goyal et al. 2014 meta-analysis [18]. Moderate for anxiety, small for depression, little evidence for sleep, weight, or substance use. Anxiety effect 0.38 at 8 weeks and 0.22 at 3 to 6 months.',
        'Social contact: Holt-Lunstad et al. 2010 meta-analysis [19]. Strong for mortality (observational). Odds ratio 1.50 for stronger relationships; 148 studies, 308,849 participants.',
        'Expressive writing: Frattaroli 2006 [20] and Smyth 1998 [21]. Small effect. Frattaroli: average r = .075. Smyth: d = 0.47 across healthy-sample studies.',
        'Spaced practice: Cepeda et al. 2006 review [22]. Strong in lab studies (verbal recall). Distributed practice beat massed practice.',
        'Adults are the population for the WHO and CDC figures. Screen-time evidence is mainly for children and adolescents.'
      ]
    },
    {
      id: 'gaps',
      title: 'What the research does not tell us',
      summary: 'Open questions, so the app does not promise more than the evidence does.',
      points: [
        'No study tested how many habits a person should track at once. Lower complexity is the only pointer [6].',
        'No controlled trial compares reset streaks with forgiving or soft-score designs in habit apps [23].',
        'Habit stacking (pairing a new habit with an existing one) is practitioner framing, not a tested method [28]. No controlled trial was found.',
        'Whether a reward is needed for habit formation is an open empirical question [13]. Few direct trials exist.',
        'Habit formation may be neither necessary nor sufficient to sustain change [13].',
        'No study found that tracking a specific habit, such as water intake, improves outcomes. Water guidance is reference values only.',
        'Tidying and home environment: no relevant evidence found.',
        'Identity-based framing, friction, and temptation bundling were not searched in depth.',
        'Few real-world habit-tracking studies meet published design standards. A guideline paper proposes criteria for tracking real-world habit formation [14].',
        'Full texts for Lally et al. (2010) and Gardner et al. (2012) were not accessible. Their numbers come from excerpts and summaries.'
      ]
    }
  ],
  habitGroups: [
    {
      id: 'sleep', title: 'Sleep', summary: 'Bedtime, sleep length, and screens.',
      habits: [
        { name: 'Same bedtime and wake time', schedule: 'Daily', evidence: 'Guideline [16]', note: 'CDC asks for the same times on weekends too. Anchor to a fixed wake time.' },
        { name: 'Sleep at least 7 hours', schedule: 'Daily', evidence: 'Guideline [16]', note: 'For adults. Track as a yes or no.' },
        { name: 'Screens off before bed', schedule: 'Daily', evidence: 'Observational [17]', note: 'The studies give no cutoff time. Pick one and say so in the habit name.' }
      ]
    },
    {
      id: 'movement', title: 'Movement', summary: 'Weekly activity targets from WHO guidance.',
      habits: [
        { name: '30 minutes of movement', schedule: 'Weekly on Mon, Tue, Wed, Thu, Fri', evidence: 'Guideline [15]', note: '150 minutes a week spread over five days. The split is our arithmetic. Attach to an existing event [10].' },
        { name: 'Strength training', schedule: 'Weekly on Mon, Thu', evidence: 'Guideline [15]', note: 'WHO: muscle strengthening on 2 or more days a week.' },
        { name: 'Exercise session', schedule: 'Weekly on Mon, Tue, Thu, Sat', evidence: 'Observational [11]', note: 'About four sessions a week for six weeks was the minimum to form the habit [11].' }
      ]
    },
    {
      id: 'food', title: 'Food and water', summary: 'Simple daily food and drink habits.',
      habits: [
        { name: 'Drink a glass of water after waking', schedule: 'Daily', evidence: 'Practical suggestion', note: 'No study found that tracking water improves outcomes. An event cue after waking fits [10].' },
        { name: 'Cook one meal at home', schedule: 'Weekly on Sun', evidence: 'Practical suggestion', note: 'No direct evidence in the sources.' },
        { name: 'Eat a vegetable with dinner', schedule: 'Daily', evidence: 'Practical suggestion', note: 'No direct evidence in the sources.' }
      ]
    },
    {
      id: 'mind', title: 'Mind and mood', summary: 'Meditation, writing, and check-ins.',
      habits: [
        { name: 'Meditate for 10 minutes', schedule: 'Daily', evidence: 'Trial evidence [18]', note: '10 minutes is our choice. The anxiety effect fell from 0.38 at 8 weeks to 0.22 at 3 to 6 months.' },
        { name: 'Write about feelings', schedule: 'Weekly on Wed, Sun', evidence: 'Trial evidence [20], [21]', note: 'Small effect. Frattaroli average r = .075; Smyth d = 0.47 in healthy samples. Set expectations low.' },
        { name: 'Five-minute mood check-in', schedule: 'Daily', evidence: 'Practical suggestion', note: 'Matches the Mood widget on the tracker. Evidence for logging is weak [12].' }
      ]
    },
    {
      id: 'learning', title: 'Learning', summary: 'Spaced review and short practice.',
      habits: [
        { name: 'Review last week\u2019s notes', schedule: 'Weekly on Mon, Wed, Fri', evidence: 'Trial evidence [22]', note: 'Spaced practice beat cramming in lab studies of verbal recall.' },
        { name: 'Read 10 pages', schedule: 'Daily', evidence: 'Practical suggestion', note: 'No direct evidence in the sources.' },
        { name: 'Practise a new skill for 20 minutes', schedule: 'Weekly on Tue, Thu, Sat', evidence: 'Practical suggestion', note: 'Spacing idea from [22], not tested on skills.' }
      ]
    },
    {
      id: 'home', title: 'Home', summary: 'Small routines around the house.',
      habits: [
        { name: 'Make the bed', schedule: 'Daily', evidence: 'Practical suggestion', note: 'No tidying evidence was found.' },
        { name: 'Weekly reset', schedule: 'Weekly on Sun', evidence: 'Practical suggestion', note: 'No direct evidence in the sources.' },
        { name: 'Replace the air filter', schedule: 'Monthly on day 1', evidence: 'Practical suggestion', note: 'No direct evidence in the sources.' }
      ]
    },
    {
      id: 'social', title: 'Social', summary: 'Contact with other people.',
      habits: [
        { name: 'Call one person', schedule: 'Weekly on Sat', evidence: 'Observational [19]', note: 'The link is to relationships in general (observational). The day is our choice.' },
        { name: 'See a friend in person', schedule: 'Monthly on days 1 and 15', evidence: 'Practical suggestion', note: 'Frequency is our choice. [19] is background only.' },
        { name: 'Send a thank-you message', schedule: 'Daily', evidence: 'Practical suggestion', note: 'No direct evidence in the sources.' }
      ]
    },
    {
      id: 'planning', title: 'Planning', summary: 'If-then plans and simple logs.',
      habits: [
        { name: 'Write an if-then plan', schedule: 'Daily', evidence: 'Trial evidence [8], [9]', note: 'Form: "If it is 7am, then I walk." Later narrower meta-analyses found smaller effects than d = 0.65.' },
        { name: 'Log habits each evening', schedule: 'Daily', evidence: 'Weak evidence [12]', note: 'The evidence comes from weight-loss self-monitoring, so it is a weak fit. Keep it to a tick, not analysis.' },
        { name: 'After brushing teeth, floss', schedule: 'Daily', evidence: 'Practical suggestion', note: 'Habit stacking is practitioner framing [28]; no controlled trial.' }
      ]
    }
  ],
  sources: [
    { n: 1, text: 'Lally, P., van Jaarsveld, C. H. M., Potts, H. W. W., & Wardle, J. (2010). How are habits formed: Modelling habit formation in the real world. European Journal of Social Psychology, 40(6), 998–1009. DOI 10.1002/ejsp.674', url: 'https://onlinelibrary.wiley.com/doi/10.1002/ejsp.674' },
    { n: 2, text: 'University of Surrey. "Does it really take 66 days to form a habit? We asked the expert, Dr Pippa Lally."', url: 'https://www.surrey.ac.uk/news/does-it-really-take-66-days-form-habit-we-asked-expert-dr-pippa-lally' },
    { n: 3, text: 'Gardner, B., Lally, P., & Wardle, J. (2012). Making health habitual: the psychology of \u2018habit-formation\u2019 and general practice. British Journal of General Practice, 62(605), 664–666.', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3505409/' },
    { n: 4, text: 'Wood, W., & Neal, D. T. (2007). A new look at habits and the habit–goal interface. Psychological Review, 114(4), 843–863.', url: 'https://pubmed.ncbi.nlm.nih.gov/17907866/' },
    { n: 5, text: 'Ouellette, J. A., & Wood, W. (1998). Habit and intention in everyday life. Psychological Bulletin, 124(1), 54–74.', url: 'https://dornsife.usc.edu/wendy-wood/wp-content/uploads/sites/183/2023/10/Ouellette.Wood_.1998_Habit_and_intention_in_everyday_life.pdf' },
    { n: 6, text: 'Hagger, M. S., et al. (2023). Effects of habit and intention on behavior: Meta-analysis and test of key moderators. Motivation Science, 9(2), 73–94. DOI 10.1037/mot0000294.', url: 'https://jyx.jyu.fi/handle/123456789/93397' },
    { n: 7, text: 'Gardner, B. (2015). A review and analysis of the use of \u2018habit\u2019 in understanding, predicting and influencing health-related behaviour. Health Psychology Review, 9(3), 277–295.', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4566897' },
    { n: 8, text: 'Gollwitzer, P. M. (1999). Implementation intentions: Strong effects of simple plans. American Psychologist, 54, 493–503. DOI 10.1037/0003-066X.54.7.493.', url: 'https://doi.org/10.1037/0003-066X.54.7.493' },
    { n: 9, text: 'Gollwitzer, P. M., & Sheeran, P. (2006). Implementation intentions and goal achievement: A meta-analysis of effects and processes. Advances in Experimental Social Psychology, 38, 69–119.', url: 'https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f' },
    { n: 10, text: 'Stawarz, K., Cox, A. L., & Blandford, A. (2015). Beyond self-tracking and reminders: designing smartphone apps that support habit formation. CHI 2015.', url: 'https://discovery.ucl.ac.uk/id/eprint/1468224/' },
    { n: 11, text: 'Kaushal, N., & Rhodes, R. E. (2015). Exercise habit formation in new gym members: a longitudinal study. Journal of Behavioral Medicine, 38(4), 652–663.', url: 'https://pubmed.ncbi.nlm.nih.gov/25851609/' },
    { n: 12, text: 'Burke, L. E., Wang, J., & Sevick, M. A. (2011). Self-monitoring in weight loss: a systematic review of the literature. Journal of the American Dietetic Association, 111(1), 92–102. DOI 10.1016/j.jada.2010.10.008.', url: 'https://pubmed.ncbi.nlm.nih.gov/21185970/' },
    { n: 13, text: 'Gardner, B., & Lally, P. (2023). Habit and habitual behaviour. Health Psychology Review, 17(3), 490–496. DOI 10.1080/17437199.2022.2105249. First published online in 2022.', url: 'https://discovery.ucl.ac.uk/id/eprint/10155780/' },
    { n: 14, text: 'Gardner, B., Rebar, A., & Lally, P. (2022). How does habit form? Guidelines for tracking real-world habit formation. Cogent Psychology, 9(1), 2041277. DOI 10.1080/23311908.2022.2041277.', url: 'https://discovery.ucl.ac.uk/10144814/1/23311908.2022.pdf' },
    { n: 15, text: 'Bull, F. C., et al. (2020). World Health Organization 2020 guidelines on physical activity and sedentary behaviour. British Journal of Sports Medicine, 54(24), 1451–1462.', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7719906/' },
    { n: 16, text: 'Centers for Disease Control and Prevention. Sleep tip sheet and \u201cAbout Sleep\u201d pages (undated).', url: 'https://www.cdc.gov/sleep/about/index.html' },
    { n: 17, text: 'Hale, L., & Guan, S. (2015). Screen time and sleep among school-aged children and adolescents: a systematic literature review. Sleep Medicine Reviews, 21, 50–58.', url: 'https://pubmed.ncbi.nlm.nih.gov/25193149/' },
    { n: 18, text: 'Goyal, M., et al. (2014). Meditation programs for psychological stress and well-being: a systematic review and meta-analysis. JAMA Internal Medicine.', url: 'https://pubmed.ncbi.nlm.nih.gov/24395196/' },
    { n: 19, text: 'Holt-Lunstad, J., Smith, T. B., & Layton, J. B. (2010). Social relationships and mortality risk: a meta-analytic review. PLoS Medicine, 7(7), e1000316.', url: 'https://journals.plos.org/plosmedicine/article/info%3Adoi%2F10.1371%2Fjournal.pmed.1000316' },
    { n: 20, text: 'Frattaroli, J. (2006). Experimental disclosure and its moderators: a meta-analysis. Psychological Bulletin, 132(6), 823–865.', url: 'https://pubmed.ncbi.nlm.nih.gov/17073523/' },
    { n: 21, text: 'Smyth, J. M. (1998). Written emotional expression: Effect sizes, outcome types, and moderating variables. Journal of Consulting and Clinical Psychology, 66(1), 174–184.', url: 'https://pubmed.ncbi.nlm.nih.gov/9489272/' },
    { n: 22, text: 'Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. Psychological Bulletin, 132(3), 354–380.', url: 'https://pubmed.ncbi.nlm.nih.gov/16719566/' },
    { n: 23, text: 'Silverman, J., & Barasch, A. (2023). On or off track: How (broken) streaks affect consumer decisions. Journal of Consumer Research, 49(6), 1095–1117. DOI 10.1093/jcr/ucac029.', url: 'https://udspace.udel.edu/items/42ce576b-8e1f-429a-8541-e29e48dbcfbb' },
    { n: 24, text: 'Tomiyama, A. J., Moskovich, A. A., Haltom, K. E. B., Ju, T., & Mann, T. (2009). Consumption after a diet violation: Disinhibition or compensation? Psychological Science, 20(10), 1275–1281.', url: 'https://journals.sagepub.com/doi/abs/10.1111/j.1467-9280.2009.02436.x' },
    { n: 25, text: 'Scientific American. \u201cWhy Keeping a Streak Boosts Your Motivation.\u201d (journalism or practitioner)', url: 'https://www.scientificamerican.com/article/why-keeping-a-streak-boosts-your-motivation/' },
    { n: 26, text: 'Mobbin. \u201cStreaks are about losing: a study of 859 streak designs.\u201d (vendor analysis, not peer-reviewed)', url: 'https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs' },
    { n: 27, text: 'Smashing Magazine (2026). \u201cDesigning a Streak System: The UX and Psychology of Streaks.\u201d (practitioner)', url: 'https://www.smashingmagazine.com/2026/02/designing-streak-system-ux-psychology/' },
    { n: 28, text: 'Clear, J. (2018). Atomic Habits. Avery. (practitioner book; habit-stacking framing)', url: 'https://en.wikipedia.org/wiki/Atomic_Habits' }
  ]
};
