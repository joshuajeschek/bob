import { DiscordTokenSet } from '@prisma/client';

export interface DiscordOAuthOptions {
	token: string;
	clientId: string;
	clientSecret: string;
	redirectUri: string;
}

export class DiscordOAuth {
	store: Map<string, string>;
	token: string;
	clientId: string;
	clientSecret: string;
	redirectUri: string;

	public constructor({ token, clientId, clientSecret, redirectUri }: DiscordOAuthOptions) {
		this.store = new Map();
		this.token = token;
		this.clientId = clientId;
		this.clientSecret = clientSecret;
		this.redirectUri = redirectUri;
	}

	getToken(userId: string) {
		return this.store.get(userId);
	}

	startFlow(state?: string) {
		state = state ?? crypto.randomUUID();
		const url = new URL('https://discord.com/api/oauth2/authorize');
		url.searchParams.set('client_id', this.clientId);
		url.searchParams.set('redirect_uri', this.redirectUri);
		url.searchParams.set('response_type', 'code');
		url.searchParams.set('state', state);
		url.searchParams.set('scope', 'role_connections.write identify');
		url.searchParams.set('prompt', 'consent');
		return { state, url: url.toString() };
	}

	async getOAuthTokenSet(code: string): Promise<Omit<DiscordTokenSet, 'userId'>> {
		const url = 'https://discord.com/api/v10/oauth2/token';
		const body = new URLSearchParams({
			client_id: this.clientId,
			client_secret: this.clientSecret,
			grant_type: 'authorization_code',
			code,
			redirect_uri: this.redirectUri
		});

		const response = await fetch(url, {
			body,
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded'
			}
		});
		if (response.ok) {
			return dataToTokenSet(await response.json());
		} else {
			throw new Error(`Error fetching Discord OAuth tokens: [${response.status}] ${response.statusText}`);
		}
	}

	async refreshOAuthTokenSet(tokenSet: DiscordTokenSet) {
		if (new Date() > tokenSet.expiry) {
			const url = 'https://discord.com/api/v10/oauth2/token';
			const body = new URLSearchParams({
				client_id: this.clientId,
				client_secret: this.clientSecret,
				grant_type: 'refresh_token',
				refresh_token: tokenSet.refreshToken
			});
			const response = await fetch(url, {
				body,
				method: 'POST',
				headers: {
					'Content-Type': 'application/x-www-form-urlencoded'
				}
			});
			if (response.ok) {
				return dataToTokenSet(await response.json());
			} else {
				throw new Error(`Error refreshing access token: [${response.status}] ${response.statusText}`);
			}
		}
		return tokenSet;
	}

	async getUserId(tokenSet: Partial<DiscordTokenSet> & Omit<DiscordTokenSet, 'userId'>) {
		const url = 'https://discord.com/api/v10/oauth2/@me';
		const response = await fetch(url, {
			headers: {
				Authorization: `Bearer ${tokenSet.accessToken}`
			}
		});
		if (response.ok) {
			const data = await response.json();
			return data.user.id as string;
		} else {
			throw new Error(`Error fetching user data: [${response.status}] ${response.statusText}`);
		}
	}
}

const dataToTokenSet = (data: any) => ({
	accessToken: data.access_token,
	refreshToken: data.refresh_token,
	expiry: new Date(Date.now() + data.expires_in * 1000)
});
