/*
 * Kanji mnemonics, Heisig/WaniKani style: break the kanji into named parts, then tell a
 * short story that uses those part names and ends on the meaning.
 * Format: kanji|emoji|parts|story
 *   parts: "口 mouth + 儿 legs" (glyph, space, keyword), or "pictograph: what it was drawn from"
 *   story: *part keyword* and **meaning** are highlighted on the card
 * The same part always gets the same keyword, so parts become familiar building blocks.
 */
window.KANJI_MNEMO_SRC = `
一|1️⃣|pictograph: one finger laid flat|Hold *one finger* out sideways: a single stroke is **one**.
二|2️⃣|pictograph: two fingers laid flat|*Two fingers* laid flat, one above the other: **two**.
三|3️⃣|pictograph: three fingers laid flat|*Three fingers* stacked flat, the middle one shortest: **three**.
四|4️⃣|囗 box + 儿 legs|A *box* with a pair of *legs* kicking inside. A box has four walls and four corners: **four**.
五|🖐️|pictograph: a 5 squashed into a box|A *5* squashed flat: a lid on top, a stick down, and a belly curling round the bottom. Count the fingers on one hand: **five**.
六|6️⃣|亠 top hat + 八 eight|A man in a *top hat* with his legs spread like *eight* (八), doing **six** jumping jacks.
七|7️⃣|pictograph: an upside-down 7|Flip a *7* upside down and back to front, then cross it: **seven**.
八|8️⃣|pictograph: two slopes parting|Two slopes spreading apart like a wide mountain. Hachikō (hachi) the faithful dog waits at its foot: **eight**.
九|9️⃣|丿 arm + 乙 hook|An *arm* bent into a *hook*, reaching for ten but stopping one short: **nine**.
十|🔟|pictograph: a cross|A plus sign, or a Roman *X* turned on its side: **ten**.
百|💯|一 one + 白 white|Score *one* (一) perfect test on a *white* (白) sheet: a **hundred**.
千|🧮|丿 flourish + 十 ten|*Ten* (十) with a *flourish* on top: ten, dressed up and multiplied into a **thousand**.
万|💴|一 one + 𠃌 hook + 丿 sweep|Sign a big cheque: *one* line, a *hook*, a *sweep*. That's **ten thousand** yen.
円|🪙|冂 till + 丨 coin slot + 一 bar|A cash *till* (冂) with a *coin slot* in the middle: **yen** coins drop in. Coins are round: **circle**.
日|☀️|pictograph: the sun|The *sun*, drawn as a box with a line across its middle. The **sun** rises once each **day**.
月|🌙|pictograph: a crescent moon|A *crescent moon* with two wisps of cloud across it. One full turn of the **moon** is a **month**.
火|🔥|pictograph: flames with two sparks|A *campfire*: flames in the middle and two *sparks* jumping off either side: **fire**.
水|💧|pictograph: a stream with splashes|A *stream* down the middle with *splashes* flying off left and right: **water**.
木|🌳|pictograph: a tree with roots|A trunk, *branches* across, and two *roots* spreading down: a **tree**, and its **wood**.
金|💰|𠆢 roof + 王 king + 丷 nuggets|Under a *roof* (𠆢), a *king* (王) guards two gleaming *nuggets*: **gold**, **money**.
土|🪴|十 stick + 一 ground|A *stick* (十) planted in the *ground* (一) marking a mound: **soil**, **earth**.
年|📅|pictograph: a farmer carrying grain|A *farmer* bent under a heavy sheaf of rice. There is one harvest each **year**.
時|⏰|日 sun + 寺 temple|As the *sun* (日) moves over the *temple* (寺), the monks ring the bell every **hour**: **time**.
分|✂️|八 split + 刀 sword|A *sword* (刀) comes down and the thing *splits* (八) into **parts**. Cut an hour into parts: **minutes**. Break a problem into parts and you **understand** (分かる).
半|🌗|丷 split + 牛 cow|The butcher *splits* (丷) a *cow* (牛) straight down the middle: **half**.
今|⏳|𠆢 roof + ㇇ clock hand|Under the *roof* (𠆢), a single *clock hand* ticks: the moment is **now**.
何|❓|亻 person + 可 can|A *person* (亻) says "I *can* (可) do it!" Do **what**?
毎|🔁|𠂉 hat + 母 mother|*Mother* (母) puts on her *hat* and walks to the market **every** single day.
午|🕛|牛 cow, minus its horn|A *cow* (牛) whose *horn* has melted off in the heat: it's **noon**, the hottest hour.
前|⏩|丷 horns + 一 + 月 moon + 刂 knife|A *horned* scout holds the *moon* (月) up as a lantern and slashes a path with a *knife* (刂), out **in front**, going **before** the others.
後|🔙|彳 going person + 幺 thread + 夂 slow feet|A *going person* (彳) dragging a *thread* (幺) on *slow feet* (夂) lags **behind** and arrives **after** everyone.
先|🥇|⺧ cow + 儿 legs|A *cow* (⺧) sprinting on *legs* (儿), way **ahead** of the herd: it got there **first**.
生|🌱|pictograph: a sprout from the earth|A *sprout* pushing up through the *earth* (土) with a leaf on each side: **life**, being **born**.
学|🎓|⺍ sparkles + 冖 roof + 子 child|A *child* (子) under the school *roof* (冖), ideas *sparkling* (⺍) above their head: **study**.
校|🏫|木 tree + 交 mix|Children *mix* (交) under a big *tree* (木): an outdoor **school**.
人|🧍|pictograph: two striding legs|Two *legs* striding along: a **person**.
男|👨|田 rice field + 力 power|*Power* (力) in the *rice field* (田): the **man** doing the heavy farm work.
女|👩|pictograph: a kneeling woman|A *woman* kneeling gracefully, arms crossed in front: **woman**.
子|👶|pictograph: a swaddled baby|A *baby* wrapped tight in a blanket, only its arms waving out: **child**.
父|👨|八 hands + 乂 crossed axes|Two *hands* (八) above a pair of *crossed axes* (乂): the tools of **father**.
母|🤱|女 woman + 丶丶 two dots|A *woman* (女) with *two dots* for breasts, feeding her baby: **mother**.
友|🤝|𠂇 hand + 又 another hand|One *hand* (𠂇) grabs *another hand* (又): a handshake between **friends**.
名|📛|夕 evening + 口 mouth|In the *evening* (夕) dark nobody can see you, so your *mouth* (口) calls out your **name**.
大|🙆|一 arms + 人 person|A *person* (人) stretching their *arms* (一) as wide as they can: "this **big**!"
小|🤏|亅 hook + 八 two drops|A tiny *hook* (亅) with *two drops* beside it: everything here is **small**.
中|🎯|口 box + 丨 arrow|An *arrow* (丨) right through the *box* (口): dead in the **middle**, **inside**.
上|⬆️|pictograph: a mark above a line|A post standing on the *ground line*, pointing **up**: **above**.
下|⬇️|pictograph: a mark below a line|A post hanging under the *ceiling line*, pointing **down**: **below**.
左|⬅️|𠂇 hand + 工 craft|The *hand* (𠂇) steadying the *craft* tool (工) while the other hand works: your **left**.
右|➡️|𠂇 hand + 口 mouth|The *hand* (𠂇) that brings food to your *mouth* (口): your **right** hand.
外|🌃|夕 evening + 卜 fortune-teller|In the *evening* (夕), the *fortune-teller* (卜) sets up her stall **outside**.
入|🚪|pictograph: a person ducking in|Like 人 with the long stroke on the other side: a *person* leaning forward to duck **in**: **enter**.
出|🏃|山 mountain + 山 mountain|A *mountain* (山) on a *mountain* (山): a sprout pushing **out** of the ground again and again. **Go out**, **exit**.
山|⛰️|pictograph: three peaks|Three *peaks*, the middle one tallest: **mountain**.
川|🏞️|pictograph: three streams|Three *streams* flowing down side by side: **river**.
天|🌌|一 one + 大 big|Above the *big* (大) person stretching up, there is still *one* (一) more layer: the **sky**, **heaven**.
気|💨|气 steam + 㐅 rice|*Steam* (气) rising off a pot of *rice* (㐅): the rice gives off **air**, **spirit**, energy.
雨|🌧️|一 sky + 冂 window + ⺀ raindrops|Look out of the *window* (冂) under the *sky* (一): four *raindrops* streak the glass: **rain**.
花|🌸|艹 grass + 化 change|*Grass* (艹) that *changes* (化) into something beautiful: a **flower**.
東|🌅|木 tree + 日 sun|The *sun* (日) rising behind a *tree* (木): the **east**, where the day begins.
西|🌇|pictograph: a bird in its nest|A *bird* settling into its *nest* as the sun goes down in the **west**.
南|🧭|十 flag + 冂 tent + 丷 + 干 dry|A *tent* (冂) pitched on *dry* (干), sun-baked ground, a *flag* (十) on top: a hot camp down in the **south**.
北|🧊|two people back to back|Two *people* sitting back to back, turning away from the icy wind of the **north**.
口|👄|pictograph: an open mouth|An open *mouth*, drawn square: **mouth**.
目|👁️|pictograph: an eye stood upright|An *eye* turned upright: the outline, with two lines for the pupil: **eye**.
耳|👂|pictograph: an ear|An *ear*: the folds inside and the lobe sticking out at the bottom right: **ear**.
手|✋|pictograph: a hand|A *hand*: three lines for fingers, and the long curved stroke is the arm: **hand**.
足|🦶|口 kneecap + 止 footprint|A *kneecap* (口) on top of a *footprint* (止) planted on the ground: **leg**, **foot**.
長|🧔|pictograph: an elder with long hair|An elder with *long hair* streaming down to his feet: **long**. The oldest is the **chief**.
白|⚪|丿 ray + 日 sun|One *ray* (丿) of light from the *sun* (日): pure, bright **white**.
高|🗼|亠 roof + 口 window + 冂 frame + 口 door|A tower drawn floor by floor: *roof* (亠), *window* (口), *frame* (冂), *door* (口). **Tall**, and towers are **expensive**.
安|🏠|宀 roof + 女 woman|A *woman* (女) safe under her own *roof* (宀): **peaceful**. Staying home is **cheap**.
新|✨|立 stand + 木 tree + 斤 axe|*Stand* (立) by a *tree* (木) and swing the *axe* (斤): freshly cut wood is **new**.
古|🏺|十 ten + 口 mouth|A tale passed through *ten* (十) *mouths* (口), ten generations: **old**.
多|🍡|夕 evening + 夕 evening|*Evening* (夕) on top of *evening* (夕): night after night, **many** of them.
少|🤏|小 small + 丿 slash|Something already *small* (小) with a *slash* (丿) cutting even more away: **few**, **a little**.
行|🚶|彳 + 亍 a crossroads|Look at the whole shape: two streets *crossing*, seen from above. Pick one and **go**.
来|🛬|pictograph: a stalk of wheat|A stalk of *wheat* (木 with two ears on top). Grain was a gift that **came** from heaven: **come**.
帰|🏡|刂 handle + ⺕ broom + 冖 cover + 巾 cloth|Grab the *broom* (⺕) by its *handle* (刂) and wipe with a *cloth* (巾), the house is clean, ready for you to **return** home.
見|👀|目 eye + 儿 legs|A giant *eye* (目) on little *legs* (儿), walking around to **see** everything.
聞|👂|門 gate + 耳 ear|Press your *ear* (耳) to the *gate* (門) to **hear** what's going on inside, then **ask** about it.
読|📖|言 say + 売 sell|The stallholder *says* (言) out loud everything they *sell* (売), **reading** from a list.
書|✍️|聿 brush + 日 sun|A hand holding a *brush* (聿) over a *sunny* (日) page: **write**.
話|💬|言 say + 舌 tongue|*Saying* (言) words with your *tongue* (舌): **talk**.
言|🗣️|亠 + 二 sound lines + 口 mouth|Lines of sound streaming out of a *mouth* (口): **say**, **words**.
語|🈴|言 say + 五 five + 口 mouth|*Say* (言) it with *five* (五) *mouths* (口): a whole people speaking their **language**.
食|🍚|𠆢 lid + 良 good|Lift the *lid* (𠆢) off a bowl of something *good* (良): time to **eat**.
飲|🥤|飠 food + 欠 yawn|Next to the *food* (飠), a wide-open *yawning* mouth (欠) gulps it down: **drink**.
買|🛒|罒 net + 貝 shell money|Throw a *net* (罒) over the goods and pay with *shell money* (貝): **buy**.
休|😴|亻 person + 木 tree|A *person* (亻) leaning against a *tree* (木): **rest**.
立|🧍|pictograph: a person standing on the ground|A *person* with arms out, feet planted on the *ground* line: **stand**.
本|📕|木 tree + 一 mark|A *tree* (木) with a *mark* at its root: the **origin**. Paper comes from trees: **book**.
車|🚗|pictograph: a cart seen from above|A *cart* seen from above: the box in the middle, the axle through it, wheels at each end: **car**.
電|⚡|雨 rain + 申 lightning|*Rain* (雨) clouds with a *lightning bolt* (申) zigzagging out of them: **electricity**.
駅|🚉|馬 horse + 尺 measure|Ride your *horse* (馬) a *measured* (尺) distance, then stop to change horses at the **station**.
店|🏪|广 shelter + 占 fortune-teller|A *fortune-teller* (占) sets up under a *shelter* (广) and charges for readings: a **shop**.
道|🛣️|辶 road + 首 head|Follow your *head* (首) down the *road* (辶): the **road**, the **way**.
社|⛩️|礻 altar + 土 earth|An *altar* (礻) on sacred *earth* (土): a **shrine**. People gather round it, like a **company**.
会|👥|𠆢 roof + 云 cloud|Under one *roof* (𠆢), everyone's chatter rises like a *cloud* (云): a **meeting**.
国|🗾|囗 border + 玉 jewel|A *jewel* (玉) guarded inside a *border* (囗): the treasure of the **country**.
空|☁️|穴 hole + 工 craft|Use a *craft* tool (工) to dig a *hole* (穴): now it's **empty**, and through it you can see the **sky**.
間|↔️|門 gate + 日 sun|*Sunlight* (日) shining through the gap in the *gate* (門): **between**, an **interval**.
週|📆|辶 road + 周 around|Walk *around* (周) the *road* (辶) once, all seven days: a **week**.
私|🙋|禾 grain + 厶 elbow|My *grain* (禾), guarded by my own *elbow* (厶): it's mine. **I**, **private**.
悪|😈|亜 second-rate + 心 heart|A *second-rate* (亜) *heart* (心): **bad**.
暗|🌑|日 sun + 音 sound|The *sun* (日) has gone; only *sounds* (音) are left in the **dark**.
医|🩺|匚 box + 矢 arrow|A *box* (匚) for the *arrow* (矢) the doctor pulled out of you: **doctor**, **medicine**.
意|💭|音 sound + 心 heart|The *sound* (音) of your *heart* (心): what you truly **mean**, your **mind**.
以|⚖️|𠂊 plough + 丶 + 人 person|A *person* (人) pushing a *plough* (𠂊): they work **by means of** a tool.
引|🏹|弓 bow + 丨 string|Draw back the *string* (丨) of the *bow* (弓): **pull**.
院|🏥|阝 hill + 完 complete|A *complete* (完) walled compound up on a *hill* (阝): an **institution**, like a hospital.
員|🧑‍💼|口 mouth + 貝 shell money|A *mouth* (口) that gets paid *money* (貝) to talk to customers: a staff **member**.
運|🚚|辶 road + 軍 army|An *army* (軍) hauling its supplies along the *road* (辶): **carry**. Getting through safely takes **luck**.
英|🇬🇧|艹 grass + 央 centre|The finest *grass* (艹) grows in the very *centre* (央) of the lawn: an **excellent**, **English** garden.
映|🎬|日 sun + 央 centre|*Light* (日) hitting the *centre* (央) of the screen: **reflect**, **project** a film.
遠|🔭|辶 road + 袁 long robe|Shuffling down the *road* (辶) in a *long robe* (袁), tripping every step: everywhere feels **far**.
屋|🏘️|尸 lying body + 至 arrive|*Arrive* (至) and *lie down* (尸) under a roof: a **house**, a **shop**.
音|🎵|立 stand + 日 sun|*Stand* (立) up at *sunrise* (日) and listen to the morning **sounds**.
歌|🎤|可 can + 可 can + 欠 yawn|"I *can* (可), I *can* (可)!" sung with a wide-open *yawning* mouth (欠): a **song**.
夏|🏖️|頁 head + 夂 slow feet|A sweaty *head* (頁) on *slow*, dragging *feet* (夂): **summer** heat.
家|🏠|宀 roof + 豕 pig|A *pig* (豕) under the *roof* (宀): on old farms the pig lived in the **house**.
画|🖼️|一 + 田 rice field + 凵 frame|A *rice field* (田) painted inside a *frame* (凵): a **picture**.
海|🌊|氵 water + 毎 every|*Water* (氵) *every* (毎)where you look: the **sea**.
界|🌍|田 rice field + 介 between|*Fields* (田) with borders running *between* (介) them: the **world**, divided up.
開|🔓|門 gate + 开 two hands|*Two hands* (开) lift the bar off the *gate* (門): **open**.
楽|🎶|白 white + 丷 + 木 tree|A *white* (白) drum hung on a *wooden* (木) stand with ribbons: **music**, **fun**, **comfort**.
館|🏛️|飠 food + 官 official|*Food* (飠) served to visiting *officials* (官): a grand hall, a **large building**.
漢|🀄|氵 water + 𦰩 Han|The *water* (氵) of the Han river, home of the Han people: **China**, as in 漢字 (Chinese characters).
寒|🥶|宀 roof + 井 straw + ⺀ ice|Under the *roof* (宀) you pile up *straw* (井) to keep warm, but there's still *ice* (⺀) on the floor: **cold**.
顔|🙂|彦 handsome + 頁 head|A *handsome* (彦) *head* (頁): the **face**.
起|⏰|走 run + 己 self|The alarm rings and you *run* (走) out of bed by your*self* (己): **get up**.
究|🔬|穴 hole + 九 nine|Dig *nine* (九) *holes* (穴) to get to the bottom of it: **research**.
急|🏃‍♂️|⺈ person + ⺕ hand + 心 heart|A *person* (⺈) presses a *hand* (⺕) to their pounding *heart* (心): **hurry**!
牛|🐂|pictograph: a cow's head with a horn|A *cow*'s face with one *horn* poking up: **cow**.
去|👋|土 earth + 厶 elbow|*Elbow* (厶) your way off this patch of *earth* (土) and **leave**. Now it's the **past**.
強|💪|弓 bow + 厶 + 虫 insect|A *bow* (弓) strung with *insect* (虫) silk: tiny but very **strong**.
教|👩‍🏫|耂 old + 子 child + 攵 tap|An *old* (耂) teacher with a *child* (子), *tapping* (攵) the board with a pointer: **teach**.
京|🏯|亠 + 口 palace + 小 small|A tall *palace* (亠口) on a *small* (小) hill: the **capital**.
業|🏭|pictograph: a rack of tools|A crowded rack of *tools* and instruments, everyone hard at work: **business**.
近|📍|辶 road + 斤 axe|The *axe* (斤) is lying right by the *road* (辶): grab it, it's **near**.
銀|🥈|金 gold + 艮 stubborn|A *gold* (金) that *stubbornly* (艮) stays pale: **silver**.
計|📏|言 say + 十 ten|*Say* (言) the numbers up to *ten* (十): **measure**, count.
兄|👦|口 mouth + 儿 legs|A big *mouth* (口) on *legs* (儿), giving orders: the bossy **older brother**.
軽|🪶|車 car + 又 hand + 土 earth|A *car* (車) so **light** that one *hand* (又) lifts it off the *ground* (土).
犬|🐕|大 big + 丶 ear|A *big* (大) animal with one floppy *ear* (丶): **dog**.
研|💎|石 stone + 开 two hands|*Two hands* (开) rub a *stone* (石) smooth: **polish**. Polish your knowledge: **study**.
建|🏗️|廴 long stride + 聿 brush|A *brush* (聿) sketches the plans, then *long strides* (廴) pace out the site: **build**.
験|📝|馬 horse + 㑒 everyone|*Everyone* (㑒) lines up to *test* ride the new *horse* (馬): **test**.
元|🔰|二 two + 儿 legs|*Two* (二) lines on *legs* (儿): taking the first steps, the **origin**.
工|🔧|pictograph: a carpenter's I-beam|A carpenter's *I-beam*: **craft**, construction.
広|🏟️|广 shelter + 厶 elbow|Under this *shelter* (广) there's room to stretch your *elbows* (厶): **wide**.
考|🤔|耂 old + 丂 hook|An *old* (耂) person, bent like a *hook* (丂), stroking their beard to **think**.
光|💡|⺌ rays + 兀 legs|*Rays* (⺌) shining above a person on *legs* (兀) carrying a torch: **light**.
好|💕|女 woman + 子 child|A *woman* (女) holding her *child* (子): what she **likes** most.
合|🧩|𠆢 lid + 一 + 口 mouth|A *lid* (𠆢) that sits exactly on the *mouth* (口) of the jar: **fit**, **match**.
黒|⚫|里 village + 灬 fire|A *village* (里) above the *fires* (灬): everything covered in soot. **Black**.
菜|🥬|艹 grass + 采 pick|*Greens* (艹) you *pick* (采) to eat: **vegetables**.
作|🛠️|亻 person + 乍 saw|A *person* (亻) working a *saw* (乍): **make**.
産|🏭|立 stand + 厂 cliff + 生 life|*Standing* (立) under a *cliff* (厂), new *life* (生) is born: **produce**, **production**.
紙|📄|糸 thread + 氏 family|*Threads* (糸) of fibre pressed into sheets for the *family* (氏) records: **paper**.
思|💭|田 brain + 心 heart|Your *brain* (田) sitting on top of your *heart* (心): **think**.
姉|👩‍🦰|女 woman + 市 market|The *woman* (女) old enough to go to the *market* (市) alone: your **older sister**.
止|🛑|pictograph: a footprint|A *footprint* planted firmly: **stop**.
仕|🙇|亻 person + 士 samurai|A *person* (亻) bowing to a *samurai* (士): **serve**, **do** a job.
死|💀|歹 bones + 匕 fallen person|*Bones* (歹) next to a *fallen person* (匕): **death**.
使|📲|亻 person + 吏 official|A *person* (亻) the *official* (吏) sends on errands: **use**.
始|🏁|女 woman + 台 platform|A *woman* (女) steps onto the *platform* (台) and fires the starting gun: **begin**.
試|🧪|言 say + 式 ceremony|*Say* (言) your lines at the *ceremony* (式) rehearsal: **try**, **test**.
字|🔤|宀 roof + 子 child|A *child* (子) under the school *roof* (宀), learning **characters**.
自|👃|pictograph: a nose|A *nose*. In Japan you point at your nose to say "me": **self**.
事|📋|一 + 口 + ⺕ hand + 亅 hook|A *hand* (⺕) hangs the job list on a *hook* (亅) and ticks it off: a **thing**, a **matter** to do.
持|🫴|扌 hand + 寺 temple|A *hand* (扌) **holding** incense at the *temple* (寺).
室|🛏️|宀 roof + 至 arrive|*Arrive* (至) under the *roof* (宀) and go to your **room**.
質|❔|斤 axe + 斤 axe + 貝 shell money|Two *axes* (斤斤) weighed against *money* (貝): checking the **quality**, asking **questions**.
写|📷|冖 cover + 与 give|Duck under the old camera's *cover* (冖) and *give* (与) a smile: **photograph**, **copy**.
者|🧑|耂 old + 日 sun|An *old* (耂) man sitting in the *sun* (日): some**one**, a **person**.
借|🤲|亻 person + 昔 long ago|The *person* (亻) who **borrowed** from you *long ago* (昔) and never gave it back.
弱|🥀|弓 bow + 弓 bow|Two *bows* (弓) with drooping *feathers* (冫): limp and **weak**.
首|🦒|丷 hair + 自 nose|*Hair* (丷) on top, a *nose* (自) below: the whole head, sitting on its **neck**.
主|👑|丶 drop + 王 king|A *drop* (丶) of holy oil on the *king* (王): the **master**, the **main** one.
秋|🍂|禾 grain + 火 fire|*Grain* (禾) turned the colour of *fire* (火): **autumn**.
集|🐦|隹 bird + 木 tree|*Birds* (隹) flocking onto a *tree* (木): **gather**.
習|🪽|羽 wings + 白 white|A young bird flaps its *wings* (羽) again and again until the feathers turn *white* (白): **learn** by practice.
終|🔚|糸 thread + 冬 winter|The *thread* (糸) of the year runs out in *winter* (冬): **end**.
住|🏠|亻 person + 主 master|A *person* (亻) who is *master* (主) of the house: **live** there.
重|🏋️|千 thousand + 里 village|*A thousand* (千) sacks from the *village* (里): **heavy**.
春|🌸|三 three + 人 person + 日 sun|*Three* (三) *people* (人) lying in the *sun* (日): **spring**.
所|📍|戸 door + 斤 axe|Chop a notch in the *door* (戸) with an *axe* (斤) to mark your **place**.
暑|🥵|日 sun + 者 someone|The *sun* (日) beating down on *someone* (者): **hot** weather.
場|🏟️|土 earth + 昜 sunrise|*Earth* (土) where the *sun rises* (昜) over the crowd: the **place**, the venue.
乗|🚌|pictograph: a person on top of a tree|A *person* climbing on top of a *tree* (木) to **ride** it like a horse.
色|🎨|⺈ person + 巴 snake|A *person* (⺈) bending over a *snake* (巴) with shining scales: **colour**.
森|🌲|木 tree + 木 tree + 木 tree|*Trees* (木) piled on *trees*: a **forest**.
心|❤️|pictograph: a heart|A *heart* with three drops of blood around it: **heart**.
親|👪|立 stand + 木 tree + 見 see|*Standing* (立) on a *tree* (木) to *see* (見) the kids coming home: **parents**.
真|✅|十 ten + 目 eye + 一八 table|*Ten* (十) *eyes* (目) round a *table* (一八) all agree: it's **true**.
図|🗺️|囗 frame + ⺍ lines|A *frame* (囗) with *lines* drawn inside: a **map**, a **drawing**.
青|🔵|龶 sprout + 月 moon|A young *sprout* (龶) under the *moon* (月): fresh green-**blue**.
正|✔️|一 line + 止 stop|*Stop* (止) right at the *line* (一): exactly **correct**.
世|🌐|pictograph: three tens joined|*Three tens* joined together: thirty years, one **generation** of the **world**.
声|📢|士 samurai + 尸 bell|A *samurai* (士) shouting over the temple *bell* (尸): **voice**.
夕|🌆|pictograph: a moon at dusk|A *moon* (月) with one line missing, half-risen at dusk: **evening**.
赤|🔴|土 earth + 灬 fire|*Earth* (土) over a *fire* (灬): glowing **red**.
切|✂️|七 seven + 刀 sword|*Seven* (七) swipes of the *sword* (刀): **cut**.
説|🧑‍🏫|言 say + 兑 little brother|*Say* (言) it again, slowly, to your *little brother* (兑): **explain**.
洗|🧼|氵 water + 先 first|*Water* (氵) *first* (先), before anything else: **wash** your hands.
早|🌄|日 sun + 十 sprout|The *sun* (日) just above the *sprout* (十): **early** morning.
走|🏃|土 earth + 龰 feet|*Feet* (龰) kicking up *dirt* (土): **run**.
送|📦|辶 road + 关 parcel|A *parcel* (关) heading off down the *road* (辶): **send**.
族|👨‍👩‍👧‍👦|方 + 𠂉 flag + 矢 arrow|Under one *flag* (方𠂉), *arrows* (矢) at the ready: the **tribe**, the **family**.
村|🏘️|木 tree + 寸 measure|*Trees* (木) planted a *measure* (寸) apart around the houses: a **village**.
体|🧘|亻 person + 本 origin|A *person* (亻) and where they all *originate* (本): the **body**.
待|⌛|彳 going person + 寺 temple|*Going* (彳) to the *temple* (寺) and **waiting** in the queue.
貸|💸|代 replace + 貝 shell money|Hand over *money* (貝) to be *replaced* (代) later: **lend**.
台|🗼|厶 elbow + 口 box|Rest your *elbow* (厶) on the *box* (口): a **stand**, also the counter for machines.
代|🔄|亻 person + 弋 stake|A *person* (亻) takes over the guard *stake* (弋): **replace**. Each takeover is a new **generation**, and you pay a **fee**.
題|🏷️|是 correct + 頁 head|The *correct* (是) *head*line (頁): the **topic**.
短|📏|矢 arrow + 豆 bean|An *arrow* (矢) only as long as a *bean* (豆): **short**.
知|🧠|矢 arrow + 口 mouth|The answer shoots from your *mouth* (口) like an *arrow* (矢): you **know** it.
地|🌏|土 earth + 也 snake|*Earth* (土) where a *snake* (也) slithers: the **ground**.
池|🦆|氵 water + 也 snake|*Water* (氵) where a *snake* (也) swims: a **pond**.
茶|🍵|艹 leaves + 人 person + 木 tree|*Leaves* (艹) a *person* (人) picks from a *tree* (木): **tea**.
着|👘|⺶ sheep + 目 eye|*Sheep* (⺶) wool, right before your *eyes* (目): **wear** it, and **arrive** in style.
昼|🌞|尺 measure + 旦 sunrise|*Measure* (尺) how far the sun has climbed since *sunrise* (旦): **noon**.
注|🫗|氵 water + 主 master|*Water* (氵) poured for the *master* (主): **pour** carefully, pay **attention**.
町|🏙️|田 rice field + 丁 street|*Fields* (田) cut by a *street* (丁): a **town**.
鳥|🐦|pictograph: a bird|A *bird*: eye, wings, and four claws (灬): **bird**.
朝|🌅|十日十 sun in grass + 月 moon|The *sun* (日) rising through the *grass* (十十) while the *moon* (月) is still out: **morning**.
通|🚇|辶 road + 甬 tube|A *tube* (甬) running under the *road* (辶): **pass** through, **commute**.
低|📉|亻 person + 氐 bottom|A *person* (亻) crouching at the *bottom* (氐): **low**.
弟|👦|丷 horns + 弓 bow + 丨 stick|Little *horns* (丷) poking up over dad's *bow* (弓): the mischievous **younger brother**.
転|🔄|車 car + 云 cloud|A *car* (車) spinning in a *cloud* (云) of dust: **roll**, **turn**.
田|🌾|pictograph: a field in four plots|A *rice field* seen from above, split into four plots: **rice field**.
都|🏙️|者 someone + 阝 village|*Someone* (者) from every *village* (阝) moves to the **capital**.
度|🌡️|广 shelter + 廿 twenty + 又 hand|Under the *shelter* (广), a *hand* (又) counts up to *twenty* (廿): how many **times**, what **degree**.
答|✅|⺮ bamboo + 合 fit|Find the *bamboo* (⺮) slip that *fits* (合) the question: the **answer**.
冬|⛄|夂 slow feet + ⺀ ice|*Slow feet* (夂) slipping on *ice* (⺀): **winter**.
頭|🧠|豆 bean + 頁 head|A *bean* (豆)-shaped *head* (頁): **head**.
同|🟰|冂 frame + 一 one + 口 mouth|Inside one *frame* (冂), *one* (一) *mouth* (口) speaks for everyone: the **same**.
動|🏃|重 heavy + 力 power|Put *power* (力) into the *heavy* (重) thing: **move**.
堂|🏛️|⺌ + 冖 + 口 grand roof + 土 earth|A *grand roof* (⺌冖口) standing on solid *earth* (土): a **hall**.
働|👷|亻 person + 動 move|A *person* (亻) who *moves* (動) all day long: **work**.
特|⭐|牛 cow + 寺 temple|A *cow* (牛) kept at the *temple* (寺): a **special**, sacred cow.
肉|🥩|pictograph: marbled meat|A cut of *meat* with the fat marbling showing: **meat**.
売|🏷️|士 samurai + 冖 + 儿 legs|A *samurai* (士) running on *legs* (儿) to **sell** his old armour.
発|🚀|癶 feet + 开 two hands|*Feet* (癶) set apart on the start line, *two hands* (开) ready: **depart**, **emit**.
飯|🍙|飠 food + 反 against|*Food* (飠) pressed *against* (反) your palms into a rice ball: **rice**, a **meal**.
病|🤒|疒 sickbed + 丙 fever|A *sickbed* (疒) and a burning *fever* (丙): **illness**.
品|📦|口 box + 口 box + 口 box|Three *boxes* (口) stacked in the shop: **goods**.
不|🚫|一 ceiling + 个 bird|A *bird* (个) flies up but hits the *ceiling* (一): it can**not** get out. **Not**, un-.
風|🌬️|几 sail + 虫 insect|A *sail* (几) blown full, with a *bug* (虫) trapped inside: **wind**.
服|👕|月 body + 𠬝 kneel|*Kneel* (𠬝) and wrap your *body* (月) in something: **clothes**.
物|📦|牛 cow + 勿 flags|A *cow* (牛) and some *flags* (勿) for sale at the fair: **things**.
文|📝|pictograph: a person with a tattoo|A *person* with a *pattern* drawn across their chest: **writing**, a **sentence**.
別|↔️|另 bone + 刂 knife|A *knife* (刂) cutting meat off the *bone* (另): **separate**.
勉|📚|免 rabbit + 力 power|A *rabbit* (免) straining with all its *power* (力) to escape: **exertion**, effort.
便|📮|亻 person + 更 renew|The *person* (亻) who *renews* (更) your post every day: **mail**, **convenience**.
歩|🚶|止 stop + 少 few|*Stop* (止) after a *few* (少) steps, then go again: **walk**.
方|🧭|pictograph: a plough|A *plough* whose handle points the **direction**. Also a polite word for a **person**.
妹|👧|女 woman + 未 not yet|A *woman* (女) *not yet* (未) grown up: your **younger sister**.
味|😋|口 mouth + 未 not yet|It's in your *mouth* (口) but *not yet* (未) swallowed: **taste**.
明|💡|日 sun + 月 moon|The *sun* (日) and the *moon* (月) together: **bright**.
門|⛩️|pictograph: double doors|Two swinging *doors*: **gate**.
問|❓|門 gate + 口 mouth|A *mouth* (口) at the *gate* (門) asking "who's there?": **question**.
夜|🌃|亠 lid + 亻 person + 夕 evening|A *person* (亻) under a *lid* (亠) of dark sky in the *evening* (夕): **night**.
野|🌾|里 village + 予 set aside|Land outside the *village* (里), *set aside* (予) for grazing: the **field**.
薬|💊|艹 herbs + 楽 comfort|*Herbs* (艹) that bring *comfort* (楽): **medicine**.
有|🎁|𠂇 hand + 月 meat|A *hand* (𠂇) holding a piece of *meat* (月): you **have** it, it **exists**.
曜|📅|日 sun + 羽 wings + 隹 bird|The *sun* (日) is a *bird* (隹) with *wings* (羽), flying across the sky each **day of the week**.
用|🧰|pictograph: a bucket|A *bucket* with a handle, ready to **use** for the next **task**.
洋|🌊|氵 water + 羊 sheep|Ships carry *sheep* (羊) wool across the *water* (氵): the **ocean**, the **Western** world.
理|🧩|王 jewel + 里 village|The veins of a *jewel* (王), laid out as neatly as *village* (里) streets: **reason**, logic.
旅|🧳|方 + 𠂉 flag + 𧘇 people|*People* (𧘇) marching under a *flag* (方𠂉): **travel**.
料|🧾|米 rice + 斗 ladle|*Rice* (米) measured out with a *ladle* (斗): the **fee**, the **material**.
力|💪|pictograph: a flexed arm|A *flexed arm*: **power**.
林|🌳|木 tree + 木 tree|*Tree* (木) next to *tree* (木): **woods**.
公|🏛️|八 split + 厶 elbow|*Split* (八) open what one *elbow* (厶) was hiding, and share it with everyone: **public**.
区|🗺️|匚 box + 㐅 cross-cut|A *box* (匚) with a *cross-cut* (㐅) dividing the land inside: a **ward**, a district.
県|🗾|目 eye + 一 border + 小 small|An *eye* (目) keeps watch over a *small* (小) area from its *border* (一): the **prefecture**.
港|⚓|氵 water + 共 together + 巳 snake|Boats tie up *together* (共) where the *water* (氵) winds like a *snake* (巳): **harbour**, **port**.
魚|🐟|pictograph: a fish|A *fish*: head on top, scales in the middle, tail fin (灬) at the bottom: **fish**.
`;
