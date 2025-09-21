import { getPlayerSummary } from './overfast';
import { capitalizeFirstLetter, trimToLength } from './util';

export async function getPlayerMetadata(battleTag: string, platform?: 'pc' | 'console') {
	const summary = await getPlayerSummary(battleTag);
	platform = platform ?? 'pc';
	const ranks = [];

	if (summary.competitive && Object.hasOwn(summary.competitive, platform)) {
		const platformRanks = summary.competitive[platform] as NonNullable<typeof summary.competitive.pc>;
		for (const [role, rank] of Object.entries(platformRanks)) {
			if (rank && rank.division && rank.tier) {
				ranks.push(`${capitalizeFirstLetter(role)}: ${capitalizeFirstLetter(rank.division)} ${rank.tier}`);
			}
		}
	}

	const header = ranks.length != 0 ? `Overwatch 2: ${battleTag}` : 'Overwatch 2';
	const title = ranks.length != 0 ? ranks.join(' | ') : battleTag;

	return {
		platform_name: trimToLength(header, 50, '...'),
		platform_username: trimToLength(title, 100, '...'),
		metadata: { endorsement: summary.endorsement.level }
	};
}
