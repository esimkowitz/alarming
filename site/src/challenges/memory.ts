import {
  closeCards,
  createDeck,
  flipCard,
  LOOK_MS,
  type MemoryGame,
  NEW_GAME,
  pairsFor,
} from '../../../lib/challenges/memory';
import { PICTURE_PATHS } from '../../../lib/challenges/pictures';
import { Screen } from './screen';

const LEVEL = 'easy';
/** How long a card takes to turn over, as in the styles */
export const TURN_MS = 350;

export function memoryChallenge(): Screen {
  let deck = createDeck(LEVEL);
  let game = NEW_GAME;
  let timer = 0;

  const screen = new Screen('memory-screen', {
    total: pairsFor(LEVEL),
    start() {
      deck = createDeck(LEVEL);
      change(NEW_GAME);
    },
  });

  const cards = deck.map((_, card) => {
    const button = document.createElement('button');
    button.type = 'button';
    // What turns, and the side of it with the picture
    button.innerHTML = '<span><span></span></span>';
    button.addEventListener('click', () => flip(card));
    return button;
  });
  const pictures = cards.map((button) => button.querySelector('span span')!);
  screen.part('cards').append(...cards);

  function change(next: MemoryGame) {
    game = next;
    clearTimeout(timer);
    if (game.open.length === 2) {
      timer = window.setTimeout(() => change(closeCards(game)), LOOK_MS);
    }
    screen.part('title').textContent = screen.isDone ? 'All found' : 'Find the pairs';
    cards.forEach((button, card) => {
      const isFound = game.found.includes(card);
      const isUp = isFound || game.open.includes(card);
      button.classList.toggle('up', isUp);
      button.classList.toggle('found', isFound);
      button.setAttribute('aria-disabled', String(isFound));
      button.setAttribute('aria-label', `Card ${card + 1}, ${isUp ? deck[card] : 'face down'}`);
      if (isUp) {
        pictures[card].innerHTML =
          `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="${PICTURE_PATHS[deck[card]]}"/></svg>`;
      } else if (pictures[card].innerHTML) {
        // Gone once it is face down, or it could be found without playing
        setTimeout(() => {
          if (!button.classList.contains('up')) pictures[card].innerHTML = '';
        }, TURN_MS);
      }
    });
  }

  function flip(card: number) {
    const next = flipCard(deck, game, card);
    if (next === game) return;
    if (next.found.length > game.found.length) screen.step();
    change(next);
  }

  change(NEW_GAME);
  return screen;
}
