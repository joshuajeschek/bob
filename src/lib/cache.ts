import NodeCache from 'node-cache';

const battleTags = new NodeCache({ stdTTL: 60 * 5 });
export const setBattleTag = (battleTag: string, state: string) => battleTags.set(state, battleTag);
export const getBattleTag = (state: string) => battleTags.get<string>(state);
