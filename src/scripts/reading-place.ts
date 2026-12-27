/**
 * Decides which board of the cat tree is the current one. Usually it is the part of the page being
 * read. After a click on Resume or CV it is that board, until the visitor reads on from the first
 * screen, because that is where those two buttons are.
 */
export function createReadingPlace(boards: Record<string, string>, show: (board: string, asked: boolean) => void) {
  let section = 'top';
  let asked: string | null = null;
  let arrived = false;

  function follow() {
    asked = null;
    show(boards[section], false);
  }

  return {
    /** A new part of the page is being read. On the way up to an asked-for button, parts passing by don't count. */
    read(id: string) {
      section = id;
      if (!asked || (arrived && id !== 'top')) return follow();
      arrived ||= id === 'top';
    },
    ask(board: string) {
      asked = board;
      arrived = section === 'top';
      show(board, true);
    },
    /** The visitor went somewhere else before the page got to the first screen. */
    interrupt() {
      if (asked && !arrived) follow();
    },
    follow,
  };
}
