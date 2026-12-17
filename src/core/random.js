/** 随机性只服务于交互体验，没有任何身份鉴别含义。 */
export const rnd = (n) => Math.floor(Math.random() * n);
export function shuffled(items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** 按类别无放回抽图。跨轮也要避免上一轮末图紧接下一轮首图。 */
export function makePhotoDeck(photos) {
  const decks = new Map();
  return function draw(kind) {
    const deck = decks.get(kind) ?? { remaining: [], previous: null };
    if (!deck.remaining.length) {
      deck.remaining = photos.filter((p) => p.kind === kind && p.answer?.length);
      if (!deck.remaining.length) throw new Error('缺少标注照片 ' + kind);
    }
    let index = rnd(deck.remaining.length);
    if (deck.remaining[index] === deck.previous) index = (index + 1) % deck.remaining.length;
    [deck.previous] = deck.remaining.splice(index, 1);
    decks.set(kind, deck);
    return deck.previous;
  };
}
export function newDigits(previous = '') {
  const values = Array.from({ length: 5 }, () => rnd(10));
  // 重播使用相同的字节。刷新才更换题目，即使固定随机源也不重复。
  if (values.join('') === previous) values[0] = (values[0] + 1) % 10;
  return values;
}
