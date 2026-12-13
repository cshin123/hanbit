window.KDATA = window.KDATA || {};
// Each quiz item: q = sentence with ___, opts = choices, a = index of correct choice, en = translation
window.KDATA.grammar = [
  {
    id: 'g01', unit: 'u1', title: 'Topic marker 은/는', pattern: 'Noun + 은 (after consonant) / 는 (after vowel)',
    explain: 'Marks the <b>topic</b>: "as for X…". Use it to introduce yourself, to contrast things, or to talk about something already known. Use 은 after a final consonant (받침), 는 after a vowel.',
    examples: [['저는 학생이에요.', 'I am a student. (As for me, I\'m a student.)'], ['이름은 민수예요.', 'My name is Minsu.'], ['커피는 좋아해요. 차는 안 좋아해요.', 'Coffee, I like. Tea, I don\'t.']],
    quiz: [
      { q: '저___ 미국 사람이에요.', opts: ['은', '는'], a: 1, en: 'I am American.' },
      { q: '선생님___ 친절해요.', opts: ['은', '는'], a: 0, en: 'The teacher is kind.' },
      { q: '오늘___ 바빠요.', opts: ['은', '는'], a: 0, en: 'Today, I\'m busy.' }
    ]
  },
  {
    id: 'g02', unit: 'u1', title: 'To be: 이에요/예요', pattern: 'Noun + 이에요 (after consonant) / 예요 (after vowel)',
    explain: 'The polite way to say "<b>is / am / are</b>" for nouns: "X is Y". The question form is the same with rising intonation. The negative is <b>아니에요</b>: "Noun + 이/가 아니에요" = "is not".',
    examples: [['저는 학생이에요.', 'I am a student.'], ['이거 커피예요?', 'Is this coffee?'], ['저는 선생님이 아니에요.', 'I am not a teacher.']],
    quiz: [
      { q: '제 이름은 지수___.', opts: ['이에요', '예요'], a: 1, en: 'My name is Jisu.' },
      { q: '여기는 학교___.', opts: ['이에요', '예요'], a: 1, en: 'This place is a school.' },
      { q: '저는 학생___.', opts: ['이에요', '예요'], a: 0, en: 'I am a student.' },
      { q: '이건 물이 ___.', opts: ['아니에요', '없어요', '예요'], a: 0, en: 'This is not water.' }
    ]
  },
  {
    id: 'g03', unit: 'u2', title: 'There is / have: 있어요 / 없어요', pattern: 'Noun + 이/가 있어요 / 없어요',
    explain: '<b>있어요</b> means "there is / I have / is located". <b>없어요</b> is the opposite: "there isn\'t / I don\'t have". The subject marker <b>이</b> (after consonant) / <b>가</b> (after vowel) usually marks the thing that exists.',
    examples: [['돈이 없어요.', 'I don\'t have money.'], ['동생이 있어요?', 'Do you have a younger sibling?'], ['화장실이 어디에 있어요?', 'Where is the bathroom?']],
    quiz: [
      { q: '시간___ 없어요.', opts: ['이', '가'], a: 0, en: 'I don\'t have time.' },
      { q: '친구___ 있어요.', opts: ['이', '가'], a: 1, en: 'I have a friend.' },
      { q: '오늘은 수업이 ___. 쉬어요!', opts: ['있어요', '없어요'], a: 1, en: 'There\'s no class today. I\'m resting!' }
    ]
  },
  {
    id: 'g04', unit: 'u2', title: 'Requests: 주세요', pattern: 'Noun (+ number + counter) + 주세요',
    explain: '"<b>Please give me</b> …" — the most useful phrase for shopping and ordering. Counting things uses <b>native numbers</b> with a counter: 한 개, 두 개, 세 개, 네 개 (하나→한, 둘→두, 셋→세, 넷→네 before a counter).',
    examples: [['물 주세요.', 'Water, please.'], ['사과 세 개 주세요.', 'Three apples, please.'], ['커피 두 잔 주세요.', 'Two coffees, please.']],
    quiz: [
      { q: '사과 ___ 개 주세요. (2)', opts: ['둘', '두', '이'], a: 1, en: 'Two apples, please.' },
      { q: '커피 ___ 잔 주세요. (1)', opts: ['한', '하나', '일'], a: 0, en: 'One coffee, please.' },
      { q: '표 ___ 장 주세요. (3)', opts: ['삼', '셋', '세'], a: 2, en: 'Three tickets, please.' }
    ]
  },
  {
    id: 'g05', unit: 'u3', title: 'Object marker 을/를', pattern: 'Noun + 을 (after consonant) / 를 (after vowel)',
    explain: 'Marks the <b>object</b> — the thing being eaten, drunk, watched, bought. Korean word order is Subject–Object–Verb: "I coffee drink." In casual speech it is often dropped.',
    examples: [['밥을 먹어요.', 'I eat rice/a meal.'], ['커피를 마셔요.', 'I drink coffee.'], ['한국어를 공부해요.', 'I study Korean.']],
    quiz: [
      { q: '빵___ 먹어요.', opts: ['을', '를'], a: 0, en: 'I eat bread.' },
      { q: '우유___ 마셔요.', opts: ['을', '를'], a: 1, en: 'I drink milk.' },
      { q: '영화___ 봐요.', opts: ['을', '를'], a: 1, en: 'I watch a movie.' }
    ]
  },
  {
    id: 'g06', unit: 'u3', title: 'Present tense: -아요/어요', pattern: 'Verb stem + 아요 (ㅏ/ㅗ) / 어요 (others) / 하다 → 해요',
    explain: 'Remove <b>다</b> from the dictionary form to get the stem. If the last vowel of the stem is <b>ㅏ or ㅗ</b>, add 아요; otherwise add 어요. Anything ending in 하다 becomes <b>해요</b>. Vowels often merge: 가 + 아요 → 가요, 마시 + 어요 → 마셔요, 보 + 아요 → 봐요.',
    examples: [['먹다 → 먹어요', 'eat'], ['좋다 → 좋아요', 'be good'], ['가다 → 가요', 'go'], ['마시다 → 마셔요', 'drink'], ['공부하다 → 공부해요', 'study']],
    quiz: [
      { q: '앉다 → ___', opts: ['앉아요', '앉어요'], a: 0, en: 'sit' },
      { q: '읽다 → ___', opts: ['읽아요', '읽어요'], a: 1, en: 'read' },
      { q: '오다 → ___', opts: ['오어요', '와요', '오요'], a: 1, en: 'come' },
      { q: '일하다 → ___', opts: ['일하요', '일해요', '일하어요'], a: 1, en: 'work' }
    ]
  },
  {
    id: 'g07', unit: 'u4', title: 'Location / time: 에', pattern: 'Place/Time + 에',
    explain: '<b>에</b> marks <b>where you go</b> (학교에 가요), <b>where something is</b> (집에 있어요), and <b>when</b> something happens (세 시에, 월요일에). Note: 오늘, 내일, 어제, 지금 don\'t take 에.',
    examples: [['학교에 가요.', 'I go to school.'], ['일곱 시에 일어나요.', 'I get up at seven.'], ['주말에 영화를 봐요.', 'I watch movies on the weekend.']],
    quiz: [
      { q: '집___ 가요.', opts: ['에', '를', '는'], a: 0, en: 'I go home.' },
      { q: '토요일___ 만나요.', opts: ['을', '에', '가'], a: 1, en: 'Let\'s meet on Saturday.' },
      { q: '내일 ___ 가요. (school)', opts: ['학교에', '학교를', '학교가'], a: 0, en: 'Tomorrow I\'m going to school.' }
    ]
  },
  {
    id: 'g08', unit: 'u4', title: 'Place of action: 에서', pattern: 'Place + 에서',
    explain: '<b>에서</b> marks the place where an <b>action happens</b>: "at / in". Compare: 카페<b>에</b> 가요 (go <i>to</i> the café) vs. 카페<b>에서</b> 공부해요 (study <i>at</i> the café). It also means "from": 미국에서 왔어요.',
    examples: [['카페에서 공부해요.', 'I study at a café.'], ['회사에서 일해요.', 'I work at a company.'], ['미국에서 왔어요.', 'I came from the US.']],
    quiz: [
      { q: '도서관___ 책을 읽어요.', opts: ['에', '에서'], a: 1, en: 'I read books at the library.' },
      { q: '도서관___ 가요.', opts: ['에', '에서'], a: 0, en: 'I go to the library.' },
      { q: '식당___ 밥을 먹어요.', opts: ['에', '에서'], a: 1, en: 'I eat at a restaurant.' }
    ]
  },
  {
    id: 'g09', unit: 'u4', title: 'Past tense: -았/었어요', pattern: 'Stem + 았어요 (ㅏ/ㅗ) / 었어요 (others) / 했어요',
    explain: 'Same vowel rule as the present tense, but add <b>-았어요 / -었어요</b>. 하다 → <b>했어요</b>. Merges: 가다 → 갔어요, 오다 → 왔어요, 마시다 → 마셨어요, 보다 → 봤어요.',
    examples: [['어제 영화를 봤어요.', 'I watched a movie yesterday.'], ['밥 먹었어요?', 'Did you eat?'], ['주말에 공부했어요.', 'I studied on the weekend.']],
    quiz: [
      { q: '어제 친구를 ___. (만나다)', opts: ['만나요', '만났어요', '만날 거예요'], a: 1, en: 'I met a friend yesterday.' },
      { q: '먹다 → ___', opts: ['먹았어요', '먹었어요'], a: 1, en: 'ate' },
      { q: '하다 → ___', opts: ['하었어요', '했어요', '핬어요'], a: 1, en: 'did' }
    ]
  },
  {
    id: 'g10', unit: 'u5', title: 'Polite requests: -(으)세요', pattern: 'Stem + 세요 (after vowel) / 으세요 (after consonant)',
    explain: 'A polite instruction or request: "<b>please do</b>…". Shop staff and taxi drivers use it constantly. For a softer request ("could you…"), use <b>-아/어 주세요</b>: 가 주세요, 말해 주세요.',
    examples: [['오른쪽으로 가세요.', 'Please go right.'], ['여기 앉으세요.', 'Please sit here.'], ['천천히 말해 주세요.', 'Please speak slowly.']],
    quiz: [
      { q: '여기서 ___. (기다리다)', opts: ['기다리세요', '기다리으세요'], a: 0, en: 'Please wait here.' },
      { q: '이거 ___. (읽다)', opts: ['읽세요', '읽으세요'], a: 1, en: 'Please read this.' },
      { q: '강남역까지 가 ___.', opts: ['주세요', '있어요', '예요'], a: 0, en: 'To Gangnam Station, please.' }
    ]
  },
  {
    id: 'g11', unit: 'u5', title: 'Negation: 안 / -지 않아요', pattern: '안 + verb  /  stem + 지 않아요',
    explain: 'Two ways to say "<b>don\'t</b>": put <b>안</b> before the verb (short, spoken), or add <b>-지 않아요</b> to the stem (a bit more formal). For 하다 verbs, 안 goes before 하다: 공부 안 해요. <b>못</b> means "can\'t" (ability): 못 가요 = I can\'t go.',
    examples: [['고기를 안 먹어요.', 'I don\'t eat meat.'], ['멀지 않아요.', 'It\'s not far.'], ['오늘은 못 가요.', 'I can\'t go today.']],
    quiz: [
      { q: '저는 커피를 ___ 마셔요.', opts: ['안', '못', '지'], a: 0, en: 'I don\'t drink coffee.' },
      { q: '운동 ___ 해요.', opts: ['안', '않'], a: 0, en: 'I don\'t exercise.' },
      { q: '비싸___ 않아요.', opts: ['지', '고', '서'], a: 0, en: 'It\'s not expensive.' }
    ]
  },
  {
    id: 'g12', unit: 'u6', title: 'Honorifics: -(으)세요 for others', pattern: 'Stem + (으)세요 when the subject is respected',
    explain: 'When talking <b>about</b> someone older or respected (parents, teachers), add <b>-(으)시-</b> to the verb: 이에요 → 이세요, 커요 → 크세요, 있어요 → 계세요. Never use it about yourself.',
    examples: [['어머니는 선생님이세요.', 'My mother is a teacher.'], ['아버지는 키가 크세요.', 'My father is tall.'], ['할머니는 집에 계세요.', 'Grandma is at home.']],
    quiz: [
      { q: '선생님은 한국 사람___.', opts: ['이세요', '이에요'], a: 0, en: 'The teacher is Korean. (respectful)' },
      { q: '저는 학생___.', opts: ['이세요', '이에요'], a: 1, en: 'I am a student.' },
      { q: '할아버지는 집에 ___.', opts: ['있어요', '계세요'], a: 1, en: 'Grandpa is at home. (respectful)' }
    ]
  },
  {
    id: 'g13', unit: 'u7', title: 'Want to: -고 싶어요', pattern: 'Verb stem + 고 싶어요',
    explain: 'Expresses what <b>you want to do</b>. Just attach to the stem — no vowel rules! Ask others with 뭐 하고 싶어요? (What do you want to do?)',
    examples: [['한국에 가고 싶어요.', 'I want to go to Korea.'], ['뭐 먹고 싶어요?', 'What do you want to eat?'], ['쉬고 싶어요.', 'I want to rest.']],
    quiz: [
      { q: '영화를 ___ 싶어요. (보다)', opts: ['보고', '봐고', '봐요'], a: 0, en: 'I want to watch a movie.' },
      { q: '김치를 먹___ 싶어요.', opts: ['어', '고', '아'], a: 1, en: 'I want to eat kimchi.' }
    ]
  },
  {
    id: 'g14', unit: 'u7', title: 'And: -고', pattern: 'Stem + 고 + next clause',
    explain: 'Links two actions or descriptions: "<b>and (then)</b>". The tense goes on the last verb only. 밥을 먹고 커피를 마셔요 = I eat and (then) drink coffee.',
    examples: [['밥을 먹고 커피를 마셔요.', 'I eat and then drink coffee.'], ['이 식당은 싸고 맛있어요.', 'This restaurant is cheap and delicious.'], ['숙제를 하고 잤어요.', 'I did homework and went to sleep.']],
    quiz: [
      { q: '방이 깨끗하___ 넓어요.', opts: ['고', '고 싶어요', '서'], a: 0, en: 'The room is clean and spacious.' },
      { q: '운동하___ 샤워해요.', opts: ['고', '어요'], a: 0, en: 'I exercise and then shower.' }
    ]
  },
  {
    id: 'g15', unit: 'u8', title: 'Because / so: -아서/어서', pattern: 'Stem + 아서 (ㅏ/ㅗ) / 어서 (others) / 해서',
    explain: 'Gives a <b>reason</b>: "because… so…". Same vowel rule as -아요/어요. The tense goes on the final verb only. Not used with commands ("so do X").',
    examples: [['배고파서 밥을 먹었어요.', 'I was hungry, so I ate.'], ['비가 와서 집에 있어요.', 'It\'s raining, so I\'m at home.'], ['피곤해서 일찍 잤어요.', 'I was tired, so I went to bed early.']],
    quiz: [
      { q: '추워___ 집에 있어요. (춥다)', opts: ['서', '고'], a: 0, en: 'It\'s cold, so I\'m at home.' },
      { q: '바쁘다 → ___ 못 가요.', opts: ['바빠서', '바쁘서', '바뻐서'], a: 0, en: 'I\'m busy, so I can\'t go.' },
      { q: '피곤하다 → ___ 쉬어요.', opts: ['피곤하서', '피곤해서'], a: 1, en: 'I\'m tired, so I rest.' }
    ]
  },
  {
    id: 'g16', unit: 'u9', title: 'Future / plans: -(으)ㄹ 거예요', pattern: 'Stem + ㄹ 거예요 (vowel) / 을 거예요 (consonant)',
    explain: 'Talks about <b>plans and the future</b>: "will / am going to". Stems ending in ㄹ just add 거예요: 놀다 → 놀 거예요.',
    examples: [['내일 부산에 갈 거예요.', 'I\'m going to go to Busan tomorrow.'], ['주말에 뭐 할 거예요?', 'What will you do this weekend?'], ['점심에 비빔밥을 먹을 거예요.', 'I\'ll eat bibimbap for lunch.']],
    quiz: [
      { q: '내일 친구를 ___. (만나다)', opts: ['만날 거예요', '만났어요'], a: 0, en: 'I will meet a friend tomorrow.' },
      { q: '책을 ___. (읽다)', opts: ['읽ㄹ 거예요', '읽을 거예요'], a: 1, en: 'I will read a book.' },
      { q: '다음 주에 여행___ 거예요.', opts: ['할', '하을', '해'], a: 0, en: 'I\'ll travel next week.' }
    ]
  },
  {
    id: 'g17', unit: 'u9', title: 'Can: -(으)ㄹ 수 있어요', pattern: 'Stem + ㄹ/을 수 있어요 (can) / 없어요 (can\'t)',
    explain: 'Expresses <b>ability or possibility</b>. Same ㄹ/을 rule as the future tense.',
    examples: [['한국어를 할 수 있어요.', 'I can speak Korean.'], ['매운 음식을 먹을 수 있어요?', 'Can you eat spicy food?'], ['오늘은 갈 수 없어요.', 'I can\'t go today.']],
    quiz: [
      { q: '수영___ 수 있어요?', opts: ['할', '하을'], a: 0, en: 'Can you swim?' },
      { q: '김치를 먹___ 수 있어요.', opts: ['ㄹ', '을'], a: 1, en: 'I can eat kimchi.' }
    ]
  }
];
