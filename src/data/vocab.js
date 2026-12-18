/*
 * Built-in vocabulary, grouped by theme and lesson.
 *
 * Format (one entry per line):
 *   word|kana|meaning        e.g. 学生|がくせい|student
 *   kana|meaning             (kana-only words)
 *   # Lesson title @grammar-id,grammar-id    starts a new lesson in that theme
 *
 * Themes 1–12 = N5, themes 13–21 = N4.
 * IDs are derived from word+kana, so editing meanings never breaks progress.
 * Your own CSV can be imported in Settings; rows are audited against this list.
 */
window.VOCAB_SRC = {
1: `
# Me, you and people @g-wa-desu,g-dewa
私|わたし|I; me
あなた|you
学生|がくせい|student
先生|せんせい|teacher
人|ひと|person
さん|Mr.; Ms. (name suffix)
# Men, women and family @g-no
男|おとこ|man; male
女|おんな|woman; female
子ども|こども|child
友だち|ともだち|friend
家族|かぞく|family
方|かた|person (polite)
# Introductions @g-ka,g-mo
名前|なまえ|name
日本|にほん|Japan
日本人|にほんじん|Japanese person
はじめまして|nice to meet you
どうぞよろしく|pleased to meet you
# Question words @g-qword
何|なに|what
誰|だれ|who
どこ|where
いつ|when
どれ|which one
どう|how
どうして|why
`,
2: `
# Classroom objects @g-kore
本|ほん|book
鉛筆|えんぴつ|pencil
机|つくえ|desk
椅子|いす|chair
鞄|かばん|bag
ノート|notebook
これ|this (near me)
それ|that (near you)
あれ|that (over there)
# More school things @g-kono,g-dareno
教科書|きょうかしょ|textbook
辞書|じしょ|dictionary
消しゴム|けしごむ|eraser
黒板|こくばん|blackboard
物|もの|thing; object
この|this (+ noun)
その|that (+ noun)
あの|that over there (+ noun)
# Places at school @g-koko
学校|がっこう|school
教室|きょうしつ|classroom
場所|ばしょ|place; location
ここ|here
そこ|there (near you)
あそこ|over there
# There is / there are @g-arimasu,g-ni-exist
ある|to be; to exist (things)
いる|to be; to exist (people, animals)
# Positions @g-position,g-wa-doko
上|うえ|on; above; top
下|した|under; below
隣|となり|next to; beside
前|まえ|in front of; before
後ろ|うしろ|behind; back
`,
3: `
# Places and destinations
家|いえ|house; home
うち|home; my house
駅|えき|station
会社|かいしゃ|company; workplace
図書館|としょかん|library
大学|だいがく|university
病院|びょういん|hospital
# Go, come, return @g-masu
行く|いく|to go
来る|くる|to come
帰る|かえる|to go home; to return
銀行|ぎんこう|bank
郵便局|ゆうびんきょく|post office
# Destination particles へ and に @g-e-ni
店|みせ|shop; store
喫茶店|きっさてん|café
公園|こうえん|park
レストラン|restaurant
デパート|department store
映画館|えいがかん|cinema
# Transport @g-de-means
電車|でんしゃ|train
バス|bus
自転車|じてんしゃ|bicycle
車|くるま|car
地下鉄|ちかてつ|subway
飛行機|ひこうき|airplane
タクシー|taxi
歩く|あるく|to walk
乗る|のる|to ride; to get on
# Where are you going? @g-to-with,g-doko-e
一人で|ひとりで|alone; by oneself
一緒に|いっしょに|together
降りる|おりる|to get off
ホテル|hotel
次|つぎ|next
# Directions and nearby places @g-wo-route
道|みち|road; way
右|みぎ|right
左|ひだり|left
まっすぐ|straight ahead
曲がる|まがる|to turn
渡る|わたる|to cross
角|かど|corner
交差点|こうさてん|intersection
橋|はし|bridge
近く|ちかく|nearby; vicinity
近い|ちかい|near; close
遠い|とおい|far
# Let's go together @g-masenka,g-mashou
入口|いりぐち|entrance
出口|でぐち|exit
向こう|むこう|over there; the other side
外|そと|outside
中|なか|inside; middle
東|ひがし|east
西|にし|west
南|みなみ|south
北|きた|north
`,
4: `
# Numbers 1–10
一|いち|one
二|に|two
三|さん|three
四|よん|four (also し)
五|ご|five
六|ろく|six
七|なな|seven (also しち)
八|はち|eight
九|きゅう|nine (also く)
十|じゅう|ten
# Big numbers
百|ひゃく|hundred
千|せん|thousand
万|まん|ten thousand
ゼロ|zero
半|はん|half
番号|ばんごう|number (ID)
# Telling the time @g-ni-time
時間|じかん|time; hours
今|いま|now
〜時|じ|o'clock
〜分|ふん|minute(s)
何時|なんじ|what time
午前|ごぜん|a.m.; morning
午後|ごご|p.m.; afternoon
時計|とけい|clock; watch
# Parts of the day @g-masu-past
朝|あさ|morning
昼|ひる|noon; daytime
晩|ばん|evening
夜|よる|night
夕方|ゆうがた|early evening
今朝|けさ|this morning
今晩|こんばん|this evening; tonight
毎日|まいにち|every day
毎朝|まいあさ|every morning
毎晩|まいばん|every night
# Days of the week @g-kara-made
今日|きょう|today
明日|あした|tomorrow
昨日|きのう|yesterday
一昨日|おととい|the day before yesterday
明後日|あさって|the day after tomorrow
曜日|ようび|day of the week
月曜日|げつようび|Monday
火曜日|かようび|Tuesday
水曜日|すいようび|Wednesday
木曜日|もくようび|Thursday
金曜日|きんようび|Friday
土曜日|どようび|Saturday
日曜日|にちようび|Sunday
# Weeks, months, years
週|しゅう|week
今週|こんしゅう|this week
来週|らいしゅう|next week
先週|せんしゅう|last week
毎週|まいしゅう|every week
今月|こんげつ|this month
来月|らいげつ|next month
先月|せんげつ|last month
毎月|まいつき|every month
今年|ことし|this year
来年|らいねん|next year
去年|きょねん|last year
毎年|まいとし|every year
〜年|ねん|year (counter)
〜月|がつ|month (name of month)
〜か月|かげつ|months (duration)
# Dates
一日|ついたち|1st of the month
二日|ふつか|2nd of the month; two days
三日|みっか|3rd of the month; three days
四日|よっか|4th of the month; four days
五日|いつか|5th of the month; five days
六日|むいか|6th of the month; six days
七日|なのか|7th of the month; seven days
八日|ようか|8th of the month; eight days
九日|ここのか|9th of the month; nine days
十日|とおか|10th of the month; ten days
二十日|はつか|20th of the month; twenty days
一日|いちにち|one day; all day
誕生日|たんじょうび|birthday
# Daily routine @g-goro,g-freq
起きる|おきる|to get up; to wake up
寝る|ねる|to sleep; to go to bed
働く|はたらく|to work
勉強|べんきょう|study
休む|やすむ|to rest; to take time off
休み|やすみ|holiday; break; day off
始まる|はじまる|to begin
終わる|おわる|to end; to finish
いつも|always
よく|often; well
時々|ときどき|sometimes
たいてい|usually
あまり|not very (with negative)
全然|ぜんぜん|not at all (with negative)
早い|はやい|early
遅い|おそい|late; slow
後|あと|after; later
先|さき|ahead; earlier
`,
5: `
# Eating and drinking @g-wo
食べる|たべる|to eat
飲む|のむ|to drink
ご飯|ごはん|meal; cooked rice
朝ご飯|あさごはん|breakfast
昼ご飯|ひるごはん|lunch
晩ご飯|ばんごはん|dinner
食べ物|たべもの|food
飲み物|のみもの|drink; beverage
# Food @g-de-place
肉|にく|meat
魚|さかな|fish
野菜|やさい|vegetable
果物|くだもの|fruit
卵|たまご|egg
パン|bread
牛肉|ぎゅうにく|beef
豚肉|ぶたにく|pork
鶏肉|とりにく|chicken (meat)
お菓子|おかし|sweets; snacks
お弁当|おべんとう|boxed lunch
料理|りょうり|cooking; dish; cuisine
# Drinks and likes @g-ga-suki
水|みず|water
お茶|おちゃ|tea; green tea
紅茶|こうちゃ|black tea
コーヒー|coffee
牛乳|ぎゅうにゅう|milk
お酒|おさけ|alcohol; sake
ビール|beer
好き|すき|liked; favourite
嫌い|きらい|disliked
大好き|だいすき|really like; love
# Taste @g-tai,g-hoshii
美味しい|おいしい|delicious
まずい|bad-tasting
甘い|あまい|sweet
辛い|からい|spicy; salty
熱い|あつい|hot (to touch)
冷たい|つめたい|cold (to touch)
砂糖|さとう|sugar
塩|しお|salt
醤油|しょうゆ|soy sauce
バター|butter
# At the table @g-wo-kudasai,g-ni-shimasu
箸|はし|chopsticks
スプーン|spoon
フォーク|fork
ナイフ|knife
皿|さら|plate; dish
茶碗|ちゃわん|rice bowl
コップ|glass; cup
作る|つくる|to make; to cook
ください|please give me
欲しい|ほしい|want (a thing)
お腹|おなか|stomach; belly
空く|すく|to become empty (お腹が空く = get hungry)
いただきます|(said before eating)
ごちそうさまでした|thank you for the meal
`,
6: `
# Buying @g-ikura
買う|かう|to buy
売る|うる|to sell
お金|おかね|money
円|えん|yen
いくら|how much
高い|たかい|expensive; high; tall
安い|やすい|cheap
財布|さいふ|wallet
# Counting things @g-counters
一つ|ひとつ|one (thing)
二つ|ふたつ|two (things)
三つ|みっつ|three (things)
四つ|よっつ|four (things)
五つ|いつつ|five (things)
六つ|むっつ|six (things)
七つ|ななつ|seven (things)
八つ|やっつ|eight (things)
九つ|ここのつ|nine (things)
十|とお|ten (things)
いくつ|how many; how old
# Counters
一人|ひとり|one person
二人|ふたり|two people
〜人|にん|people (counter)
〜枚|まい|counter for flat things
〜本|ほん|counter for long things
〜冊|さつ|counter for books
〜匹|ひき|counter for small animals
〜台|だい|counter for machines and cars
〜階|かい|floor (counter)
〜個|こ|counter for small objects
# Quantities @g-to-ya
全部|ぜんぶ|all; everything
少し|すこし|a little; a few
ちょっと|a little; a moment
たくさん|many; a lot
多い|おおい|many; numerous
少ない|すくない|few; little
大きい|おおきい|big
小さい|ちいさい|small
# Clothes @g-adj-noun
服|ふく|clothes
洋服|ようふく|(Western) clothes
シャツ|shirt
セーター|sweater
コート|coat
ズボン|trousers
スカート|skirt
靴|くつ|shoes
靴下|くつした|socks
帽子|ぼうし|hat; cap
眼鏡|めがね|glasses
ネクタイ|necktie
傘|かさ|umbrella
# Wearing things
着る|きる|to wear (on the body)
履く|はく|to wear (shoes, trousers)
被る|かぶる|to wear (on the head)
掛ける|かける|to wear (glasses); to hang; to call
脱ぐ|ぬぐ|to take off (clothes)
# Colours and descriptions
色|いろ|colour
赤い|あかい|red
青い|あおい|blue
白い|しろい|white
黒い|くろい|black
黄色い|きいろい|yellow
茶色|ちゃいろ|brown
緑|みどり|green
長い|ながい|long
短い|みじかい|short
新しい|あたらしい|new
古い|ふるい|old (things)
# Lend and borrow
貸す|かす|to lend
借りる|かりる|to borrow
返す|かえす|to give back
渡す|わたす|to hand over
切手|きって|postage stamp
葉書|はがき|postcard
封筒|ふうとう|envelope
いらっしゃいませ|welcome (in shops)
`,
7: `
# My family
父|ちち|(my) father
母|はは|(my) mother
兄|あに|(my) older brother
姉|あね|(my) older sister
弟|おとうと|younger brother
妹|いもうと|younger sister
兄弟|きょうだい|siblings
両親|りょうしん|parents
# Someone else's family
お父さん|おとうさん|father (polite)
お母さん|おかあさん|mother (polite)
お兄さん|おにいさん|older brother (polite)
お姉さん|おねえさん|older sister (polite)
おじいさん|grandfather; old man
おばあさん|grandmother; old woman
おじさん|uncle; middle-aged man
おばさん|aunt; middle-aged woman
奥さん|おくさん|(someone's) wife
# People around us @g-wa-ga
大人|おとな|adult
男の子|おとこのこ|boy
女の子|おんなのこ|girl
皆さん|みなさん|everyone (polite)
みんな|everyone
〜歳|さい|years old
外国人|がいこくじん|foreigner
留学生|りゅうがくせい|international student
# Describing people @g-i-adj,g-na-adj
背|せ|height
若い|わかい|young
元気|げんき|healthy; energetic
太い|ふとい|thick; fat
細い|ほそい|thin; slender
綺麗|きれい|pretty; clean
結婚|けっこん|marriage
生まれる|うまれる|to be born
住む|すむ|to live (reside)
知る|しる|to know
# The body @g-kute
体|からだ|body
頭|あたま|head
顔|かお|face
目|め|eye
耳|みみ|ear
鼻|はな|nose
口|くち|mouth
歯|は|tooth
手|て|hand
足|あし|foot; leg
# Feeling unwell
病気|びょうき|illness; sick
薬|くすり|medicine
風邪|かぜ|a cold
痛い|いたい|painful; sore
医者|いしゃ|doctor
# Greetings
おはようございます|good morning
こんにちは|hello; good afternoon
こんばんは|good evening
さようなら|goodbye
お休みなさい|おやすみなさい|good night
ありがとうございます|thank you
すみません|excuse me; sorry
ごめんなさい|I'm sorry
お願いします|おねがいします|please
失礼します|しつれいします|excuse me (entering or leaving)
はい|yes
いいえ|no
もしもし|hello (on the phone)
どうも|thanks; indeed
`,
8: `
# Rooms @g-te-form
部屋|へや|room
台所|だいどころ|kitchen
お風呂|おふろ|bath
お手洗い|おてあらい|toilet; restroom
トイレ|toilet
玄関|げんかん|entrance hall
庭|にわ|garden
階段|かいだん|stairs
廊下|ろうか|corridor
アパート|apartment
# Doors and windows @g-tekudasai
窓|まど|window
戸|と|door (Japanese style)
ドア|door
門|もん|gate
開ける|あける|to open (something)
閉める|しめる|to close (something)
入る|はいる|to enter
出る|でる|to go out; to leave
# Furniture and appliances @g-temoii
テーブル|table
ベッド|bed
本棚|ほんだな|bookshelf
冷蔵庫|れいぞうこ|refrigerator
テレビ|television
ラジオ|radio
電話|でんわ|telephone
電気|でんき|electricity; light
ストーブ|heater
シャワー|shower
付ける|つける|to turn on
消す|けす|to turn off; to erase
# Things around the house @g-tewa
箱|はこ|box
鍵|かぎ|key
写真|しゃしん|photograph
カメラ|camera
新聞|しんぶん|newspaper
雑誌|ざっし|magazine
手紙|てがみ|letter
紙|かみ|paper
ペン|pen
ボールペン|ballpoint pen
荷物|にもつ|luggage; package
花瓶|かびん|vase
置く|おく|to put; to place
# Housework @g-naide
掃除|そうじ|cleaning
洗濯|せんたく|laundry
洗う|あらう|to wash
出す|だす|to take out; to send
石鹸|せっけん|soap
# Describing rooms
明るい|あかるい|bright
暗い|くらい|dark
広い|ひろい|spacious; wide
狭い|せまい|narrow; cramped
汚い|きたない|dirty
静か|しずか|quiet
賑やか|にぎやか|lively; busy
便利|べんり|convenient
建物|たてもの|building
`,
9: `
# Everyday actions @g-teiru
見る|みる|to see; to watch
聞く|きく|to listen; to ask
読む|よむ|to read
書く|かく|to write
話す|はなす|to speak
言う|いう|to say
する|to do
待つ|まつ|to wait
会う|あう|to meet
# More actions @g-tekara
持つ|もつ|to hold; to have
使う|つかう|to use
呼ぶ|よぶ|to call
立つ|たつ|to stand
座る|すわる|to sit
分かる|わかる|to understand
疲れる|つかれる|to get tired
撮る|とる|to take (a photo)
吸う|すう|to smoke; to breathe in
# Free time @g-tari
遊ぶ|あそぶ|to play; to hang out
泳ぐ|およぐ|to swim
走る|はしる|to run
歌う|うたう|to sing
歌|うた|song
映画|えいが|movie
音楽|おんがく|music
スポーツ|sports
ギター|guitar
弾く|ひく|to play (piano, guitar)
散歩|さんぽ|walk; stroll
パーティー|party
# Studying @g-maeni,g-atode
習う|ならう|to learn (from someone)
教える|おしえる|to teach; to tell
覚える|おぼえる|to memorise; to remember
忘れる|わすれる|to forget
練習|れんしゅう|practice
宿題|しゅくだい|homework
質問|しつもん|question
問題|もんだい|problem; question
テスト|test
作文|さくぶん|essay; composition
意味|いみ|meaning
言葉|ことば|word; language
# Languages @g-ni-iku
漢字|かんじ|kanji
平仮名|ひらがな|hiragana
片仮名|かたかな|katakana
英語|えいご|English (language)
日本語|にほんご|Japanese (language)
〜語|ご|language (suffix)
外国|がいこく|foreign country
生徒|せいと|pupil
# Work and plans @g-mou-mada
仕事|しごと|work; job
会社員|かいしゃいん|company employee
警官|けいかん|police officer
夏休み|なつやすみ|summer vacation
出かける|でかける|to go out
頼む|たのむ|to ask; to request
答える|こたえる|to answer
もう|already; (not) anymore
まだ|still; (not) yet
`,
10: `
# Weather @g-deshou
天気|てんき|weather
雨|あめ|rain
雪|ゆき|snow
風|かぜ|wind
晴れ|はれ|clear weather
曇り|くもり|cloudy weather
晴れる|はれる|to be sunny; to clear up
曇る|くもる|to become cloudy
降る|ふる|to fall (rain, snow)
吹く|ふく|to blow (wind)
# Temperature @g-naru
暑い|あつい|hot (weather)
寒い|さむい|cold (weather)
暖かい|あたたかい|warm
涼しい|すずしい|cool
# Seasons @g-toki
春|はる|spring
夏|なつ|summer
秋|あき|autumn
冬|ふゆ|winter
空|そら|sky
花|はな|flower
木|き|tree; wood
咲く|さく|to bloom
# Nature and animals @g-yori
山|やま|mountain
川|かわ|river
海|うみ|sea
池|いけ|pond
動物|どうぶつ|animal
犬|いぬ|dog
猫|ねこ|cat
鳥|とり|bird
鳴く|なく|to sing; to cry (animals)
# Travel @g-dochira,g-ichiban
旅行|りょこう|travel; trip
国|くに|country
町|まち|town
村|むら|village
地図|ちず|map
切符|きっぷ|ticket
大使館|たいしかん|embassy
交番|こうばん|police box
`,
11: `
# Good and bad @g-ga-but
いい|good
悪い|わるい|bad
面白い|おもしろい|interesting; funny
つまらない|boring
楽しい|たのしい|fun; enjoyable
難しい|むずかしい|difficult
易しい|やさしい|easy
# Busy and free @g-kara-because
忙しい|いそがしい|busy
暇|ひま|free (time)
大変|たいへん|tough; very
大丈夫|だいじょうぶ|all right; OK
上手|じょうず|skilful; good at
下手|へた|unskilful; bad at
嫌|いや|unpleasant; no thanks
# Qualities @g-adv
有名|ゆうめい|famous
丈夫|じょうぶ|sturdy; strong
立派|りっぱ|splendid
可愛い|かわいい|cute
重い|おもい|heavy
軽い|かるい|light (weight)
強い|つよい|strong
弱い|よわい|weak
厚い|あつい|thick
薄い|うすい|thin; weak (taste)
低い|ひくい|low; short (height)
丸い|まるい|round
危ない|あぶない|dangerous
速い|はやい|fast
# Degrees and frequency @g-dake
とても|very
もっと|more
一番|いちばん|number one; most
同じ|おなじ|same
色々|いろいろ|various
大切|たいせつ|important; precious
本当|ほんとう|truth; real
多分|たぶん|probably
すぐ|immediately
ゆっくり|slowly
また|again
ちょうど|exactly; just
初めて|はじめて|for the first time
大勢|おおぜい|many people
# Must, and how to @g-nakereba,g-kata
困る|こまる|to be troubled
違う|ちがう|to be different; to be wrong
要る|いる|to need
死ぬ|しぬ|to die
磨く|みがく|to brush; to polish
並ぶ|ならぶ|to line up
並べる|ならべる|to arrange (things)
押す|おす|to push
引く|ひく|to pull
締める|しめる|to tie; to fasten
貼る|はる|to stick; to paste
`,
12: `
# Connecting words @g-ne-yo
そして|and; and then
それから|after that; and then
でも|but; however
じゃあ|well then
から|from; because
まで|until; as far as
# This kind, that kind @g-qword-ka
こんな|this kind of
そんな|that kind of
あんな|that kind of (over there)
どんな|what kind of
こちら|this way; this person (polite)
そちら|that way (polite)
あちら|that way over there (polite)
どちら|which way; which one (polite)
どなた|who (polite)
いかが|how (polite)
# Nothing and nobody @g-qword-mo
自分|じぶん|oneself
他|ほか|other
〜たち|plural suffix (people)
〜屋|や|shop; seller (suffix)
〜側|がわ|side (suffix)
〜中|じゅう|throughout; all through
〜目|め|ordinal suffix (-th)
〜回|かい|times (counter)
〜度|ど|times; degrees
# Measurements @g-shika
メートル|metre
キロ|kilo
グラム|gram
ページ|page
〜番|ばん|number (in a sequence)
# Around town @g-plain
ポスト|postbox
エレベーター|elevator
ボタン|button
ニュース|news
プール|swimming pool
八百屋|やおや|greengrocer
本屋|ほんや|bookshop
`,
13: `
# Feeling sick @g-temiru
具合|ぐあい|condition; health
気分|きぶん|mood; feeling
熱|ねつ|fever; heat
怪我|けが|injury
注射|ちゅうしゃ|injection
入院|にゅういん|being hospitalised
退院|たいいん|leaving hospital
治る|なおる|to get better; to heal
看護師|かんごし|nurse
歯医者|はいしゃ|dentist
# Body parts @g-teshimau
腕|うで|arm
指|ゆび|finger
首|くび|neck
喉|のど|throat
髪|かみ|hair (on the head)
毛|け|hair; fur
背中|せなか|back (of the body)
胸|むね|chest
血|ち|blood
声|こえ|voice
# Staying healthy @g-teoku
運動|うんどう|exercise
痩せる|やせる|to lose weight
太る|ふとる|to gain weight
眠い|ねむい|sleepy
眠る|ねむる|to sleep
起こす|おこす|to wake (someone)
気をつける|きをつける|to be careful
倒れる|たおれる|to fall down; to collapse
# Body and mind @g-hou-ga-ii
心|こころ|heart; mind
力|ちから|strength; power
心配|しんぱい|worry
大事|だいじ|important; precious
危険|きけん|danger
安全|あんぜん|safety
無理|むり|impossible; overdoing it
柔らかい|やわらかい|soft
硬い|かたい|hard; stiff
# Too much, not needed @g-sugiru,g-nakutemoii
食事|しょくじ|meal
煙草|たばこ|cigarette
止める|やめる|to quit; to stop
十分|じゅうぶん|enough
片付ける|かたづける|to tidy up
用意|ようい|preparation
# Things left as they are @g-tearu
飾る|かざる|to decorate
開く|あく|to open (by itself)
閉まる|しまる|to close (by itself)
付く|つく|to be switched on; to be attached
消える|きえる|to go out; to disappear
汚れる|よごれる|to get dirty
`,
14: `
# At the office @g-plain-speech
会議|かいぎ|meeting
会議室|かいぎしつ|meeting room
事務所|じむしょ|office
社長|しゃちょう|company president
部長|ぶちょう|department head
課長|かちょう|section chief
受付|うけつけ|reception
係|かかり|person in charge
給料|きゅうりょう|salary
# Work verbs @g-to-omou
勤める|つとめる|to work for (a company)
通う|かよう|to commute; to attend
急ぐ|いそぐ|to hurry
遅れる|おくれる|to be late
間に合う|まにあう|to be in time
慣れる|なれる|to get used to
頑張る|がんばる|to do one's best
決める|きめる|to decide
調べる|しらべる|to look up; to investigate
# Planning @g-to-iu
計画|けいかく|plan
準備|じゅんび|preparation
説明|せつめい|explanation
相談|そうだん|consultation; advice
連絡|れんらく|contact; getting in touch
約束|やくそく|promise; appointment
予約|よやく|reservation
都合|つごう|convenience; circumstances
用事|ようじ|errand; things to do
# Reasons @g-noda,g-node
理由|りゆう|reason
原因|げんいん|cause
意見|いけん|opinion
必要|ひつよう|necessary
機会|きかい|opportunity
失敗|しっぱい|failure; mistake
続く|つづく|to continue (by itself)
続ける|つづける|to continue (something)
比べる|くらべる|to compare
# Society @g-ka-douka,g-noun-mod
社会|しゃかい|society
世界|せかい|world
経済|けいざい|economy
政治|せいじ|politics
工場|こうじょう|factory
技術|ぎじゅつ|technology; skill
産業|さんぎょう|industry
国際|こくさい|international
将来|しょうらい|future
法律|ほうりつ|law
規則|きそく|rule; regulation
戦争|せんそう|war
番組|ばんぐみ|(TV) programme
集める|あつめる|to collect
集まる|あつまる|to gather
`,
15: `
# Getting around @g-takoto
空港|くうこう|airport
港|みなと|harbour
船|ふね|ship; boat
特急|とっきゅう|limited express
急行|きゅうこう|express (train)
乗り換える|のりかえる|to change (trains)
運転|うんてん|driving
運転手|うんてんしゅ|driver
駐車場|ちゅうしゃじょう|car park
道路|どうろ|road
交通|こうつう|traffic; transport
事故|じこ|accident
# Arriving and staying @g-volitional
出発|しゅっぱつ|departure
着く|つく|to arrive
泊まる|とまる|to stay overnight
旅館|りょかん|Japanese inn
止まる|とまる|to stop
戻る|もどる|to go back; to return
寄る|よる|to drop by
通る|とおる|to pass through
途中|とちゅう|on the way
# Sightseeing @g-you-to-omou,g-tsumori
景色|けしき|scenery
見物|けんぶつ|sightseeing
お土産|おみやげ|souvenir
島|しま|island
見える|みえる|to be visible
聞こえる|きこえる|to be audible
写す|うつす|to copy; to photograph
楽しみ|たのしみ|looking forward to
# Plans and memories @g-yotei,g-nagara
予定|よてい|plan; schedule
経験|けいけん|experience
思い出す|おもいだす|to recall
引っ越す|ひっこす|to move house
飛ぶ|とぶ|to fly
故障|こしょう|breakdown
# Start and finish @g-hajimeru
始める|はじめる|to start (something)
最初|さいしょ|first; beginning
最後|さいご|last; end
急|きゅう|sudden; urgent
`,
16: `
# Interests @g-potential
趣味|しゅみ|hobby
興味|きょうみ|interest
小説|しょうせつ|novel
漫画|まんが|manga; comic
文学|ぶんがく|literature
文化|ぶんか|culture
歴史|れきし|history
美術館|びじゅつかん|art museum
# School subjects @g-koto-ga-dekiru
数学|すうがく|mathematics
科学|かがく|science
医学|いがく|medicine (field of study)
研究|けんきゅう|research
専門|せんもん|speciality; major
授業|じゅぎょう|class; lesson
講義|こうぎ|lecture
教育|きょういく|education
# Exams @g-you-ni-naru
試験|しけん|exam
試合|しあい|match; game
復習|ふくしゅう|review
予習|よしゅう|preparation (for class)
答え|こたえ|answer
点|てん|point; score
卒業|そつぎょう|graduation
入学|にゅうがく|entering school
高校|こうこう|high school
中学校|ちゅうがっこう|junior high school
小学校|しょうがっこう|elementary school
# Language skills @g-you-ni-suru,g-yasui
発音|はつおん|pronunciation
文法|ぶんぽう|grammar
字|じ|character; handwriting
翻訳|ほんやく|translation
生活|せいかつ|life; daily life
上がる|あがる|to rise; to go up
下がる|さがる|to go down
直す|なおす|to fix; to correct
# Sports and arts @g-koto-ni-suru
水泳|すいえい|swimming
柔道|じゅうどう|judo
釣り|つり|fishing
踊る|おどる|to dance
踊り|おどり|dance
生け花|いけばな|flower arranging
遊び|あそび|play; amusement
勝つ|かつ|to win
負ける|まける|to lose
`,
17: `
# Giving and receiving @g-ageru,g-kureru,g-morau
あげる|to give
くれる|to give (to me)
もらう|to receive
差し上げる|さしあげる|to give (humble)
いただく|to receive (humble)
くださる|to give to me (honorific)
やる|to give (to animals, plants); to do
贈り物|おくりもの|gift
プレゼント|present
# Celebrations @g-teageru
お祝い|おいわい|celebration; congratulatory gift
お礼|おれい|thanks; thank-you gift
祭り|まつり|festival
結婚式|けっこんしき|wedding
正月|しょうがつ|New Year
花見|はなみ|cherry-blossom viewing
招待|しょうたい|invitation
紹介|しょうかい|introduction
# People in my life @g-tekureru
彼|かれ|he; boyfriend
彼女|かのじょ|she; girlfriend
夫|おっと|husband
妻|つま|wife
主人|しゅじん|husband; master
息子|むすこ|son
娘|むすめ|daughter
祖父|そふ|grandfather
祖母|そぼ|grandmother
親|おや|parent
赤ちゃん|あかちゃん|baby
近所|きんじょ|neighbourhood
# Interactions @g-temorau
挨拶|あいさつ|greeting
喧嘩|けんか|quarrel; fight
謝る|あやまる|to apologise
褒める|ほめる|to praise
叱る|しかる|to scold
誘う|さそう|to invite
訪ねる|たずねる|to visit
迎える|むかえる|to welcome; to meet
送る|おくる|to send; to see off
別れる|わかれる|to part; to break up
# Emotions in action @g-itadakemasenka
笑う|わらう|to laugh; to smile
泣く|なく|to cry
喜ぶ|よろこぶ|to be glad
驚く|おどろく|to be surprised
怒る|おこる|to get angry
手伝う|てつだう|to help
`,
18: `
# Nature @g-tara
空気|くうき|air
森|もり|forest
林|はやし|woods
草|くさ|grass
葉|は|leaf
枝|えだ|branch
石|いし|stone
砂|すな|sand
湖|みずうみ|lake
坂|さか|slope; hill
# Sky and weather @g-ba
雲|くも|cloud
星|ほし|star
月|つき|moon
光る|ひかる|to shine
天気予報|てんきよほう|weather forecast
季節|きせつ|season
台風|たいふう|typhoon
冷える|ひえる|to get cold
濡れる|ぬれる|to get wet
乾く|かわく|to dry
# Living things @g-to-cond
虫|むし|insect
植える|うえる|to plant
育てる|そだてる|to raise; to bring up
動く|うごく|to move
# Town and country @g-nara
田舎|いなか|countryside; hometown
郊外|こうがい|suburbs
市|し|city
神社|じんじゃ|Shinto shrine
寺|てら|temple
建てる|たてる|to build
場合|ばあい|case; situation
# Accidents and disasters @g-noni,g-shi,g-temo
地震|じしん|earthquake
火事|かじ|fire (disaster)
壊れる|こわれる|to break (by itself)
壊す|こわす|to break (something)
割れる|われる|to crack; to break
落ちる|おちる|to fall
落とす|おとす|to drop
揺れる|ゆれる|to shake
逃げる|にげる|to run away
燃える|もえる|to burn
`,
19: `
# Happy and sad @g-sou-look
気持ち|きもち|feeling
嬉しい|うれしい|happy; glad
悲しい|かなしい|sad
寂しい|さびしい|lonely
恥ずかしい|はずかしい|embarrassed
残念|ざんねん|disappointing; too bad
安心|あんしん|relief
怖い|こわい|scary; afraid
# Impressions @g-sou-hear,g-garu
素晴らしい|すばらしい|wonderful
凄い|すごい|amazing
ひどい|terrible; cruel
美しい|うつくしい|beautiful
おかしい|strange; funny
正しい|ただしい|correct
珍しい|めずらしい|rare; unusual
# Personality @g-you-da
親切|しんせつ|kind
熱心|ねっしん|enthusiastic
真面目|まじめ|serious; diligent
丁寧|ていねい|polite; careful
失礼|しつれい|rude
適当|てきとう|suitable; half-hearted
優しい|やさしい|gentle; kind
# Judgements @g-rashii,g-kamo
特別|とくべつ|special
普通|ふつう|normal; usual
簡単|かんたん|simple; easy
自由|じゆう|freedom; free
確か|たしか|certain; if I remember correctly
変|へん|strange; odd
不便|ふべん|inconvenient
# Thinking @g-hazu
思う|おもう|to think
考える|かんがえる|to think about; to consider
似る|にる|to resemble
気がつく|きがつく|to notice
感じる|かんじる|to feel
`,
20: `
# Honorific verbs @g-sonkeigo
いらっしゃる|to come; to go; to be (honorific)
おっしゃる|to say (honorific)
召し上がる|めしあがる|to eat; to drink (honorific)
ご覧になる|ごらんになる|to see (honorific)
なさる|to do (honorific)
# Humble verbs @g-kenjougo
参る|まいる|to go; to come (humble)
申す|もうす|to say; to be called (humble)
いたす|to do (humble)
伺う|うかがう|to visit; to ask (humble)
拝見する|はいけんする|to see (humble)
おる|to be (humble)
存じる|ぞんじる|to know (humble)
# At the counter @g-passive
〜様|さま|Mr.; Ms. (very polite)
お客様|おきゃくさま|customer; guest
住所|じゅうしょ|address
申し込む|もうしこむ|to apply
払う|はらう|to pay
お釣り|おつり|change (money)
値段|ねだん|price
品物|しなもの|goods
売り場|うりば|sales floor; counter
レジ|cash register
# Service @g-causative
選ぶ|えらぶ|to choose
包む|つつむ|to wrap
取り替える|とりかえる|to exchange
足りる|たりる|to be enough
遠慮|えんりょ|holding back; restraint
注意|ちゅうい|caution; attention
禁煙|きんえん|no smoking
案内|あんない|guidance; showing around
# Rules and trouble @g-nasai,g-meirei
泥棒|どろぼう|thief
警察|けいさつ|police
盗む|ぬすむ|to steal
捕まえる|つかまえる|to catch
騒ぐ|さわぐ|to make noise
守る|まもる|to protect; to keep (a rule)
踏む|ふむ|to step on
触る|さわる|to touch
`,
21: `
# Adverbs I @g-tame
例えば|たとえば|for example
特に|とくに|especially
必ず|かならず|without fail
きっと|surely
是非|ぜひ|by all means
ほとんど|almost; hardly
大体|だいたい|mostly; roughly
# Adverbs II @g-you-ni
随分|ずいぶん|quite; considerably
なかなか|quite; (not) easily
やっと|finally; at last
とうとう|finally; in the end
急に|きゅうに|suddenly
たまに|occasionally
一生懸命|いっしょうけんめい|with all one's effort
# Conjunctions @g-bakari
だから|so; therefore
それで|and so
それに|moreover
しかし|however
または|or
すると|thereupon; then
ところで|by the way
# Limits and ranges @g-tokoro
以上|いじょう|or more; above
以下|いか|or less; below
以内|いない|within
以外|いがい|except
内|うち|inside; while
間|あいだ|between; during
最近|さいきん|recently
この間|このあいだ|the other day
`
};
