window.KDATA = window.KDATA || {};
window.KDATA.hangul = {
  groups: [
    {
      id: 'v1', title: 'Basic vowels', note: 'Vowels are built from a long line and short strokes. A short stroke to the right/top adds "a/o"; doubling the stroke adds a "y" sound. A vowel can never stand alone in a syllable — it gets a silent ㅇ in front: 아, 오, 이.',
      letters: [
        ['ㅏ', 'a', 'as in "father"', '아'], ['ㅓ', 'eo', 'like "u" in "up" (rounder)', '어'],
        ['ㅗ', 'o', 'as in "go" (no glide)', '오'], ['ㅜ', 'u', 'as in "moon"', '우'],
        ['ㅡ', 'eu', 'like "oo" with flat, unrounded lips', '으'], ['ㅣ', 'i', 'as in "see"', '이'],
        ['ㅐ', 'ae', 'as in "bed"', '애'], ['ㅔ', 'e', 'as in "bed" (same as ㅐ for most speakers)', '에']
      ]
    },
    {
      id: 'v2', title: 'Y-vowels', note: 'Add a second short stroke and you add a "y" glide in front.',
      letters: [
        ['ㅑ', 'ya', 'as in "yard"', '야'], ['ㅕ', 'yeo', 'like "yu" in "yummy"', '여'],
        ['ㅛ', 'yo', 'as in "yoga"', '요'], ['ㅠ', 'yu', 'as in "you"', '유'],
        ['ㅒ', 'yae', 'as in "yes"', '얘'], ['ㅖ', 'ye', 'as in "yes"', '예']
      ]
    },
    {
      id: 'v3', title: 'Combined vowels', note: 'Two vowels merge into one glide. ㅗ/ㅜ give a "w" sound; ㅡ+ㅣ gives "ui".',
      letters: [
        ['ㅘ', 'wa', 'ㅗ + ㅏ, as in "wander"', '와'], ['ㅙ', 'wae', 'ㅗ + ㅐ, as in "wet"', '왜'],
        ['ㅚ', 'oe', 'ㅗ + ㅣ, sounds like "we"', '외'], ['ㅝ', 'wo', 'ㅜ + ㅓ, as in "won"', '워'],
        ['ㅞ', 'we', 'ㅜ + ㅔ, as in "wet"', '웨'], ['ㅟ', 'wi', 'ㅜ + ㅣ, as in "we"', '위'],
        ['ㅢ', 'ui', 'ㅡ + ㅣ, "eu" gliding into "ee"', '의']
      ]
    },
    {
      id: 'c1', title: 'Basic consonants', note: 'Consonant shapes picture the mouth: ㄱ is the tongue touching the back of the mouth, ㄴ the tongue touching behind the teeth, ㅁ the closed lips, ㅅ the teeth, ㅇ the throat.',
      letters: [
        ['ㄱ', 'g/k', 'between "g" and "k"', '가'], ['ㄴ', 'n', 'as in "no"', '나'],
        ['ㄷ', 'd/t', 'between "d" and "t"', '다'], ['ㄹ', 'r/l', 'a light flap "r" between vowels, "l" at the end', '라'],
        ['ㅁ', 'm', 'as in "mom"', '마'], ['ㅂ', 'b/p', 'between "b" and "p"', '바'],
        ['ㅅ', 's', 'as in "sun" (sh before ㅣ)', '사'], ['ㅇ', '(silent) / ng', 'silent at the start, "ng" at the end', '아'],
        ['ㅈ', 'j', 'as in "jam" (softer)', '자'], ['ㅎ', 'h', 'as in "hat"', '하']
      ]
    },
    {
      id: 'c2', title: 'Aspirated consonants', note: 'An extra stroke means an extra puff of air. Hold a hand in front of your mouth: you should feel the air.',
      letters: [
        ['ㅋ', 'k', 'strong "k" with a puff of air', '카'], ['ㅌ', 't', 'strong "t" with a puff of air', '타'],
        ['ㅍ', 'p', 'strong "p" with a puff of air', '파'], ['ㅊ', 'ch', 'strong "ch" with a puff of air', '차']
      ]
    },
    {
      id: 'c3', title: 'Tense (double) consonants', note: 'Doubled letters are tense: tighten your throat, no puff of air. Like the "k" in "sky" or the "p" in "spy".',
      letters: [
        ['ㄲ', 'kk', 'tense "k", as in "sky"', '까'], ['ㄸ', 'tt', 'tense "t", as in "stop"', '따'],
        ['ㅃ', 'pp', 'tense "p", as in "spy"', '빠'], ['ㅆ', 'ss', 'tense, hissing "s"', '싸'],
        ['ㅉ', 'jj', 'tense "j", as in "pizza"', '짜']
      ]
    }
  ],
  // Final consonants (받침) collapse into 7 sounds
  batchim: [
    ['ㄱ ㅋ ㄲ', 'k (unreleased)', '책, 부엌, 밖'],
    ['ㄴ', 'n', '산, 눈'],
    ['ㄷ ㅅ ㅆ ㅈ ㅊ ㅌ ㅎ', 't (unreleased)', '곧, 옷, 있다, 낮, 꽃, 밭'],
    ['ㄹ', 'l', '물, 말'],
    ['ㅁ', 'm', '밤, 김치'],
    ['ㅂ ㅍ', 'p (unreleased)', '밥, 앞'],
    ['ㅇ', 'ng', '방, 공']
  ],
  // Reading practice: loanwords & easy words (Korean, English)
  reading: [
    ['커피', 'coffee'], ['바나나', 'banana'], ['피자', 'pizza'], ['카메라', 'camera'], ['버스', 'bus'],
    ['택시', 'taxi'], ['호텔', 'hotel'], ['컴퓨터', 'computer'], ['아이스크림', 'ice cream'], ['라디오', 'radio'],
    ['토마토', 'tomato'], ['오렌지', 'orange'], ['샌드위치', 'sandwich'], ['초콜릿', 'chocolate'], ['테니스', 'tennis'],
    ['뉴욕', 'New York'], ['캐나다', 'Canada'], ['스마트폰', 'smartphone'], ['인터넷', 'internet'], ['햄버거', 'hamburger'],
    ['케이크', 'cake'], ['우유', 'milk'], ['아이', 'child'], ['오이', 'cucumber'], ['나무', 'tree'],
    ['바다', 'sea'], ['하마', 'hippo'], ['모자', 'hat'], ['고기', 'meat'], ['사자', 'lion']
  ]
};
