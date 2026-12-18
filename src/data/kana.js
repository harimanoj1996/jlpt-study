/*
 * Kana foundations (Theme 0): hiragana and katakana with mnemonics.
 * Format: char|romaji|mnemonic|picture
 * Voiced (゛ ゜) and combination kana are generated from the basic rows.
 */
window.KANA_SRC = {
hira: `
あ|a|A cross with a big loop, like an apple speared on a stick. "Ah! My apple!"|🍎
い|i|Two eels standing side by side: "ee-ee".|🐍
う|u|Someone bent over holding a sore tummy: "oo…"|😣
え|e|A little bird with a feather on its head, tilting it: "eh?"|🐦
お|o|A golf ball rolling past the flag: "oh! Hole in one!"|⛳
か|ka|A karate chop with a splash of sweat flying off: "KA!"|🥋
き|ki|A key with two teeth.|🔑
く|ku|The open beak of a cuckoo: "ku-ku".|🐤
け|ke|A keg of beer standing next to its tap.|🍺
こ|ko|Two worms lying side by side, co-operating.|🪱
さ|sa|A saw cutting into a curl of wood: "sa-sa".|🪚
し|shi|A fishing hook. She fishes: "shi".|🎣
す|su|A swing with a loop in its rope: "swoosh, su".|🎠
せ|se|A mouth with one big tooth saying "say ahh".|🦷
そ|so|A zig-zag thread being sewn: "so (sew)".|🧵
た|ta|The letters t and a squeezed together: "ta".|🔤
ち|chi|Looks like the number 5 with a big chin: "chi".|5️⃣
つ|tsu|A tsunami wave curling over.|🌊
て|te|A hand reaching out to take something: "te" (hand is 手, also read て).|✋
と|to|A toe with a splinter stuck in it.|🦶
な|na|A nun kneeling beside a cross: "na".|⛪
に|ni|A knee next to a short line: "ni".|🦵
ぬ|nu|A loop of noodles held by chopsticks: "nu(dle)".|🍜
ね|ne|A cat's curly tail; neko (cat) says "ne".|🐈
の|no|One big swirl, like a "no entry" sign: "no!"|🚫
は|ha|A capital H beside a small a: "ha".|😄
ひ|hi|A wide grinning mouth laughing "hee-hee".|😁
ふ|fu|Mount Fuji with clouds drifting around it.|🗻
へ|he|A small hill: "heh, easy climb".|⛰️
ほ|ho|Santa's sack on a fence post: "ho-ho-ho".|🎅
ま|ma|Mama wearing an apron tied in a loop.|👩
み|mi|Looks like the number 21: "me, at 21".|🎂
む|mu|A cow with a horn and a swishing tail: "moo".|🐄
め|me|An eye with a lash; 目 (eye) is read "me".|👁️
も|mo|A fishing hook with more bait on it: "mo(re)".|🪝
や|ya|A yak with long horns.|🐂
ゆ|yu|A unique fish swimming in a U-loop.|🐟
よ|yo|A yo-yo hanging from a string.|🪀
ら|ra|A rabbit with one tall ear.|🐇
り|ri|Two reeds by the river.|🌾
る|ru|A road ending in a roundabout loop: "ru".|🛣️
れ|re|A runner leaning forward to reach the line: "re".|🏃
ろ|ro|る without the loop: a road with no roundabout.|🚧
わ|wa|A swan floating on water: "wa".|🦢
を|wo|Someone throwing a ball: "whoa!" (pronounced "o").|⚾
ん|n|A lowercase n with a tail: "n".|🔚
`,
kata: `
ア|a|An axe chopping down.|🪓
イ|i|An easel leaning on a stick.|🎨
ウ|u|う wearing a little crown: "wow (u)".|👑
エ|e|A steel beam in an elevator shaft.|🛗
オ|o|An opera singer with arms spread wide: "oh!"|🎤
カ|ka|か without the sweat drop: "ka".|🥋
キ|ki|A key with three teeth.|🗝️
ク|ku|A cook's hook for hanging pans.|👨‍🍳
ケ|ke|A K leaning back: "ke".|🅺
コ|ko|A corner of a box: "ko".|📦
サ|sa|A salad fork with two prongs and a handle.|🥗
シ|shi|She smiles: two eyes and a smile drawn upward.|😊
ス|su|A person running in a suit.|🏃‍♂️
セ|se|A sharp-angled せ: "say!"|🗣️
ソ|so|One stitch and a long needle going down: "so (sew)". (ン goes up.)|🪡
タ|ta|ク with a tabletop slash inside: "ta".|🍽️
チ|chi|A cheerleader holding a pom-pom stick.|📣
ツ|tsu|Three drops falling down in a tsunami. (シ goes up, ツ comes down.)|💧
テ|te|A telephone pole with wires.|📞
ト|to|A totem pole with one branch.|🗿
ナ|na|A knife ("na-ife") lying across a handle.|🔪
ニ|ni|Two lines. ニ means two!|2️⃣
ヌ|nu|Chopsticks picking up a noodle.|🥢
ネ|ne|A necktie pin.|👔
ノ|no|A single slash: "no!"|❌
ハ|ha|Two lines spreading out like a laugh. Japanese write laughter ハハ.|😆
ヒ|hi|A heel kicking: "hee-yah!"|🦶
フ|fu|One side of Mount Fuji.|🏔️
ヘ|he|The same little hill as へ.|⛰️
ホ|ho|A holy cross with two little candles.|✝️
マ|ma|A martini glass tipped over.|🍸
ミ|mi|Three cat whiskers: "mi-ow".|🐱
ム|mu|A flexed arm showing a muscle: "mu(scle)".|💪
メ|me|An X marks the spot: "me".|❎
モ|mo|More lines than も has.|➕
ヤ|ya|A yak's horn.|🐃
ユ|yu|A U-turn sign.|↩️
ヨ|yo|A backwards E saying "yo!"|🤙
ラ|ra|A rabbit's ear with a lid on top.|🐰
リ|ri|Reeds by the river, same as り.|🌿
ル|ru|Two roots growing down.|🌱
レ|re|A letter L leaning: "lay".|📐
ロ|ro|A square robot head.|🤖
ワ|wa|A wine glass seen from the side: "wa".|🍷
ヲ|wo|A person whose arms go "whoa" (pronounced "o"). You rarely see it.|🙆
ン|n|A long nose drawn upward. (ソ comes down.)|👃
`
};

/* Builds the kana lessons. Each item: {id, type:'kana', ch, ro, mn, pic, script} */
(function () {
  const parse = src => src.trim().split('\n').map(l => { const [ch, ro, mn, pic] = l.split('|'); return { ch, ro, mn, pic }; });
  const VOICE = { k: 'g', s: 'z', t: 'd', h: 'b' };
  const VOICED = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
  const VRO = { が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo', だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do', ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo' };
  const P = { は: ['ぱ', 'pa'], ひ: ['ぴ', 'pi'], ふ: ['ぷ', 'pu'], へ: ['ぺ', 'pe'], ほ: ['ぽ', 'po'] };
  const toKata = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
  const COMBO = [['き', 'ky'], ['し', 'sh'], ['ち', 'ch'], ['に', 'ny'], ['ひ', 'hy'], ['み', 'my'], ['り', 'ry'], ['ぎ', 'gy'], ['じ', 'j'], ['び', 'by'], ['ぴ', 'py']];
  const SM = [['ゃ', 'a'], ['ゅ', 'u'], ['ょ', 'o']];

  const groups = { hira: [], kata: [] };
  ['hira', 'kata'].forEach(sc => {
    const base = parse(window.KANA_SRC[sc]);
    const K = c => sc === 'kata' ? toKata(c) : c;
    const name = sc === 'hira' ? 'Hiragana' : 'Katakana';
    const rows = [['a i u e o · k', 0, 10], ['s · t', 10, 20], ['n · h', 20, 30], ['m · y · r · w · n', 30, 46]];
    rows.forEach(([t, a, b], i) => groups[sc].push({ title: `${name} ${i + 1}: ${t}`, items: base.slice(a, b).map(x => ({ ...x, script: sc })) }));
    // voiced
    const voiced = [];
    Object.entries(VOICED).forEach(([b, v]) => {
      const bc = base.find(x => x.ch === K(b));
      const ro = VRO[v];
      const note = (v === 'ぢ' || v === 'づ') ? ` Rare: sounds the same as ${K(v === 'ぢ' ? 'じ' : 'ず')}.` : '';
      voiced.push({ ch: K(v), ro, script: sc, pic: '〃', mn: `${bc.ch} (${bc.ro}) plus two "voice" marks ゛ makes the sound buzz: ${bc.ro} → ${ro}.${note}` });
    });
    Object.entries(P).forEach(([b, [p, ro]]) => {
      const bc = base.find(x => x.ch === K(b));
      voiced.push({ ch: K(p), ro, script: sc, pic: '⭕', mn: `${bc.ch} (${bc.ro}) plus a small circle ゜ makes a popping "p": ${bc.ro} → ${ro}.` });
    });
    groups[sc].push({ title: `${name} 5: voiced ゛ and ゜`, items: voiced });
    // combinations, small っ, long vowels
    const combo = [];
    COMBO.forEach(([b, c]) => SM.forEach(([s, v]) => {
      const ch = K(b) + K(s), ro = c + v;
      combo.push({ ch, ro, script: sc, pic: '🤏', mn: `${K(b)} plus a small ${K(s)}: squeeze both into one beat, "${ro}".` });
    }));
    combo.push({ ch: K('っ'), ro: 'small tsu', script: sc, pic: '⏸️', mcqOnly: true, mn: `A small ${K('っ')} is a tiny pause that doubles the next consonant: ${sc === 'hira' ? 'きって = kitte (stamp)' : 'カップ = kappu (cup)'}.` });
    if (sc === 'kata') combo.push({ ch: 'ー', ro: 'long vowel', script: sc, pic: '➖', mcqOnly: true, mn: 'The long bar ー stretches the vowel before it: コーヒー = kōhī (coffee).' });
    groups[sc].push({ title: `${name} 6: small ゃ ゅ ょ and っ`, items: combo });
  });

  window.KANA_LESSONS = [...groups.hira, ...groups.kata].map((g, i) => ({
    title: g.title,
    items: g.items.map(x => ({ id: 'kn:' + x.ch, type: 'kana', ...x }))
  }));
})();
