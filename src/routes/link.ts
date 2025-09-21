import { ApplyOptions } from '@sapphire/decorators';
import { HttpCodes, methods, Route } from '@sapphire/plugin-api';
import type { ApiRequest, ApiResponse } from '@sapphire/plugin-api';
import { readFileSync } from 'node:fs';

@ApplyOptions<Route.Options>({ route: 'link' })
export class LinkRoute extends Route {
	redirecting = readFileSync('./src/routes/pages/redirecting.html', 'utf8');

	public async [methods.GET](_request: ApiRequest, response: ApiResponse) {
		const { url, state } = this.container.battlenetOAuth.startFlow();
		response.setHeader('Set-Cookie', `clientState=${state}`);
		response.setHeader('Location', url);
		return response.html(
			HttpCodes.Found,
			this.redirecting //
				.replaceAll('{{information}}', 'You are being redirected in order to be authenticated with Battle.net.')
				.replaceAll('{{errorCode}}', 'battlenet-redirect')
		);
	}
}
