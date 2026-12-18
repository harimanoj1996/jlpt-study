/*
 * Word types for the Vocabulary training page.
 * Verbs are found from meanings that start with "to ", and い-adjectives from words ending in い.
 * These lists cover the cases that rule gets wrong.
 */
window.WORD_TYPES = {
  // な-adjectives (and adjective-like nouns) in the built-in list
  na: '嫌い 好き 大好き 元気 綺麗 きれい 静か 賑やか 便利 不便 暇 上手 下手 有名 丈夫 立派 同じ 色々 大切 大事 危険 安全 無理 十分 親切 熱心 真面目 丁寧 失礼 適当 特別 簡単 自由 確か 変 複雑 別 得意 結構 大丈夫 大変 残念 嫌 幸せ 素敵 楽 心配',
  // words ending in い that are not い-adjectives
  notI: 'たいてい ください お休みなさい ごめんなさい はい いいえ お手洗い お祝い お見舞い いっぱい 嫌い きれい',
  // greetings and set expressions
  exp: 'はじめまして どうぞよろしく ください いただきます ごちそうさまでした いらっしゃいませ おはようございます こんにちは こんばんは さようなら お休みなさい ありがとうございます すみません ごめんなさい お願いします 失礼します はい いいえ もしもし どうも じゃあ'
};
