export interface BattlenetOAuthOptions {
	clientId: string;
	clientSecret: string;
	redirectUri: string;
}

export class BattlenetOAuth {
	clientId: string;
	redirectUri: string;
	authorization: string;

	public constructor({ clientId, redirectUri }: BattlenetOAuthOptions) {
		this.clientId = clientId;
		this.redirectUri = redirectUri;
		this.authorization = `Basic ${Buffer.from(`${process.env.BATTLENET_ID}:${process.env.BATTLENET_SECRET}`).toString('base64')}`;
	}

	startFlow(state?: string) {
		state = state ?? crypto.randomUUID();
		const url = new URL('https://us.battle.net/oauth/authorize');
		url.searchParams.set('client_id', this.clientId);
		url.searchParams.set('redirect_uri', this.redirectUri);
		url.searchParams.set('response_type', 'code');
		url.searchParams.set('state', state);
		url.searchParams.set('scope', 'openid');
		return { state, url: url.toString() };
	}

	async getAccessToken(code: string) {
		const url = new URL('https://oauth.battle.net/token');
		url.searchParams.set('grant_type', 'authorization_code');
		url.searchParams.set('redirect_uri', this.redirectUri);
		url.searchParams.set('code', code);
		const response = await fetch(url, { method: 'POST', headers: { Authorization: this.authorization } });
		if (response.ok) {
			return (await response.json()).access_token as string;
		} else {
			throw new Error(`Error fetching Battle.net Access token: [${response.status}] ${response.statusText}`);
		}
	}

	async getBattleTag(accessToken: string) {
		const url = new URL('https://oauth.battle.net/userinfo');
		const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } });
		if (response.ok) {
			return (await response.json()).battletag as string;
		} else {
			throw new Error(`Error fetching battletag: [${response.status}] ${response.statusText}`);
		}
	}
}
