window.KDATA = window.KDATA || {};
// gloss: "surface form = meaning" — every word in the story can be tapped.
window.KDATA.stories = [
  {
    id: 's01', unit: 'u1', level: 1, emoji: '🙋', title: '저는 민수예요', titleEn: 'I\'m Minsu',
    sentences: [
      ['안녕하세요!', 'Hello!'],
      ['저는 민수예요.', 'I\'m Minsu.'],
      ['저는 한국 사람이에요.', 'I\'m Korean.'],
      ['저는 학생이에요.', 'I\'m a student.'],
      ['제 친구는 에밀리예요.', 'My friend is Emily.'],
      ['에밀리는 미국 사람이에요.', 'Emily is American.'],
      ['에밀리는 한국어를 공부해요.', 'Emily studies Korean.'],
      ['저는 영어를 공부해요.', 'I study English.'],
      ['우리는 같이 공부해요.', 'We study together.'],
      ['만나서 반가워요!', 'Nice to meet you!']
    ],
    gloss: `
안녕하세요=hello (polite)
저는=I (저 + topic marker 는)
민수예요=am Minsu (name + 예요 "is")
한국=Korea
사람이에요=am a person (사람 + 이에요) — 한국 사람 = Korean person
학생이에요=am a student (학생 + 이에요)
제=my (humble)
친구는=friend (친구 + topic 는)
에밀리예요=is Emily (name + 예요)
에밀리는=Emily (topic)
미국=USA
한국어를=Korean language (한국어 + object marker 를)
공부해요=study (공부하다)
영어를=English (영어 + object 를)
우리는=we (우리 + topic 는)
같이=together
만나서=meeting (you), so… (만나다 + 아서)
반가워요=(I'm) glad (반갑다)`,
    questions: [
      { q: '민수는 어느 나라 사람이에요? (Where is Minsu from?)', opts: ['한국', '미국', '일본'], a: 0 },
      { q: 'What does Emily study?', opts: ['English', 'Korean', 'Japanese'], a: 1 },
      { q: 'What do Minsu and Emily do together?', opts: ['Eat', 'Study', 'Travel'], a: 1 }
    ]
  },
  {
    id: 's02', unit: 'u3', level: 1, emoji: '☕', title: '카페에서', titleEn: 'At the Café',
    sentences: [
      ['오늘은 토요일이에요.', 'Today is Saturday.'],
      ['지수는 카페에 가요.', 'Jisu goes to a café.'],
      ['카페는 집 앞에 있어요.', 'The café is in front of her house.'],
      ['지수는 메뉴를 봐요.', 'Jisu looks at the menu.'],
      ['"아이스 아메리카노 한 잔 주세요."', '"One iced americano, please."'],
      ['"케이크도 하나 주세요."', '"And one piece of cake too, please."'],
      ['직원이 "여기서 드세요?" 물어봐요.', 'The staff member asks, "Will you eat here?"'],
      ['"네, 여기서 먹어요."', '"Yes, I\'ll eat here."'],
      ['케이크가 조금 달아요.', 'The cake is a little sweet.'],
      ['하지만 커피하고 같이 먹어서 정말 맛있어요.', 'But because she eats it with coffee, it\'s really delicious.'],
      ['지수는 카페에서 책을 읽어요.', 'Jisu reads a book at the café.'],
      ['지수는 토요일 아침이 좋아요.', 'Jisu likes Saturday mornings.']
    ],
    gloss: `
오늘은=today (topic)
토요일이에요=is Saturday (토요일 + 이에요)
지수는=Jisu (name + topic)
카페에=to the café (카페 + 에)
가요=goes (가다)
카페는=the café (topic)
집=house, home
앞에=in front of (앞 + 에)
있어요=is (located) (있다)
메뉴를=the menu (object)
봐요=looks at (보다)
아이스=iced
아메리카노=americano
한=one (native, before a counter)
잔=cup (counter)
주세요=please give me
케이크도=cake too (케이크 + 도 "also")
하나=one (native)
직원이=the staff member (직원 + subject 이)
여기서=here (at this place) (여기 + 에서)
드세요=do you eat? (honorific of 먹다)
물어봐요=asks (물어보다)
네=yes
먹어요=eat (먹다)
케이크가=the cake (subject)
조금=a little
달아요=is sweet (달다)
하지만=but, however
커피하고=with coffee (커피 + 하고 "with/and")
같이=together
먹어서=because (she) eats (먹다 + 어서)
정말=really
맛있어요=is delicious (맛있다)
카페에서=at the café (카페 + 에서)
책을=a book (object)
읽어요=reads (읽다)
토요일=Saturday
아침이=morning (subject)
좋아요=is good / likes (좋다)`,
    questions: [
      { q: 'Where is the café?', opts: ['Next to the bank', 'In front of her house', 'At the station'], a: 1 },
      { q: 'What does Jisu order?', opts: ['Hot latte and bread', 'Iced americano and cake', 'Tea and cookies'], a: 1 },
      { q: 'How is the cake?', opts: ['A little sweet', 'Very spicy', 'Not tasty'], a: 0 }
    ]
  },
  {
    id: 's03', unit: 'u4', level: 2, emoji: '🌅', title: '민지의 하루', titleEn: 'Minji\'s Day',
    sentences: [
      ['민지는 회사원이에요.', 'Minji is an office worker.'],
      ['민지는 매일 아침 여섯 시에 일어나요.', 'Minji gets up at six every morning.'],
      ['아침에는 공원에서 운동해요.', 'In the morning she exercises in the park.'],
      ['그리고 집에서 빵하고 우유를 먹어요.', 'Then she has bread and milk at home.'],
      ['여덟 시에 지하철을 타고 회사에 가요.', 'At eight she takes the subway to work.'],
      ['회사에서 아홉 시부터 여섯 시까지 일해요.', 'She works at the office from nine to six.'],
      ['점심에는 동료들하고 김치찌개를 먹어요.', 'For lunch she eats kimchi stew with her coworkers.'],
      ['저녁에는 영어 학원에 가요.', 'In the evening she goes to an English academy.'],
      ['집에 오면 정말 피곤해요.', 'When she comes home, she\'s really tired.'],
      ['그래서 열한 시에 자요.', 'So she goes to bed at eleven.'],
      ['민지의 하루는 바쁘지만 행복해요.', 'Minji\'s day is busy but happy.']
    ],
    gloss: `
민지는=Minji (topic)
회사원이에요=is an office worker (회사원 + 이에요)
매일=every day
아침=morning
여섯=six (native)
시에=at … o'clock (시 + 에)
일어나요=gets up (일어나다)
아침에는=in the morning (아침 + 에 + 는)
공원에서=at the park (공원 + 에서)
운동해요=exercises (운동하다)
그리고=and, and then
집에서=at home (집 + 에서)
빵하고=bread and (빵 + 하고)
우유를=milk (object)
먹어요=eats (먹다)
여덟=eight (native)
지하철을=the subway (object)
타고=rides and… (타다 + 고)
회사에=to the company (회사 + 에)
가요=goes (가다)
회사에서=at the company (회사 + 에서)
아홉=nine (native)
시부터=from … o'clock (시 + 부터 "from")
시까지=until … o'clock (시 + 까지 "until")
일해요=works (일하다)
점심에는=at lunch (점심 + 에 + 는)
동료들하고=with coworkers (동료 + 들 plural + 하고 "with")
김치찌개를=kimchi stew (object)
저녁에는=in the evening (저녁 + 에 + 는)
영어=English
학원에=to an academy (private school) (학원 + 에)
집에=to home (집 + 에)
오면=when (she) comes (오다 + 면 "if/when")
정말=really
피곤해요=is tired (피곤하다)
그래서=so, therefore
열한=eleven (native)
자요=sleeps (자다)
민지의=Minji's (민지 + 의 possessive)
하루는=day (하루 + topic)
바쁘지만=is busy but (바쁘다 + 지만 "but")
행복해요=is happy (행복하다)`,
    questions: [
      { q: 'What time does Minji get up?', opts: ['5:00', '6:00', '8:00'], a: 1 },
      { q: 'How does she get to work?', opts: ['Bus', 'Taxi', 'Subway'], a: 2 },
      { q: 'What does she do in the evening?', opts: ['Goes to an English academy', 'Exercises in the park', 'Meets friends'], a: 0 }
    ]
  },
  {
    id: 's04', unit: 'u6', level: 2, emoji: '📷', title: '가족 사진', titleEn: 'The Family Photo',
    sentences: [
      ['이건 우리 가족 사진이에요.', 'This is a photo of my family.'],
      ['우리 가족은 다섯 명이에요.', 'There are five people in my family.'],
      ['아버지, 어머니, 누나, 남동생, 그리고 저예요.', 'My father, mother, older sister, younger brother, and me.'],
      ['아버지는 의사세요.', 'My father is a doctor.'],
      ['어머니는 요리를 정말 잘하세요.', 'My mother cooks really well.'],
      ['누나는 키가 크고 예뻐요.', 'My older sister is tall and pretty.'],
      ['누나는 작년에 결혼했어요.', 'She got married last year.'],
      ['남동생은 고등학생이에요.', 'My younger brother is a high school student.'],
      ['남동생은 축구를 좋아해요.', 'He likes soccer.'],
      ['저는 대학생이에요.', 'I\'m a university student.'],
      ['우리 가족은 서울에 살아요.', 'My family lives in Seoul.'],
      ['저는 우리 가족을 정말 사랑해요.', 'I really love my family.']
    ],
    gloss: `
이건=this (이것 + 은, contracted)
우리=our / my (Koreans say "our family")
가족=family
사진이에요=is a photo (사진 + 이에요)
가족은=family (topic)
다섯=five (native)
명이에요=is … people (명 counter + 이에요)
아버지=father
어머니=mother
누나=older sister (said by a male)
남동생=younger brother
그리고=and
저예요=is me (저 + 예요)
아버지는=father (topic)
의사세요=is a doctor (의사 + 세요, honorific "is")
어머니는=mother (topic)
요리를=cooking (object)
정말=really
잘하세요=does well (잘하다, honorific)
누나는=older sister (topic)
키가=height (subject) — 키가 크다 = to be tall
크고=is big/tall and (크다 + 고)
예뻐요=is pretty (예쁘다)
작년에=last year (작년 + 에)
결혼했어요=got married (결혼하다, past)
남동생은=younger brother (topic)
고등학생이에요=is a high school student
축구를=soccer (object)
좋아해요=likes (좋아하다)
저는=I (topic)
대학생이에요=am a university student
서울에=in Seoul (서울 + 에)
살아요=lives (살다)
가족을=family (object)
사랑해요=love (사랑하다)`,
    questions: [
      { q: 'How many people are in the family?', opts: ['Four', 'Five', 'Six'], a: 1 },
      { q: 'What is the father\'s job?', opts: ['Teacher', 'Chef', 'Doctor'], a: 2 },
      { q: 'The narrator says 누나. What does that tell you?', opts: ['The narrator is male', 'The narrator is female', 'The narrator is a child'], a: 0 }
    ]
  },
  {
    id: 's05', unit: 'u7', level: 2, emoji: '🎤', title: '주말에 뭐 했어요?', titleEn: 'What Did You Do on the Weekend?',
    sentences: [
      ['지난 주말은 정말 재미있었어요.', 'Last weekend was really fun.'],
      ['토요일에 친구 수진이를 만났어요.', 'On Saturday I met my friend Sujin.'],
      ['우리는 같이 영화를 봤어요.', 'We watched a movie together.'],
      ['영화는 조금 슬펐어요.', 'The movie was a little sad.'],
      ['영화를 보고 떡볶이를 먹었어요.', 'After the movie we ate tteokbokki.'],
      ['떡볶이가 너무 매웠어요!', 'The tteokbokki was so spicy!'],
      ['그래서 물을 많이 마셨어요.', 'So I drank a lot of water.'],
      ['저녁에는 노래방에 갔어요.', 'In the evening we went to a karaoke room.'],
      ['수진이는 노래를 정말 잘 불러요.', 'Sujin sings really well.'],
      ['일요일에는 집에서 쉬었어요.', 'On Sunday I rested at home.'],
      ['다음 주말에는 산에 갈 거예요.', 'Next weekend I\'m going to go to the mountains.']
    ],
    gloss: `
지난=last, past
주말은=weekend (topic)
정말=really
재미있었어요=was fun (재미있다, past)
토요일에=on Saturday (토요일 + 에)
친구=friend
수진이를=Sujin (name + 이 friendly suffix + object 를)
만났어요=met (만나다, past)
우리는=we (topic)
같이=together
영화를=a movie (object)
봤어요=watched (보다, past)
영화는=the movie (topic)
조금=a little
슬펐어요=was sad (슬프다, past)
보고=watched and (then) (보다 + 고)
떡볶이를=tteokbokki (spicy rice cakes) (object)
먹었어요=ate (먹다, past)
떡볶이가=the tteokbokki (subject)
너무=too, so
매웠어요=was spicy (맵다, past)
그래서=so
물을=water (object)
많이=a lot
마셨어요=drank (마시다, past)
저녁에는=in the evening
노래방에=to a karaoke room (노래방 + 에)
갔어요=went (가다, past)
수진이는=Sujin (topic)
노래를=songs (object)
잘=well
불러요=sings (부르다)
일요일에는=on Sunday (일요일 + 에 + 는)
집에서=at home
쉬었어요=rested (쉬다, past)
다음=next
주말에는=on the weekend (주말 + 에 + 는)
산에=to the mountain (산 + 에)
갈=will go (가다 + ㄹ)
거예요=(future marker) — 갈 거예요 = will go`,
    questions: [
      { q: 'How was the movie?', opts: ['Funny', 'A little sad', 'Boring'], a: 1 },
      { q: 'Why did the narrator drink a lot of water?', opts: ['The tteokbokki was spicy', 'It was hot outside', 'They sang a lot'], a: 0 },
      { q: 'What is the plan for next weekend?', opts: ['Go to the beach', 'Go to the mountains', 'Rest at home'], a: 1 }
    ]
  },
  {
    id: 's06', unit: 'u5', level: 3, emoji: '🗺️', title: '길을 잃었어요', titleEn: 'Lost in Seoul',
    sentences: [
      ['톰은 서울에 처음 왔어요.', 'Tom came to Seoul for the first time.'],
      ['오늘은 경복궁에 가고 싶었어요.', 'Today he wanted to go to Gyeongbokgung Palace.'],
      ['그런데 지하철역에서 길을 잃었어요.', 'But he got lost in the subway station.'],
      ['톰은 지나가는 할머니에게 물어봤어요.', 'Tom asked an elderly woman who was passing by.'],
      ['"실례합니다. 경복궁이 어디에 있어요?"', '"Excuse me. Where is Gyeongbokgung?"'],
      ['할머니가 웃으면서 말했어요.', 'The elderly woman smiled and said:'],
      ['"삼 호선을 타세요. 경복궁역에서 내리세요."', '"Take line 3. Get off at Gyeongbokgung Station."'],
      ['"오 번 출구로 나가서 쭉 가세요."', '"Go out exit 5 and go straight."'],
      ['톰은 "감사합니다!" 하고 인사했어요.', 'Tom said "Thank you!" and bowed.'],
      ['이십 분 후에 톰은 경복궁에 도착했어요.', 'Twenty minutes later, Tom arrived at Gyeongbokgung.'],
      ['궁궐은 정말 크고 아름다웠어요.', 'The palace was really big and beautiful.'],
      ['톰은 사진을 많이 찍었어요.', 'Tom took a lot of photos.']
    ],
    gloss: `
톰은=Tom (topic)
서울에=to Seoul (서울 + 에)
처음=for the first time
왔어요=came (오다, past)
오늘은=today (topic)
경복궁에=to Gyeongbokgung Palace (경복궁 + 에)
가고=go (가다 + 고) — 가고 싶다 = want to go
싶었어요=wanted (싶다, past)
그런데=but, however
지하철역에서=at the subway station (지하철역 + 에서)
길을=the way (object) — 길을 잃다 = to get lost
잃었어요=lost (잃다, past)
지나가는=passing by (지나가다 + 는, describes a noun)
할머니에게=to a grandmother / elderly woman (할머니 + 에게 "to")
물어봤어요=asked (물어보다, past)
실례합니다=excuse me (formal)
경복궁이=Gyeongbokgung (subject)
어디에=where (어디 + 에)
있어요=is (located)
할머니가=the elderly woman (subject)
웃으면서=while smiling (웃다 + 으면서)
말했어요=said (말하다, past)
삼=three (Sino-Korean)
호선을=line (subway line) (호선 + 을)
타세요=please take/ride (타다 + 세요)
경복궁역에서=at Gyeongbokgung Station
내리세요=please get off (내리다 + 세요)
오=five (Sino-Korean)
번=number
출구로=through the exit (출구 + 로)
나가서=go out and (나가다 + 서)
쭉=straight
가세요=please go (가다 + 세요)
감사합니다=thank you (formal)
하고=saying (quoting)
인사했어요=greeted / bowed (인사하다, past)
이십=twenty (Sino-Korean)
분=minutes
후에=after, later (후 + 에)
도착했어요=arrived (도착하다, past)
궁궐은=the palace (topic)
정말=really
크고=big and (크다 + 고)
아름다웠어요=was beautiful (아름답다, past)
사진을=photos (object)
많이=a lot
찍었어요=took (photos) (찍다, past)`,
    questions: [
      { q: 'Where did Tom get lost?', opts: ['At the airport', 'In a subway station', 'At the palace'], a: 1 },
      { q: 'Which line should Tom take?', opts: ['Line 3', 'Line 5', 'Line 2'], a: 0 },
      { q: 'How long did it take him to arrive?', opts: ['10 minutes', '20 minutes', '1 hour'], a: 1 }
    ]
  },
  {
    id: 's07', unit: 'u8', level: 3, emoji: '☔', title: '비 오는 날', titleEn: 'A Rainy Day',
    sentences: [
      ['아침에 일어났는데 비가 많이 왔어요.', 'When I got up in the morning, it was raining hard.'],
      ['하늘이 어둡고 바람도 불었어요.', 'The sky was dark and the wind was blowing too.'],
      ['저는 우산이 없어서 걱정됐어요.', 'I didn\'t have an umbrella, so I was worried.'],
      ['그래서 편의점에서 우산을 샀어요.', 'So I bought an umbrella at a convenience store.'],
      ['회사에 도착했는데 신발이 다 젖었어요.', 'I got to the office, but my shoes were soaked.'],
      ['기분이 조금 나빴어요.', 'I was in a bit of a bad mood.'],
      ['그때 동료가 따뜻한 커피를 줬어요.', 'Then a coworker gave me a hot coffee.'],
      ['"오늘 날씨가 정말 나쁘죠? 힘내세요!"', '"The weather is really bad today, right? Cheer up!"'],
      ['커피가 따뜻해서 기분이 좋아졌어요.', 'The coffee was warm, so I felt better.'],
      ['비 오는 날에는 따뜻한 커피가 최고예요.', 'On rainy days, hot coffee is the best.']
    ],
    gloss: `
아침에=in the morning (아침 + 에)
일어났는데=I got up, and… (일어나다, past + 는데 "background")
비가=rain (subject)
많이=a lot
왔어요=came (오다, past) — 비가 오다 = to rain
하늘이=the sky (subject)
어둡고=was dark and (어둡다 + 고)
바람도=wind too (바람 + 도)
불었어요=blew (불다, past)
저는=I (topic)
우산이=umbrella (subject)
없어서=didn't have, so (없다 + 어서)
걱정됐어요=was worried (걱정되다, past)
그래서=so
편의점에서=at a convenience store
우산을=umbrella (object)
샀어요=bought (사다, past)
회사에=at the office (회사 + 에)
도착했는데=arrived, but… (도착하다 + 는데)
신발이=shoes (subject)
다=all, completely
젖었어요=got wet (젖다, past)
기분이=mood (subject)
조금=a little
나빴어요=was bad (나쁘다, past)
그때=at that time, then
동료가=a coworker (subject)
따뜻한=warm, hot (describing a noun)
커피를=coffee (object)
줬어요=gave (주다, past)
오늘=today
날씨가=the weather (subject)
정말=really
나쁘죠=is bad, right? (나쁘다 + 죠 "right?")
힘내세요=cheer up! (힘내다 + 세요)
커피가=the coffee (subject)
따뜻해서=was warm, so (따뜻하다 + 해서)
좋아졌어요=became good (좋아지다, past)
비=rain
오는=coming (오다 + 는) — 비 오는 날 = a rainy day
날에는=on days (날 + 에 + 는)
최고예요=is the best (최고 + 예요)`,
    questions: [
      { q: 'Why was the narrator worried?', opts: ['She was late', 'She had no umbrella', 'She was sick'], a: 1 },
      { q: 'Where did she buy an umbrella?', opts: ['Convenience store', 'Department store', 'Pharmacy'], a: 0 },
      { q: 'What made her feel better?', opts: ['A phone call', 'The rain stopping', 'A hot coffee from a coworker'], a: 2 }
    ]
  },
  {
    id: 's08', unit: 'u9', level: 3, emoji: '🍊', title: '제주도 여행', titleEn: 'A Trip to Jeju',
    sentences: [
      ['다음 주에 가족하고 제주도에 갈 거예요.', 'Next week I\'m going to Jeju Island with my family.'],
      ['비행기 표는 벌써 예약했어요.', 'I\'ve already booked the plane tickets.'],
      ['서울에서 제주도까지 비행기로 한 시간쯤 걸려요.', 'It takes about an hour by plane from Seoul to Jeju.'],
      ['제주도에는 아름다운 바다가 있어요.', 'Jeju has beautiful seas.'],
      ['그리고 한라산도 있어요.', 'And there\'s also Hallasan, a mountain.'],
      ['첫째 날에는 바다를 구경할 거예요.', 'On the first day we\'ll go and see the sea.'],
      ['둘째 날에는 한라산에 올라갈 거예요.', 'On the second day we\'ll climb Hallasan.'],
      ['동생은 산을 싫어해서 조금 걱정돼요.', 'My younger sibling hates mountains, so I\'m a little worried.'],
      ['제주도는 귤이 유명해요.', 'Jeju is famous for its tangerines.'],
      ['그래서 귤을 많이 먹고 싶어요.', 'So I want to eat lots of tangerines.'],
      ['사진도 많이 찍을 거예요.', 'I\'ll take lots of photos, too.'],
      ['빨리 다음 주가 됐으면 좋겠어요!', 'I wish it were next week already!']
    ],
    gloss: `
다음=next
주에=in the week (주 + 에) — 다음 주에 = next week
가족하고=with my family (가족 + 하고)
제주도에=to Jeju Island (제주도 + 에)
갈=will go (가다 + ㄹ)
거예요=(future) — 갈 거예요 = will go
비행기=airplane
표는=tickets (topic)
벌써=already
예약했어요=booked, reserved (예약하다, past)
서울에서=from Seoul (서울 + 에서)
제주도까지=to Jeju (제주도 + 까지 "up to")
비행기로=by plane (비행기 + 로 "by means of")
한=one (native)
시간쯤=about … hour(s) (시간 + 쯤 "about")
걸려요=takes (time) (걸리다)
제주도에는=in Jeju (topic)
아름다운=beautiful (아름답다, describing a noun)
바다가=the sea (subject)
있어요=there is
그리고=and
한라산도=Hallasan too (한라산 + 도)
첫째=first
날에는=on the day (날 + 에 + 는)
바다를=the sea (object)
구경할=will look around (구경하다 + ㄹ)
둘째=second
한라산에=up Hallasan (한라산 + 에)
올라갈=will climb (올라가다 + ㄹ)
동생은=younger sibling (topic)
산을=mountains (object)
싫어해서=hates, so (싫어하다 + 해서)
조금=a little
걱정돼요=am worried (걱정되다)
제주도는=Jeju (topic)
귤이=tangerines (subject)
유명해요=is famous (유명하다)
그래서=so
귤을=tangerines (object)
많이=a lot
먹고=eat (먹다 + 고) — 먹고 싶다 = want to eat
싶어요=want (싶다)
사진도=photos too (사진 + 도)
찍을=will take (찍다 + 을)
빨리=quickly, soon
주가=week (subject)
됐으면=if (it) became (되다 + 었으면)
좋겠어요=would be nice — -았/었으면 좋겠어요 = I wish…`,
    questions: [
      { q: 'How long is the flight from Seoul to Jeju?', opts: ['About 1 hour', 'About 3 hours', '30 minutes'], a: 0 },
      { q: 'What will they do on the second day?', opts: ['See the sea', 'Climb Hallasan', 'Go shopping'], a: 1 },
      { q: 'What food is Jeju famous for in this story?', opts: ['Kimchi', 'Tangerines', 'Tteokbokki'], a: 1 }
    ]
  }
];
