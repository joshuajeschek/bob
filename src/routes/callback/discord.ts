import { ApplyOptions } from '@sapphire/decorators';
import { HttpCodes, methods, Route } from '@sapphire/plugin-api';
import type { ApiRequest, ApiResponse } from '@sapphire/plugin-api';
import { getBattleTag } from '../../lib/cache';
import { getPlayerMetadata } from '../../lib/metadata';
import { readFileSync } from 'node:fs';
import { getPlayerSummary } from '../../lib/overfast';
import { randomBytes } from 'node:crypto';

@ApplyOptions<Route.Options>({ route: 'callback/discord' })
export class DiscordCallback extends Route {
	error = readFileSync('./src/routes/pages/error.html', 'utf8');
	success = readFileSync('./src/routes/pages/success.html', 'utf8');

	public async [methods.GET](request: ApiRequest, response: ApiResponse) {
		try {
			const code = request.query['code']?.toString();
			const state = request.query['state']?.toString();
			const clientState = response.cookies.get('clientState');
			if (clientState !== state) {
				return response.html(
					HttpCodes.Forbidden,
					this.error //
						.replaceAll('{{errorInformation}}', 'The authentication did not complete correctly.')
						.replaceAll('{{errorCode}}', 'discord-state-mismatch')
				);
			}

			const tokenSet = await this.container.discordOAuth.getOAuthTokenSet(code);

			const userId = await this.container.discordOAuth.getUserId(tokenSet);
			const battleTag = getBattleTag(state);

			if (!battleTag) {
				return response.html(
					HttpCodes.Forbidden,
					this.error //
						.replaceAll('{{errorInformation}}', 'The authentication did not complete correctly.')
						.replaceAll('{{errorCode}}', 'no-battletag')
				);
			}

			await this.container.db.user.upsert({
				where: { id: userId },
				create: { id: userId, battleTag },
				update: { id: userId, battleTag }
			});
			await this.container.db.discordTokenSet.upsert({
				where: { userId },
				create: { ...tokenSet, userId },
				update: { ...tokenSet, userId }
			});

			const discordUser = await this.container.client.users.fetch(userId);
			const summary = await getPlayerSummary(battleTag);
			battleTag && this.container.api.pushMetadata(userId, await getPlayerMetadata(battleTag));

			return response.html(
				HttpCodes.OK,
				this.success //
					.replaceAll('{{battleTag}}', battleTag)
					.replaceAll('{{username}}', discordUser.username)
					.replaceAll('{{discordAvatarURL}}', discordUser.displayAvatarURL())
					.replaceAll('{{overwatchAvatarURL}}', summary.avatar || 'https://http.cat/404.png')
			);
		} catch (e) {
			const errorCode = randomBytes(3).toString('hex');
			console.error(`=== ERROR = ${errorCode} === ${e}`);
			return response.html(
				HttpCodes.InternalServerError,
				this.error //
					.replaceAll('{{errorInformation}}', 'Could not link your accounts.')
					.replaceAll('{{errorCode}}', errorCode)
			);
		}
	}
}
