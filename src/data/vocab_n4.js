/*
 * Extra N4 vocabulary, added as new lessons at the end of themes 13–21.
 * Same format as vocab.js. Words already in vocab.js are skipped automatically.
 */
(function () {
const add = (th, s) => { window.VOCAB_SRC[th] = (window.VOCAB_SRC[th] || '') + '\n' + s; };
add(13, `
# Body details @g-ga-suru,g-de-cause,g-nakute
爪|つめ|nail (finger, toe)
髭|ひげ|beard; moustache
噛む|かむ|to bite; to chew
生きる|いきる|to live
亡くなる|なくなる|to pass away
`);
add(14, `
# At the office II @g-tte,g-no-nominal
公務員|こうむいん|civil servant
先輩|せんぱい|senior (at school or work)
# Society and economy @g-ni-yoru,g-ni-tsuite
工業|こうぎょう|manufacturing industry
貿易|ぼうえき|trade
輸出|ゆしゅつ|export
輸入|ゆにゅう|import
生産|せいさん|production
人口|じんこう|population
市民|しみん|citizen
# Getting things done @g-you-ni-iu,g-sasete-kudasai
出席|しゅっせき|attendance
反対|はんたい|opposition; the opposite
承知|しょうち|understanding; agreeing
世話|せわ|looking after; care
邪魔|じゃま|in the way; disturbance
`);
add(15, `
# Transport II @g-made-ni,g-okini
飛行場|ひこうじょう|airfield
乗り物|のりもの|vehicle; ride
遠く|とおく|far away
舟|ふね|boat
汽車|きしゃ|steam train
# Staying and sightseeing @g-teiku-kuru
動物園|どうぶつえん|zoo
海岸|かいがん|coast; seashore
# Memorable experiences @g-mo-amount
久しぶり|ひさしぶり|after a long time
びっくり|surprised; startled
楽しむ|たのしむ|to enjoy
夢|ゆめ|dream
`);
add(16, `
# University life @g-tsuzukeru,g-naosu
研究室|けんきゅうしつ|research room; lab
地理|ちり|geography
# Studying hard @g-ba-yokatta,g-ba-ii
間違える|まちがえる|to make a mistake
厳しい|きびしい|strict
受ける|うける|to take (an exam); receive
# Schools @g-zuni
高校生|こうこうせい|high school student
大学生|だいがくせい|university student
校長|こうちょう|school principal
講堂|こうどう|auditorium
下宿|げしゅく|boarding house
# Hobbies and sport @g-tagaru
競争|きょうそう|competition
釣る|つる|to fish
放送|ほうそう|broadcast
`);
add(17, `
# Polite giving @g-sashiageru,g-te-itadaku
頂く|いただく|to receive (humble)
下さる|くださる|to give me (honorific)
お見舞い|おみまい|visiting someone who is ill
届ける|とどける|to deliver
お祭り|おまつり|festival
# Family and partners @g-tehoshii,g-te-sumimasen
家内|かない|(my) wife (humble)
ご主人|ごしゅじん|(someone's) husband
お子さん|おこさん|(someone's) child
お嬢さん|おじょうさん|young lady; (someone's) daughter
君|きみ|you (casual, to equals or juniors)
僕|ぼく|I (casual, mostly male)
`);
add(18, `
# Weather and disasters @g-baai
止む|やむ|to stop (rain, wind)
光|ひかり|light
# Nature II @g-ba-hodo
小鳥|ことり|small bird
浅い|あさい|shallow
深い|ふかい|deep
# Around town II @g-toka
県|けん|prefecture
区|く|ward (of a city)
線|せん|line; track
隅|すみ|corner (inside)
周り|まわり|surroundings
教会|きょうかい|church
床屋|とこや|barber
水道|すいどう|water supply
ガソリンスタンド|petrol station
# Trouble and crime @g-causative-passive
すり|pickpocket
拾う|ひろう|to pick up
忘れ物|わすれもの|thing left behind
折れる|おれる|to snap; break (a bone)
`);
add(19, `
# Feelings II @g-kana,g-to-ii
気|き|spirit; mind
# Describing things @g-sa,g-you-na
細かい|こまかい|fine; detailed
複雑|ふくざつ|complicated
盛ん|さかん|thriving; popular
苦い|にがい|bitter
# How sure, how much @g-hazu-ga-nai,g-hodo-nai
決して|けっして|never (with a negative)
ちっとも|not at all (with a negative)
殆ど|ほとんど|almost; mostly
大分|だいぶ|a good deal
非常に|ひじょうに|extremely
なるべく|as much as possible
はっきり|clearly
しっかり|firmly; properly
すっかり|completely
`);
add(20, `
# Keigo verbs II @g-okudasai,g-reru-sonkei
ご存知|ごぞんじ|knowing (honorific)
申し上げる|もうしあげる|to say (very humble)
致す|いたす|to do (humble)
拝見|はいけん|looking at (humble)
お宅|おたく|(your) home
様|さま|Mr.; Ms. (very polite)
# Shops and service @g-de-gozaimasu
店員|てんいん|shop assistant
客|きゃく|customer; guest
おつり|change (money)
宜しい|よろしい|good; all right (polite)
# Customs and manners @g-temokamawanai,g-tara-dou
習慣|しゅうかん|custom; habit
捨てる|すてる|to throw away
ごみ|rubbish
公|おおやけ|public; official
`);
add(21, `
# Connecting words II @g-mama
けれど|but; however
やはり|as expected; after all
まず|first of all
そろそろ|soon; it's about time
しばらく|for a while
さっき|a little while ago
今度|こんど|next time; this time
このごろ|these days
これから|from now on
どんどん|steadily; rapidly
もし|if
ぜひ|by all means
# Everyday verbs N4 @g-dasu,g-you-to-suru
行う|おこなう|to carry out
変える|かえる|to change (something)
変わる|かわる|to change
決まる|きまる|to be decided
探す|さがす|to look for
進む|すすむ|to advance
足す|たす|to add
伝える|つたえる|to tell; pass on
# Everyday verbs II @g-teiru-aida
残る|のこる|to remain
運ぶ|はこぶ|to carry
増える|ふえる|to increase
減る|へる|to decrease
見つかる|みつかる|to be found
見つける|みつける|to find
向かう|むかう|to head for
沸かす|わかす|to boil (water)
沸く|わく|to come to the boil
焼く|やく|to grill; bake
焼ける|やける|to be grilled; burn
塗る|ぬる|to paint; spread
# Everyday verbs III
祈る|いのる|to pray
打つ|うつ|to hit
移る|うつる|to move (place)
折る|おる|to fold; break
下げる|さげる|to lower
滑る|すべる|to slip; slide
済む|すむ|to be finished
尋ねる|たずねる|to ask
連れる|つれる|to take (someone) along
投げる|なげる|to throw
鳴る|なる|to ring; sound
回る|まわる|to go around
直る|なおる|to be fixed
無くなる|なくなる|to be lost; run out
暮れる|くれる|to get dark
# Home and belongings @g-no-purpose
引き出し|ひきだし|drawer
押し入れ|おしいれ|Japanese closet
畳|たたみ|tatami mat
棚|たな|shelf
布団|ふとん|futon
鏡|かがみ|mirror
壁|かべ|wall
道具|どうぐ|tool
人形|にんぎょう|doll
おもちゃ|toy
糸|いと|thread
絹|きぬ|silk
木綿|もめん|cotton
着物|きもの|kimono
下着|したぎ|underwear
手袋|てぶくろ|gloves
指輪|ゆびわ|ring
暖房|だんぼう|heating
冷房|れいぼう|air conditioning
電灯|でんとう|electric light
# Food and meals N4 @g-n-janai
米|こめ|rice (uncooked)
味噌|みそ|miso
湯|ゆ|hot water
夕飯|ゆうはん|dinner
食料品|しょくりょうひん|groceries
ご馳走|ごちそう|feast; treat
味|あじ|taste; flavour
ステーキ|steak
サラダ|salad
サンドイッチ|sandwich
ジャム|jam
アルコール|alcohol
支度|したく|getting ready
# Reasons and plans @g-kotogaaru
訳|わけ|reason; meaning
関係|かんけい|relationship; connection
時代|じだい|era; period
倍|ばい|double; times
割合|わりあい|proportion
両方|りょうほう|both
別|べつ|different; separate
# Time words N4
再来週|さらいしゅう|the week after next
再来月|さらいげつ|the month after next
昼間|ひるま|daytime
昼休み|ひるやすみ|lunch break
今夜|こんや|tonight
寝坊|ねぼう|oversleeping
帰り|かえり|the way home; return
終わり|おわり|the end
一度|いちど|once
# Loanwords
アクセサリー|accessories
アナウンサー|announcer
アルバイト|part-time job
エスカレーター|escalator
オートバイ|motorbike
カーテン|curtain
ガラス|glass (material)
コンサート|concert
サンダル|sandals
スーツケース|suitcase
スクリーン|screen
ソフト|software; soft
タイプ|type
テキスト|textbook
パソコン|personal computer
ハンドバッグ|handbag
ピアノ|piano
ファックス|fax
ベル|bell
レポート|report; essay
アジア|Asia
アフリカ|Africa
`);

add(21, `
# Doing things N4 @g-temoraemasenka
助ける|たすける|to help; rescue
確かめる|たしかめる|to check; confirm
断る|ことわる|to refuse; decline
信じる|しんじる|to believe
迷う|まよう|to get lost; hesitate
残す|のこす|to leave behind
乗せる|のせる|to give a ride; put on
登る|のぼる|to climb
拭く|ふく|to wipe
混ぜる|まぜる|to mix
増やす|ふやす|to increase (something)
冷やす|ひやす|to chill
破る|やぶる|to tear; break (a rule)
辞める|やめる|to quit (a job)
暮らす|くらす|to live; get by
過ごす|すごす|to spend (time)
育つ|そだつ|to grow up
流れる|ながれる|to flow
届く|とどく|to arrive; reach
近づく|ちかづく|to approach
転ぶ|ころぶ|to fall down
込む|こむ|to be crowded
冷める|さめる|to cool down
覚める|さめる|to wake up
煮る|にる|to simmer; boil
着替える|きがえる|to change clothes
構う|かまう|to mind; care about
知らせる|しらせる|to inform
# People and roles N4
孫|まご|grandchild
年寄り|としより|elderly person
金持ち|かねもち|rich person
女性|じょせい|woman (formal)
男性|だんせい|man (formal)
通訳|つうやく|interpreter
彼ら|かれら|they
皆|みな|everyone
# Everyday nouns N4
裏|うら|back; reverse side
表|おもて|front; surface
通り|とおり|street; avenue
窓口|まどぐち|service window; counter
料金|りょうきん|fee; charge
無料|むりょう|free of charge
席|せき|seat
形|かたち|shape
例|れい|example
文字|もじ|letter; character
文章|ぶんしょう|text; writing
部分|ぶぶん|part
方法|ほうほう|method
考え|かんがえ|idea; thought
返事|へんじ|reply
冗談|じょうだん|joke
うそ|lie
日記|にっき|diary
留学|りゅうがく|studying abroad
利用|りよう|use
中止|ちゅうし|cancellation
発表|はっぴょう|announcement; presentation
展覧会|てんらんかい|exhibition
留守|るす|being away from home
自然|しぜん|nature; natural
人気|にんき|popularity
屋上|おくじょう|rooftop
億|おく|hundred million
# Describing N4 II
苦しい|くるしい|painful; hard
親しい|したしい|close; intimate
得意|とくい|good at; strong point
苦手|にがて|weak at; dislike
結構|けっこう|fine; quite; no thank you
大抵|たいてい|usually
段々|だんだん|gradually
中々|なかなか|quite; (not) easily
真っ直ぐ|まっすぐ|straight
普段|ふだん|usually; everyday
いっぱい|full; a lot
おかげ|thanks to
`);
})();
