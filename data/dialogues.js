window.KDATA = window.KDATA || {};
// Branching role-plays. Each node: { ko, en, choices: [{ ko, en, next, bad? }] }.
// A choice with `bad` is an unnatural answer: the learner sees the feedback and tries again.
// next: 'END' finishes the dialogue. A node with no choices also ends it.
window.KDATA.dialogues = [
  {
    id: 'd01', unit: 'u1', emoji: '🤝', title: '처음 만났어요', titleEn: 'Meeting a Classmate', npc: '하은 (Ha-eun)',
    setting: 'First day of Korean class. A classmate turns to you and smiles.',
    nodes: {
      start: { ko: '안녕하세요! 저는 하은이에요. 이름이 뭐예요?', en: 'Hi! I\'m Ha-eun. What\'s your name?', choices: [
        { ko: '안녕하세요! 저는 알렉스예요.', en: 'Hi! I\'m Alex.', next: 'n2' },
        { ko: '안녕히 가세요!', en: 'Goodbye!', bad: '안녕히 가세요 means "goodbye" — you just met! Introduce yourself with 저는 ___예요/이에요.' },
        { ko: '네, 맞아요.', en: 'Yes, that\'s right.', bad: '네, 맞아요 means "yes, that\'s right" — she asked for your name (이름).' }
      ] },
      n2: { ko: '만나서 반가워요, 알렉스 씨. 어느 나라 사람이에요?', en: 'Nice to meet you, Alex. Which country are you from?', choices: [
        { ko: '저는 미국 사람이에요.', en: 'I\'m American.', next: 'n3' },
        { ko: '저는 캐나다 사람이에요.', en: 'I\'m Canadian.', next: 'n3' },
        { ko: '저는 학생이에요.', en: 'I\'m a student.', bad: 'That means "I\'m a student". 어느 나라 = which country. Answer with (country) 사람이에요.' }
      ] },
      n3: { ko: '아, 그래요? 한국어를 정말 잘해요!', en: 'Oh, really? Your Korean is really good!', choices: [
        { ko: '아니에요. 아직 잘 못해요.', en: 'Not at all. I\'m not good yet.', next: 'n4' },
        { ko: '감사합니다!', en: 'Thank you!', next: 'n4' }
      ] },
      n4: { ko: '저는 대학생이에요. 알렉스 씨도 학생이에요?', en: 'I\'m a university student. Are you a student too, Alex?', choices: [
        { ko: '네, 저도 학생이에요.', en: 'Yes, I\'m a student too.', next: 'n5a' },
        { ko: '아니요, 저는 회사원이에요.', en: 'No, I\'m an office worker.', next: 'n5b' },
        { ko: '저도 하은이에요.', en: 'I\'m Ha-eun too.', bad: 'That means "I\'m Ha-eun too" 😄 Try 저도 학생이에요 or 저는 회사원이에요.' }
      ] },
      n5a: { ko: '와, 우리 같이 공부해요! 다음에 또 봐요.', en: 'Wow, let\'s study together! See you next time.', choices: [
        { ko: '좋아요! 또 봐요.', en: 'Sounds good! See you.', next: 'END' }
      ] },
      n5b: { ko: '아, 그래요? 멋있어요! 다음에 또 봐요.', en: 'Oh, really? Cool! See you next time.', choices: [
        { ko: '네, 또 봐요!', en: 'Yes, see you!', next: 'END' }
      ] }
    }
  },
  {
    id: 'd02', unit: 'u2', emoji: '🏪', title: '편의점에서', titleEn: 'At the Convenience Store', npc: '직원 (Clerk)',
    setting: 'You walk into a convenience store. You want water and a snack.',
    nodes: {
      start: { ko: '어서 오세요.', en: 'Welcome.', choices: [
        { ko: '저기요, 물 어디에 있어요?', en: 'Excuse me, where is the water?', next: 'n2' },
        { ko: '안녕하세요. 물 있어요?', en: 'Hello. Do you have water?', next: 'n2' }
      ] },
      n2: { ko: '물은 저기 냉장고에 있어요.', en: 'The water is in the fridge over there.', choices: [
        { ko: '감사합니다.', en: 'Thank you.', next: 'n3' }
      ] },
      n3: { ko: '(At the counter) 이게 다예요?', en: 'Is this everything?', choices: [
        { ko: '네. 봉투도 하나 주세요.', en: 'Yes. A bag too, please.', next: 'n4a' },
        { ko: '네, 이게 다예요.', en: 'Yes, that\'s everything.', next: 'n4' }
      ] },
      n4a: { ko: '봉투는 백 원이에요. 모두 삼천이백 원입니다.', en: 'Bags are 100 won. That\'s 3,200 won in total.', choices: [
        { ko: '카드로 할게요.', en: 'I\'ll pay by card.', next: 'n5' },
        { ko: '너무 비싸요!', en: 'Too expensive!', bad: 'Convenience store prices are fixed — no haggling 😄 Try paying: 카드로 할게요.' },
        { ko: '오천 원 여기 있어요.', en: 'Here\'s 5,000 won.', next: 'n5c' }
      ] },
      n4: { ko: '모두 삼천백 원입니다.', en: 'That\'s 3,100 won in total.', choices: [
        { ko: '카드로 할게요.', en: 'I\'ll pay by card.', next: 'n5' },
        { ko: '얼마예요?', en: 'How much is it?', bad: 'She just told you: 삼천백 원 = 3,100 won. Listen for 천 (thousand) and 백 (hundred).' },
        { ko: '오천 원 여기 있어요.', en: 'Here\'s 5,000 won.', next: 'n5c' }
      ] },
      n5: { ko: '영수증 드릴까요?', en: 'Would you like the receipt?', choices: [
        { ko: '아니요, 괜찮아요.', en: 'No, that\'s okay.', next: 'END' },
        { ko: '네, 주세요.', en: 'Yes, please.', next: 'END' }
      ] },
      n5c: { ko: '거스름돈 여기 있어요. 영수증 드릴까요?', en: 'Here\'s your change. Would you like the receipt?', choices: [
        { ko: '아니요, 괜찮아요.', en: 'No, that\'s okay.', next: 'END' },
        { ko: '네, 주세요.', en: 'Yes, please.', next: 'END' }
      ] }
    }
  },
  {
    id: 'd03', unit: 'u3', emoji: '☕', title: '카페에서 주문하기', titleEn: 'Ordering at a Café', npc: '직원 (Barista)',
    setting: 'You\'re at the counter of a busy café in Seoul.',
    nodes: {
      start: { ko: '어서 오세요! 주문하시겠어요?', en: 'Welcome! Are you ready to order?', choices: [
        { ko: '아이스 아메리카노 한 잔 주세요.', en: 'One iced americano, please.', next: 'n2' },
        { ko: '따뜻한 라떼 한 잔 주세요.', en: 'One hot latte, please.', next: 'n2' },
        { ko: '아이스 아메리카노 한 개 주세요.', en: 'One (item of) iced americano, please.', bad: 'Drinks are counted with 잔 (cup/glass), not 개. Try 한 잔.' }
      ] },
      n2: { ko: '사이즈는 어떻게 해 드릴까요? 톨하고 그란데 있어요.', en: 'What size would you like? We have tall and grande.', choices: [
        { ko: '톨 사이즈로 주세요.', en: 'Tall size, please.', next: 'n3' },
        { ko: '그란데로 주세요.', en: 'Grande, please.', next: 'n3' }
      ] },
      n3: { ko: '드시고 가세요? 아니면 포장해 드릴까요?', en: 'For here? Or shall I make it to go?', choices: [
        { ko: '여기서 마실게요.', en: 'I\'ll drink it here.', next: 'n4' },
        { ko: '포장해 주세요.', en: 'To go, please.', next: 'n4' },
        { ko: '네, 맛있어요.', en: 'Yes, it\'s delicious.', bad: 'She asked "for here or to go?" Answer 여기서 마실게요 (here) or 포장해 주세요 (to go).' }
      ] },
      n4: { ko: '네, 알겠습니다. 다른 건 필요 없으세요?', en: 'Okay. Do you need anything else?', choices: [
        { ko: '치즈 케이크도 하나 주세요.', en: 'One cheesecake too, please.', next: 'n5a' },
        { ko: '아니요, 괜찮아요.', en: 'No, I\'m good.', next: 'n5' }
      ] },
      n5a: { ko: '치즈 케이크 하나 추가했어요. 모두 만 이천 원입니다.', en: 'I added one cheesecake. That\'s 12,000 won in total.', choices: [
        { ko: '카드로 계산할게요.', en: 'I\'ll pay by card.', next: 'n6' },
        { ko: '여기 있어요.', en: 'Here you go.', next: 'n6' }
      ] },
      n5: { ko: '모두 사천오백 원입니다.', en: 'That\'s 4,500 won in total.', choices: [
        { ko: '카드로 계산할게요.', en: 'I\'ll pay by card.', next: 'n6' },
        { ko: '얼마예요?', en: 'How much is it?', bad: 'She just said 사천오백 원 = 4,500 won. Now pay: 카드로 계산할게요.' }
      ] },
      n6: { ko: '감사합니다. 진동벨이 울리면 오세요!', en: 'Thank you. Please come up when the buzzer goes off!', choices: [
        { ko: '네, 감사합니다!', en: 'Okay, thank you!', next: 'END' }
      ] }
    }
  },
  {
    id: 'd04', unit: 'u5', emoji: '🚕', title: '택시 타기', titleEn: 'Taking a Taxi', npc: '기사님 (Driver)',
    setting: 'You get into a taxi. You need to get to Seoul Station to catch a train.',
    nodes: {
      start: { ko: '어서 오세요. 어디로 가세요?', en: 'Hello. Where are you headed?', choices: [
        { ko: '서울역으로 가 주세요.', en: 'To Seoul Station, please.', next: 'n2' },
        { ko: '서울역까지 가 주세요.', en: 'To Seoul Station, please.', next: 'n2' },
        { ko: '서울역이에요.', en: 'It\'s Seoul Station.', bad: 'That just means "it is Seoul Station". Use (place)까지 가 주세요 — "please go to (place)".' }
      ] },
      n2: { ko: '네, 서울역이요. 안전벨트 매 주세요.', en: 'Okay, Seoul Station. Please fasten your seatbelt.', choices: [
        { ko: '네. 얼마나 걸려요?', en: 'Okay. How long does it take?', next: 'n3' },
        { ko: '네, 감사합니다.', en: 'Okay, thank you.', next: 'n5' }
      ] },
      n3: { ko: '지금 길이 막혀서 이십 분쯤 걸려요.', en: 'There\'s traffic right now, so about 20 minutes.', choices: [
        { ko: '괜찮아요. 천천히 가 주세요.', en: 'That\'s fine. Please take your time.', next: 'n4' },
        { ko: '빨리 가 주세요. 기차 시간이 있어요.', en: 'Please hurry. I have a train to catch.', next: 'n4b' }
      ] },
      n4: { ko: '네, 알겠습니다.', en: 'All right.', choices: [{ ko: '감사합니다.', en: 'Thank you.', next: 'n5' }] },
      n4b: { ko: '알겠습니다! 최대한 빨리 갈게요.', en: 'Got it! I\'ll go as fast as I can.', choices: [{ ko: '감사합니다!', en: 'Thank you!', next: 'n5' }] },
      n5: { ko: '(Later) 손님, 서울역 다 왔어요. 어디에 세워 드릴까요?', en: 'We\'re at Seoul Station. Where should I stop?', choices: [
        { ko: '저기 앞에 세워 주세요.', en: 'Please stop up ahead there.', next: 'n6' },
        { ko: '여기서 내릴게요.', en: 'I\'ll get off here.', next: 'n6' }
      ] },
      n6: { ko: '만 이천 원입니다.', en: 'That\'s 12,000 won.', choices: [
        { ko: '카드로 할게요.', en: 'I\'ll pay by card.', next: 'n7' },
        { ko: '만 원 주세요.', en: 'Give me 10,000 won.', bad: '주세요 = "please give me". You\'re paying him! Try 카드로 할게요.' }
      ] },
      n7: { ko: '감사합니다. 안녕히 가세요!', en: 'Thank you. Goodbye!', choices: [
        { ko: '감사합니다. 수고하세요!', en: 'Thank you. Have a good one! (lit. "keep up the hard work")', next: 'END' }
      ] }
    }
  },
  {
    id: 'd05', unit: 'u5', emoji: '🧭', title: '길 묻기', titleEn: 'Asking for Directions', npc: '행인 (Passerby)',
    setting: 'You have a headache and need a pharmacy. You stop someone on the street.',
    nodes: {
      start: { ko: '(A passerby stops.) 네, 무슨 일이세요?', en: 'Yes, can I help you?', choices: [
        { ko: '실례합니다. 약국이 어디에 있어요?', en: 'Excuse me. Where is a pharmacy?', next: 'n2' },
        { ko: '실례합니다. 이 근처에 약국 있어요?', en: 'Excuse me. Is there a pharmacy nearby?', next: 'n2' },
        { ko: '약국 주세요.', en: 'Pharmacy, please (give me).', bad: '주세요 means "please give me". To ask where something is, use ___이/가 어디에 있어요?' }
      ] },
      n2: { ko: '약국이요? 이 길로 쭉 가세요. 그리고 은행에서 오른쪽으로 가세요.', en: 'A pharmacy? Go straight down this road. Then turn right at the bank.', choices: [
        { ko: '은행에서 오른쪽이요?', en: 'Right at the bank?', next: 'n3' },
        { ko: '죄송해요, 다시 한번 말해 주세요.', en: 'Sorry, please say that once more.', next: 'n2b' }
      ] },
      n2b: { ko: '네, 천천히 말할게요. 쭉 가세요. 은행에서 오른쪽. 약국은 편의점 옆에 있어요.', en: 'Sure, I\'ll say it slowly. Go straight. Right at the bank. The pharmacy is next to the convenience store.', choices: [
        { ko: '아, 알겠어요!', en: 'Ah, got it!', next: 'n4' }
      ] },
      n3: { ko: '네, 맞아요. 약국은 편의점 옆에 있어요.', en: 'Yes, that\'s right. The pharmacy is next to the convenience store.', choices: [
        { ko: '여기서 멀어요?', en: 'Is it far from here?', next: 'n3b' },
        { ko: '감사합니다!', en: 'Thank you!', next: 'n4' }
      ] },
      n3b: { ko: '아니요, 가까워요. 걸어서 오 분쯤 걸려요.', en: 'No, it\'s close. It\'s about five minutes on foot.', choices: [
        { ko: '감사합니다!', en: 'Thank you!', next: 'n4' }
      ] },
      n4: { ko: '천만에요. 조심히 가세요!', en: 'You\'re welcome. Take care!', choices: [
        { ko: '네, 안녕히 가세요!', en: 'Okay, goodbye!', next: 'END' }
      ] }
    }
  },
  {
    id: 'd06', unit: 'u7', emoji: '🎬', title: '주말 계획', titleEn: 'Weekend Plans', npc: '준서 (Junseo)',
    setting: 'Your friend Junseo catches you after class on Thursday.',
    nodes: {
      start: { ko: '이번 주말에 뭐 할 거예요?', en: 'What are you going to do this weekend?', choices: [
        { ko: '영화를 볼 거예요.', en: 'I\'m going to watch a movie.', next: 'n2a' },
        { ko: '집에서 쉴 거예요.', en: 'I\'m going to rest at home.', next: 'n2b' },
        { ko: '어제 영화를 봤어요.', en: 'I watched a movie yesterday.', bad: 'That\'s past tense. He asked about this weekend — use the future: -(으)ㄹ 거예요.' }
      ] },
      n2a: { ko: '오, 무슨 영화요? 저도 영화 좋아해요!', en: 'Oh, what movie? I like movies too!', choices: [
        { ko: '한국 영화요. 같이 볼래요?', en: 'A Korean movie. Want to watch it together?', next: 'n3' },
        { ko: '아직 몰라요. 같이 갈래요?', en: 'I don\'t know yet. Want to come along?', next: 'n3' }
      ] },
      n2b: { ko: '에이, 심심해요! 같이 영화 볼래요?', en: 'Aw, that\'s boring! Want to watch a movie together?', choices: [
        { ko: '좋아요!', en: 'Sounds good!', next: 'n3' },
        { ko: '미안해요, 너무 피곤해요.', en: 'Sorry, I\'m too tired.', next: 'n2c' }
      ] },
      n2c: { ko: '그래요? 그럼 다음에 같이 가요. 푹 쉬세요!', en: 'Really? Then let\'s go next time. Get some good rest!', choices: [
        { ko: '고마워요! 다음에 꼭 가요.', en: 'Thanks! Let\'s definitely go next time.', next: 'END' }
      ] },
      n3: { ko: '좋아요! 토요일 몇 시에 만날까요?', en: 'Great! What time shall we meet on Saturday?', choices: [
        { ko: '두 시에 만나요.', en: 'Let\'s meet at two.', next: 'n4' },
        { ko: '이 시에 만나요.', en: '(Sino-Korean "two") o\'clock', bad: 'Hours use native Korean numbers: 두 시 (2 o\'clock), not 이 시.' },
        { ko: '세 시 어때요?', en: 'How about three?', next: 'n4' }
      ] },
      n4: { ko: '좋아요. 어디에서 만날까요?', en: 'Okay. Where shall we meet?', choices: [
        { ko: '강남역 앞에서 만나요.', en: 'Let\'s meet in front of Gangnam Station.', next: 'n5' },
        { ko: '영화관 앞에서 만나요.', en: 'Let\'s meet in front of the cinema.', next: 'n5' }
      ] },
      n5: { ko: '알겠어요. 영화 보고 같이 저녁도 먹어요!', en: 'Got it. Let\'s get dinner together after the movie too!', choices: [
        { ko: '좋아요! 토요일에 봐요.', en: 'Great! See you Saturday.', next: 'END' }
      ] }
    }
  },
  {
    id: 'd07', unit: 'u8', emoji: '💊', title: '약국에서', titleEn: 'At the Pharmacy', npc: '약사 (Pharmacist)',
    setting: 'You\'re not feeling well, so you go into a pharmacy.',
    nodes: {
      start: { ko: '어서 오세요. 어디가 아프세요?', en: 'Welcome. Where does it hurt?', choices: [
        { ko: '머리가 아파요.', en: 'I have a headache.', next: 'n2a' },
        { ko: '목이 아프고 기침을 해요.', en: 'My throat hurts and I\'m coughing.', next: 'n2b' },
        { ko: '저는 약국이에요.', en: 'I am a pharmacy.', bad: '"I am a pharmacy" 😄 Say what hurts: (body part)이/가 아파요, e.g. 머리가 아파요.' }
      ] },
      n2a: { ko: '언제부터 아팠어요?', en: 'Since when has it hurt?', choices: [
        { ko: '어제부터 아팠어요.', en: 'Since yesterday.', next: 'n3' },
        { ko: '오늘 아침부터요.', en: 'Since this morning.', next: 'n3' }
      ] },
      n2b: { ko: '열도 있어요?', en: 'Do you have a fever too?', choices: [
        { ko: '네, 열도 조금 있어요.', en: 'Yes, I have a slight fever too.', next: 'n3b' },
        { ko: '아니요, 열은 없어요.', en: 'No, I don\'t have a fever.', next: 'n3b' }
      ] },
      n3: { ko: '이 약을 드세요. 하루에 세 번, 식후에 드세요.', en: 'Take this medicine. Three times a day, after meals.', choices: [
        { ko: '하루에 세 번이요?', en: 'Three times a day?', next: 'n4' },
        { ko: '네, 알겠어요.', en: 'Okay, got it.', next: 'n4' }
      ] },
      n3b: { ko: '이 감기약을 드세요. 하루에 세 번, 식후에 드세요.', en: 'Take this cold medicine. Three times a day, after meals.', choices: [
        { ko: '하루에 세 번이요?', en: 'Three times a day?', next: 'n4' },
        { ko: '네, 알겠어요.', en: 'Okay, got it.', next: 'n4' }
      ] },
      n4: { ko: '네, 맞아요. 물을 많이 마시고 푹 쉬세요. 오천 원입니다.', en: 'That\'s right. Drink lots of water and get plenty of rest. That\'s 5,000 won.', choices: [
        { ko: '여기 있어요. 감사합니다.', en: 'Here you go. Thank you.', next: 'n5' }
      ] },
      n5: { ko: '빨리 나으세요!', en: 'Get well soon!', choices: [
        { ko: '감사합니다! 안녕히 계세요.', en: 'Thank you! Goodbye. (as you leave)', next: 'END' }
      ] }
    }
  },
  {
    id: 'd08', unit: 'u9', emoji: '🏨', title: '호텔 체크인', titleEn: 'Hotel Check-in', npc: '직원 (Receptionist)',
    setting: 'You arrive at your hotel in Busan with your luggage.',
    nodes: {
      start: { ko: '안녕하세요, 체크인하시겠어요?', en: 'Hello, would you like to check in?', choices: [
        { ko: '네, 예약했어요.', en: 'Yes, I have a reservation.', next: 'n2' },
        { ko: '네, 체크인해 주세요.', en: 'Yes, please check me in.', next: 'n2' }
      ] },
      n2: { ko: '성함이 어떻게 되세요?', en: 'May I have your name, please?', choices: [
        { ko: '알렉스 김이에요.', en: 'It\'s Alex Kim.', next: 'n3' },
        { ko: '서른 살이에요.', en: 'I\'m thirty years old.', bad: 'That\'s your age! 성함 is the polite word for 이름 (name).' }
      ] },
      n3: { ko: '네, 확인했어요. 여권 좀 보여 주시겠어요?', en: 'Okay, I\'ve found it. Could you show me your passport?', choices: [
        { ko: '네, 여기 있어요.', en: 'Yes, here it is.', next: 'n4' }
      ] },
      n4: { ko: '감사합니다. 이박 삼일, 맞으세요?', en: 'Thank you. Two nights, three days — is that right?', choices: [
        { ko: '네, 맞아요.', en: 'Yes, that\'s right.', next: 'n5' },
        { ko: '아니요, 삼박이에요.', en: 'No, it\'s three nights.', next: 'n4b' }
      ] },
      n4b: { ko: '아, 죄송합니다. 삼박으로 바꿔 드릴게요.', en: 'Oh, I\'m sorry. I\'ll change it to three nights.', choices: [
        { ko: '감사합니다.', en: 'Thank you.', next: 'n5' }
      ] },
      n5: { ko: '방은 칠 층, 칠백오 호예요. 아침 식사는 일곱 시부터 열 시까지예요.', en: 'Your room is on the 7th floor, room 705. Breakfast is from 7 to 10.', choices: [
        { ko: '와이파이 비밀번호가 뭐예요?', en: 'What\'s the Wi-Fi password?', next: 'n6' },
        { ko: '체크아웃은 몇 시예요?', en: 'What time is check-out?', next: 'n6b' }
      ] },
      n6: { ko: '비밀번호는 방 카드에 있어요. 다른 질문 있으세요?', en: 'The password is on your room card. Any other questions?', choices: [
        { ko: '체크아웃은 몇 시예요?', en: 'What time is check-out?', next: 'n6b' },
        { ko: '아니요, 괜찮아요. 감사합니다!', en: 'No, that\'s all. Thank you!', next: 'n7' }
      ] },
      n6b: { ko: '체크아웃은 열한 시까지예요.', en: 'Check-out is by eleven.', choices: [
        { ko: '알겠어요. 감사합니다!', en: 'Got it. Thank you!', next: 'n7' }
      ] },
      n7: { ko: '편안한 시간 보내세요!', en: 'Enjoy your stay!', choices: [] }
    }
  }
];
