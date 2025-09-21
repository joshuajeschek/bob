import { ApplyOptions } from '@sapphire/decorators';
import { HttpCodes, methods, Route } from '@sapphire/plugin-api';
import type { ApiRequest, ApiResponse } from '@sapphire/plugin-api';
import { setBattleTag } from '../../lib/cache';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';

@ApplyOptions<Route.Options>({ route: 'callback/battlenet' })
export class BattlenetCallback extends Route {
	error = readFileSync('./src/routes/pages/error.html', 'utf8');
	redirecting = readFileSync('./src/routes/pages/redirecting.html', 'utf8');

	public async [methods.GET](request: ApiRequest, response: ApiResponse) {
		try {
			const code = request.query['code']?.toString();
			const state = request.query['state']?.toString();
			const clientState = response.cookies.get('clientState');
			if (clientState !== state) {
				return response.html(
					HttpCodes.Forbidden,
					this.error //
						.replaceAll('{{errorInformation}}', 'The authentication did not complete correctly')
						.replaceAll('{{errorCode}}', 'battlenet-state-mismatch')
				);
			}

			const accessToken = await this.container.battlenetOAuth.getAccessToken(code);
			const battleTag = await this.container.battlenetOAuth.getBattleTag(accessToken);

			setBattleTag(battleTag, state);

			// start discord oauth flow with same state
			const { url } = this.container.discordOAuth.startFlow(state);
			response.setHeader('Set-Cookie', `clientState=${state}`);
			response.setHeader('Location', url);
			return response.html(
				HttpCodes.Found,
				this.redirecting //
					.replaceAll('{{information}}', 'You are being redirected in order to be authenticated with Discord.')
					.replaceAll('{{errorCode}}', 'discord-redirect')
			);
		} catch (e) {
			const errorCode = randomBytes(3).toString('hex');
			console.error(`=== ERROR = ${errorCode} === ${e}`);
			return response.html(
				HttpCodes.InternalServerError,
				this.error //
					.replaceAll('{{errorInformation}}', 'Could not retrieve your Battletag.')
					.replaceAll('{{errorCode}}', errorCode)
			);
		}
	}
}
