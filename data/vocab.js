// Vocabulary by unit. Line format:  Korean | English | example (Korean) | example (English)
// Verbs/adjectives are given in polite present form (해요체) with the dictionary form in brackets.
window.KDATA = window.KDATA || {};
(function () {
  const units = [
    { id: 'u1', title: 'Greetings & Basics', ko: '인사', icon: '👋', words: `
안녕하세요|hello (polite)|안녕하세요, 만나서 반가워요.|Hello, nice to meet you.
안녕히 가세요|goodbye (to someone leaving)|안녕히 가세요, 내일 봐요.|Goodbye, see you tomorrow.
안녕히 계세요|goodbye (said when you leave)|선생님, 안녕히 계세요.|Goodbye, teacher. (as I leave)
감사합니다|thank you (formal)|도와주셔서 감사합니다.|Thank you for helping me.
고마워요|thanks (polite)|선물 고마워요!|Thanks for the gift!
죄송합니다|I'm sorry (formal)|늦어서 죄송합니다.|I'm sorry I'm late.
미안해요|sorry (polite)|정말 미안해요.|I'm really sorry.
네|yes|네, 맞아요.|Yes, that's right.
아니요|no|아니요, 괜찮아요.|No, it's okay.
괜찮아요|it's okay / I'm fine|저는 괜찮아요.|I'm fine.
저|I / me (humble)|저는 학생이에요.|I am a student.
이름|name|이름이 뭐예요?|What is your name?
사람|person|저는 미국 사람이에요.|I'm American (an American person).
학생|student|저는 대학생이에요.|I'm a university student.
선생님|teacher|선생님은 친절해요.|The teacher is kind.
친구|friend|제 친구는 한국 사람이에요.|My friend is Korean.
한국|Korea|한국에 가고 싶어요.|I want to go to Korea.
한국어|Korean (language)|한국어를 공부해요.|I study Korean.
영어|English (language)|영어를 할 수 있어요?|Can you speak English?
미국|USA|미국에서 왔어요.|I came from the US.
만나서 반가워요|nice to meet you|저는 지수예요. 만나서 반가워요.|I'm Jisu. Nice to meet you.
잘 지냈어요?|how have you been?|오랜만이에요! 잘 지냈어요?|Long time no see! How have you been?
뭐|what|지금 뭐 해요?|What are you doing now?
누구|who|저 사람은 누구예요?|Who is that person?
이거|this (thing)|이거 뭐예요?|What is this?
그거|that (near you)|그거 제 가방이에요.|That's my bag.
저거|that (over there)|저거 얼마예요?|How much is that (over there)?
여기|here|여기 앉으세요.|Please sit here.
거기|there|거기 누구 있어요?|Is anyone there?
어디|where|화장실이 어디예요?|Where is the bathroom?
`},
    { id: 'u2', title: 'Numbers & Shopping', ko: '숫자와 쇼핑', icon: '🛍️', words: `
일|one (Sino-Korean)|일 층에 있어요.|It's on the first floor.
이|two (Sino-Korean)|한국에서 이 년 살았어요.|I lived in Korea for two years.
삼|three (Sino-Korean)|삼 월에 봄이 와요.|Spring comes in March.
사|four (Sino-Korean)|사 층이에요.|It's the fourth floor.
오|five (Sino-Korean)|오 분만 기다리세요.|Please wait just five minutes.
육|six (Sino-Korean)|육 월은 더워요.|June is hot.
칠|seven (Sino-Korean)|칠 번 출구로 나가세요.|Go out exit 7.
팔|eight (Sino-Korean)|팔 월에 휴가가 있어요.|I have vacation in August.
구|nine (Sino-Korean)|구 번 방이에요.|It's room 9.
십|ten (Sino-Korean)|십 분 걸려요.|It takes ten minutes.
백|hundred|백 원이에요.|It's 100 won.
천|thousand|삼천 원이에요.|It's 3,000 won.
만|ten thousand|만 원이에요.|It's 10,000 won.
하나|one (native)|하나, 둘, 셋!|One, two, three!
둘|two (native)|커피 두 잔 주세요.|Two coffees, please. (둘 → 두 before a counter)
셋|three (native)|사과 세 개 주세요.|Three apples, please. (셋 → 세)
넷|four (native)|우리는 네 명이에요.|There are four of us. (넷 → 네)
다섯|five (native)|다섯 시에 만나요.|Let's meet at five o'clock.
여섯|six (native)|여섯 개 있어요.|There are six.
일곱|seven (native)|일곱 시에 일어나요.|I get up at seven.
여덟|eight (native)|여덟 시에 출근해요.|I go to work at eight.
아홉|nine (native)|아홉 시에 시작해요.|It starts at nine.
열|ten (native)|열 개 주세요.|Ten, please.
원|won (currency)|오천 원이에요.|It's 5,000 won.
얼마예요?|how much is it?|이거 얼마예요?|How much is this?
주세요|please give me|물 좀 주세요.|Some water, please.
개|counter for things|사과 두 개 주세요.|Two apples, please.
명|counter for people|몇 명이에요? 세 명이에요.|How many people? Three.
잔|counter for cups/glasses|커피 한 잔 주세요.|One cup of coffee, please.
비싸요|is expensive (비싸다)|이 가방은 너무 비싸요.|This bag is too expensive.
싸요|is cheap (싸다)|여기는 과일이 싸요.|Fruit is cheap here.
사요|buy (사다)|옷을 사요.|I buy clothes.
돈|money|돈이 없어요.|I don't have money.
카드|card|카드로 계산해도 돼요?|Can I pay by card?
가게|store, shop|가게가 몇 시에 열어요?|What time does the store open?
옷|clothes|이 옷 예뻐요.|These clothes are pretty.
`},
    { id: 'u3', title: 'Food & Café', ko: '음식과 카페', icon: '☕', words: `
커피|coffee|커피를 매일 마셔요.|I drink coffee every day.
물|water|물 한 잔 주세요.|A glass of water, please.
차|tea (also: car)|녹차를 좋아해요.|I like green tea.
우유|milk|우유를 넣어 주세요.|Please add milk.
밥|cooked rice / meal|밥 먹었어요?|Have you eaten? (a common greeting)
빵|bread|아침에 빵을 먹어요.|I eat bread in the morning.
김치|kimchi|김치가 조금 매워요.|The kimchi is a little spicy.
고기|meat|고기를 안 먹어요.|I don't eat meat.
사과|apple|사과가 달아요.|The apple is sweet.
음식|food|한국 음식을 좋아해요.|I like Korean food.
맛있어요|is delicious (맛있다)|이 떡볶이 정말 맛있어요!|This tteokbokki is really delicious!
맛없어요|tastes bad (맛없다)|이 커피는 맛없어요.|This coffee doesn't taste good.
먹어요|eat (먹다)|점심에 비빔밥을 먹어요.|I eat bibimbap for lunch.
마셔요|drink (마시다)|주스를 마셔요.|I drink juice.
메뉴|menu|메뉴 좀 보여 주세요.|Please show me the menu.
식당|restaurant|이 식당은 유명해요.|This restaurant is famous.
카페|café|카페에서 공부해요.|I study at a café.
배고파요|I'm hungry (배고프다)|배고파요. 밥 먹어요!|I'm hungry. Let's eat!
배불러요|I'm full (배부르다)|너무 많이 먹었어요. 배불러요.|I ate too much. I'm full.
매워요|is spicy (맵다)|이거 매워요?|Is this spicy?
달아요|is sweet (달다)|케이크가 너무 달아요.|The cake is too sweet.
뜨거워요|is hot (to the touch) (뜨겁다)|조심하세요, 뜨거워요.|Be careful, it's hot.
차가워요|is cold (to the touch) (차갑다)|물이 차가워요.|The water is cold.
아이스|iced|아이스 아메리카노 한 잔 주세요.|One iced americano, please.
따뜻한|hot / warm (drink)|따뜻한 라떼 주세요.|A hot latte, please.
포장|takeout (packaging)|포장해 주세요.|To go, please.
계산|payment, the bill|계산해 주세요.|The bill, please.
숟가락|spoon|숟가락 하나 더 주세요.|One more spoon, please.
젓가락|chopsticks|젓가락을 잘 써요.|I use chopsticks well.
`},
    { id: 'u4', title: 'Daily Life & Time', ko: '일상과 시간', icon: '⏰', words: `
오늘|today|오늘 바빠요?|Are you busy today?
내일|tomorrow|내일 만나요.|Let's meet tomorrow.
어제|yesterday|어제 영화를 봤어요.|I watched a movie yesterday.
지금|now|지금 몇 시예요?|What time is it now?
아침|morning / breakfast|아침을 먹었어요?|Did you eat breakfast?
점심|lunch / midday|점심 같이 먹어요.|Let's have lunch together.
저녁|evening / dinner|저녁에 운동해요.|I exercise in the evening.
밤|night|밤에 늦게 자요.|I go to bed late at night.
시|o'clock (with native numbers)|세 시에 만나요.|Let's meet at three o'clock.
분|minute (with Sino numbers)|삼십 분 걸려요.|It takes thirty minutes.
시간|time / hour|시간이 없어요.|I don't have time.
일어나요|get up, wake up (일어나다)|일곱 시에 일어나요.|I get up at seven.
자요|sleep (자다)|열한 시에 자요.|I go to sleep at eleven.
가요|go (가다)|학교에 가요.|I go to school.
와요|come (오다)|친구가 집에 와요.|A friend comes to my house.
해요|do (하다)|숙제를 해요.|I do homework.
공부해요|study (공부하다)|도서관에서 공부해요.|I study at the library.
일해요|work (일하다)|회사에서 일해요.|I work at a company.
운동해요|exercise (운동하다)|매일 운동해요.|I exercise every day.
집|house, home|집에 가요.|I'm going home.
학교|school|학교가 멀어요.|School is far.
회사|company, office|회사에 가요.|I go to the office.
매일|every day|매일 한국어를 공부해요.|I study Korean every day.
주말|weekend|주말에 뭐 해요?|What do you do on weekends?
월요일|Monday|월요일은 바빠요.|Mondays are busy.
화요일|Tuesday|화요일에 수업이 있어요.|I have class on Tuesday.
수요일|Wednesday|수요일에 만나요.|Let's meet on Wednesday.
목요일|Thursday|목요일에 시험이 있어요.|I have an exam on Thursday.
금요일|Friday|금요일 밤이 좋아요.|I like Friday nights.
토요일|Saturday|토요일에 쉬어요.|I rest on Saturday.
일요일|Sunday|일요일에 늦잠을 자요.|I sleep in on Sunday.
`},
    { id: 'u5', title: 'Places & Getting Around', ko: '장소와 교통', icon: '🚇', words: `
은행|bank|은행이 몇 시에 닫아요?|What time does the bank close?
병원|hospital, clinic|병원에 가야 해요.|I have to go to the hospital.
약국|pharmacy|약국이 어디에 있어요?|Where is the pharmacy?
편의점|convenience store|편의점에서 물을 사요.|I buy water at the convenience store.
지하철|subway|지하철을 타요.|I take the subway.
역|station|서울역에서 내려요.|I get off at Seoul Station.
버스|bus|버스가 안 와요.|The bus isn't coming.
택시|taxi|택시를 타고 가요.|I go by taxi.
화장실|bathroom, restroom|화장실이 어디예요?|Where is the bathroom?
공항|airport|공항까지 얼마나 걸려요?|How long does it take to the airport?
호텔|hotel|호텔에서 쉬어요.|I rest at the hotel.
오른쪽|right (side)|오른쪽으로 가세요.|Please go to the right.
왼쪽|left (side)|왼쪽에 있어요.|It's on the left.
앞|front|역 앞에서 만나요.|Let's meet in front of the station.
뒤|back, behind|학교 뒤에 공원이 있어요.|There's a park behind the school.
옆|next to, beside|은행 옆에 카페가 있어요.|There's a café next to the bank.
쭉 가세요|go straight|이 길로 쭉 가세요.|Go straight along this road.
멀어요|is far (멀다)|여기서 멀어요?|Is it far from here?
가까워요|is close (가깝다)|집이 회사에서 가까워요.|My house is close to the office.
길|road, way|길을 잃었어요.|I'm lost (I lost my way).
타요|ride, get on (타다)|버스를 타요.|I get on the bus.
내려요|get off (내리다)|다음 역에서 내려요.|I get off at the next station.
얼마나 걸려요?|how long does it take?|걸어서 얼마나 걸려요?|How long does it take on foot?
까지|to, until (particle)|강남역까지 가 주세요.|To Gangnam Station, please.
`},
    { id: 'u6', title: 'Family & People', ko: '가족과 사람', icon: '👨‍👩‍👧', words: `
가족|family|가족이 몇 명이에요?|How many people are in your family?
엄마|mom|엄마가 요리를 잘해요.|My mom cooks well.
아빠|dad|아빠는 회사원이에요.|My dad is an office worker.
어머니|mother|어머니는 선생님이세요.|My mother is a teacher.
아버지|father|아버지는 키가 크세요.|My father is tall.
형|older brother (said by a male)|형은 대학생이에요.|My older brother is a college student.
오빠|older brother (said by a female)|오빠가 한 명 있어요.|I have one older brother.
누나|older sister (said by a male)|누나는 결혼했어요.|My older sister is married.
언니|older sister (said by a female)|언니하고 쇼핑해요.|I go shopping with my older sister.
동생|younger sibling|동생은 고등학생이에요.|My younger sibling is a high schooler.
남자|man, male|저 남자는 누구예요?|Who is that man?
여자|woman, female|그 여자는 가수예요.|That woman is a singer.
아이|child|아이가 두 명 있어요.|I have two children.
남편|husband|남편은 요리사예요.|My husband is a chef.
아내|wife|아내하고 여행을 가요.|I travel with my wife.
키가 커요|is tall (키가 크다)|동생이 저보다 키가 커요.|My younger sibling is taller than me.
키가 작아요|is short (키가 작다)|저는 키가 작아요.|I'm short.
예뻐요|is pretty (예쁘다)|꽃이 정말 예뻐요.|The flowers are really pretty.
멋있어요|is cool, stylish (멋있다)|그 배우는 멋있어요.|That actor is cool.
착해요|is kind, good-natured (착하다)|제 친구는 착해요.|My friend is kind.
살아요|live (살다)|서울에 살아요.|I live in Seoul.
나이|age|나이가 어떻게 되세요?|How old are you? (polite)
살|years old (with native numbers)|저는 스물다섯 살이에요.|I'm twenty-five years old.
결혼했어요|is married (결혼하다)|형은 작년에 결혼했어요.|My brother got married last year.
`},
    { id: 'u7', title: 'Hobbies & Weekends', ko: '취미와 주말', icon: '🎬', words: `
취미|hobby|취미가 뭐예요?|What's your hobby?
영화|movie|영화를 보러 가요.|I'm going to see a movie.
음악|music|음악을 들어요.|I listen to music.
노래|song|노래를 불러요.|I sing a song.
책|book|책을 읽어요.|I read a book.
게임|game|동생하고 게임을 해요.|I play games with my sibling.
사진|photo|사진을 찍어요.|I take photos.
여행|travel, trip|여행을 좋아해요.|I like traveling.
요리|cooking|요리를 배우고 싶어요.|I want to learn to cook.
축구|soccer|주말에 축구를 해요.|I play soccer on weekends.
좋아해요|like (좋아하다)|저는 고양이를 좋아해요.|I like cats.
싫어해요|dislike (싫어하다)|저는 비를 싫어해요.|I dislike rain.
봐요|see, watch (보다)|드라마를 봐요.|I watch dramas.
들어요|listen (듣다)|라디오를 들어요.|I listen to the radio.
읽어요|read (읽다)|신문을 읽어요.|I read the newspaper.
불러요|sing (부르다)|노래방에서 노래를 불러요.|I sing at the karaoke room.
찍어요|take (a photo) (찍다)|여기서 사진 찍어요!|Let's take a photo here!
만나요|meet (만나다)|친구를 만나요.|I meet a friend.
놀아요|play, hang out (놀다)|공원에서 놀아요.|We hang out at the park.
재미있어요|is fun, interesting (재미있다)|이 영화 재미있어요.|This movie is fun.
재미없어요|is boring (재미없다)|그 책은 재미없어요.|That book is boring.
같이|together|같이 가요!|Let's go together!
자주|often|자주 영화를 봐요.|I often watch movies.
가끔|sometimes|가끔 요리해요.|I sometimes cook.
`},
    { id: 'u8', title: 'Weather & Feelings', ko: '날씨와 기분', icon: '🌦️', words: `
날씨|weather|오늘 날씨가 좋아요.|The weather is nice today.
더워요|is hot (weather) (덥다)|여름은 너무 더워요.|Summer is too hot.
추워요|is cold (weather) (춥다)|밖이 추워요.|It's cold outside.
따뜻해요|is warm (따뜻하다)|봄은 따뜻해요.|Spring is warm.
시원해요|is cool, refreshing (시원하다)|바람이 시원해요.|The breeze is cool.
비|rain|비가 와요.|It's raining.
눈|snow (also: eye)|눈이 와요.|It's snowing.
바람|wind|바람이 많이 불어요.|The wind is blowing a lot.
봄|spring|봄에 꽃이 피어요.|Flowers bloom in spring.
여름|summer|여름에 바다에 가요.|I go to the beach in summer.
가을|autumn|가을 하늘이 예뻐요.|The autumn sky is pretty.
겨울|winter|겨울에 눈이 와요.|It snows in winter.
좋아요|is good (좋다)|기분이 좋아요.|I'm in a good mood.
나빠요|is bad (나쁘다)|날씨가 나빠요.|The weather is bad.
기분|mood, feeling|오늘 기분이 어때요?|How are you feeling today?
기뻐요|is glad, happy (기쁘다)|만나서 정말 기뻐요.|I'm really glad to meet you.
슬퍼요|is sad (슬프다)|그 영화는 슬퍼요.|That movie is sad.
행복해요|is happy (행복하다)|지금 행복해요.|I'm happy now.
피곤해요|is tired (피곤하다)|오늘 너무 피곤해요.|I'm so tired today.
아파요|hurts, is sick (아프다)|머리가 아파요.|My head hurts.
바빠요|is busy (바쁘다)|요즘 바빠요.|I'm busy these days.
심심해요|is bored (심심하다)|집에 있어서 심심해요.|I'm bored because I'm at home.
화가 나요|be angry (화가 나다)|동생 때문에 화가 나요.|I'm angry because of my sibling.
걱정돼요|be worried (걱정되다)|시험이 걱정돼요.|I'm worried about the exam.
`},
    { id: 'u9', title: 'Travel & Plans', ko: '여행과 계획', icon: '✈️', words: `
비행기|airplane|비행기를 타요.|I take a plane.
표|ticket|표 두 장 주세요.|Two tickets, please.
여권|passport|여권을 보여 주세요.|Please show your passport.
예약|reservation|예약했어요.|I made a reservation.
방|room|방이 깨끗해요.|The room is clean.
짐|luggage, baggage|짐이 많아요.|I have a lot of luggage.
도와주세요|please help me|길을 잃었어요. 도와주세요!|I'm lost. Please help me!
다시|again|다시 한번 말해 주세요.|Please say it one more time.
천천히|slowly|천천히 말해 주세요.|Please speak slowly.
알아요|know (알다)|그 식당 알아요?|Do you know that restaurant?
몰라요|don't know (모르다)|잘 몰라요.|I don't really know.
이해해요|understand (이해하다)|이해했어요.|I understood.
산|mountain|주말에 산에 가요.|I go to the mountains on the weekend.
바다|sea, beach|바다가 정말 파래요.|The sea is really blue.
구경해요|look around, sightsee (구경하다)|시장을 구경해요.|I look around the market.
계획|plan|방학 계획이 있어요?|Do you have plans for vacation?
다음 주|next week|다음 주에 부산에 가요.|I'm going to Busan next week.
기다려요|wait (기다리다)|잠깐만 기다려 주세요.|Please wait a moment.
출발해요|depart (출발하다)|기차가 아홉 시에 출발해요.|The train departs at nine.
도착해요|arrive (도착하다)|몇 시에 도착해요?|What time do you arrive?
사진 찍어도 돼요?|may I take a photo?|여기서 사진 찍어도 돼요?|May I take photos here?
얼마 동안|for how long|얼마 동안 여행해요?|How long are you traveling for?
`}
  ];

  const vocab = [];
  units.forEach((u) => {
    u.wordIds = [];
    u.words.trim().split('\n').forEach((line, i) => {
      const [ko, en, exKo, exEn] = line.split('|').map((s) => (s || '').trim());
      if (!ko) return;
      const id = u.id + '-' + String(i + 1).padStart(2, '0');
      vocab.push({ id, unit: u.id, ko, en, exKo, exEn });
      u.wordIds.push(id);
    });
    delete u.words;
  });

  window.KDATA.units = units;
  window.KDATA.vocab = vocab;
})();
