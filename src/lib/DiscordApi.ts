import { container } from '@sapphire/framework';
type Container = typeof container;

export interface MetadataPayload {
	platform_name?: string;
	platform_username?: string;
	metadata: Metadata;
}

export interface Metadata {
	endorsement: number;
}

export interface DiscordApiOptions {
	container: Container;
	clientId: string;
}

export class DiscordApi {
	container: Container;
	clientId: string;
	public constructor({ container, clientId }: DiscordApiOptions) {
		this.container = container;
		this.clientId = clientId;
	}

	async pushMetadata(userId: string, metadataPayload: MetadataPayload) {
		const url = `https://discord.com/api/v10/users/@me/applications/${this.clientId}/role-connection`;
		const tokenSet = await this.container.db.discordTokenSet.findFirst({ where: { userId } });
		if (!tokenSet) throw new Error(`Error pushing metadata for user ${userId}`);
		const newTokenSet = await this.container.discordOAuth.refreshOAuthTokenSet(tokenSet);
		if (tokenSet != newTokenSet) {
			await this.container.db.discordTokenSet.update({ where: { userId }, data: newTokenSet });
		}

		const response = await fetch(url, {
			method: 'PUT',
			body: JSON.stringify(metadataPayload),
			headers: {
				Authorization: `Bearer ${newTokenSet.accessToken}`,
				'Content-Type': 'application/json'
			}
		});

		if (!response.ok) {
			throw new Error(`Error pushing discord metadata: [${response.status}] ${response.statusText}`);
		}
	}
}
