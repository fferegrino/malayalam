// Pulls in the shared dictionary data from the repo root. It's imported lazily
// from this module, inside the project, because Metro's dev server can't serve
// a lazy import of a file outside the project root directly.
import data from '../../../dictionary/ekkurup.json';

export default data;
