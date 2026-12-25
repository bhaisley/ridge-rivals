// Everything that grows or lies along the course, planted together.
import {createForest} from './forest.mjs';
import {createUndergrowth} from './undergrowth.mjs';
import {createRocks} from './rocks.mjs';

export async function createFlora(kit) {
  const [trees,plants,stones]=await Promise.all([createForest(kit),createUndergrowth(kit),createRocks(kit)]);
  kit.flora={trees:trees.count,far:trees.far,plants:plants.count,stones:stones.count};
  return {crowns:trees.crowns};
}
