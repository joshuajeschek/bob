import { PrismaClient } from '@prisma/client';
import { SapphireClient, container } from '@sapphire/framework';
import { GatewayIntentBits, ActivityType, ApplicationRoleConnectionMetadataType } from 'discord.js';
import type { SapphireClientOptions } from '@sapphire/framework';
import type { ServerOptions } from '@sapphire/plugin-api';
import type { ApplicationRoleConnectionMetadata, ClientOptions, TextChannel } from 'discord.js';
import { DiscordOAuth, DiscordOAuthOptions } from './lib/DiscordOAuth';
import { DiscordApi, DiscordApiOptions } from './lib/DiscordApi';
import { BattlenetOAuth, BattlenetOAuthOptions } from './lib/BattlenetOAuth';

const SAPPHIRE_OPTIONS: SapphireClientOptions & ServerOptions & ClientOptions = {
	intents: [GatewayIntentBits.Guilds],
	listenOptions: {
		port: parseInt(process.env.PORT || '4000') ?? 4000
	},
	presence: {
		activities: [{ name: 'Overwatch 2', type: ActivityType.Playing }]
	}
};

const ROLE_CONNECTION_METADATA_RECORDS: ApplicationRoleConnectionMetadata[] = [
	{
		name: '(Endorsement Level)',
		type: ApplicationRoleConnectionMetadataType.IntegerGreaterThanOrEqual,
		key: 'endorsement',
		description: 'Endorsement Level Greater Than or Equal',
		nameLocalizations: {},
		descriptionLocalizations: {}
	}
];

const DISCORD_OAUTH_OPTIONS: Omit<DiscordOAuthOptions, 'token'> = {
	clientId: process.env.DISCORD_CLIENT_ID,
	clientSecret: process.env.DISCORD_CLIENT_SECRET,
	redirectUri: process.env.BASE_URL + '/callback/discord'
};

const BATTLENET_OAUTH_OPTIONS: BattlenetOAuthOptions = {
	clientId: process.env.BATTLENET_ID,
	clientSecret: process.env.BATTLENET_SECRET,
	redirectUri: process.env.BASE_URL + '/callback/battlenet'
};

const DISCORD_API_OPTIONS: Omit<DiscordApiOptions, 'container'> = {
	clientId: process.env.DISCORD_CLIENT_ID
};

export class BobClient extends SapphireClient {
	public constructor() {
		super(SAPPHIRE_OPTIONS);
	}
	public override async login(token: string) {
		console.log('http://localhost:4000/link');
		container.db = new PrismaClient();
		container.discordOAuth = new DiscordOAuth({ token, ...DISCORD_OAUTH_OPTIONS });
		container.battlenetOAuth = new BattlenetOAuth(BATTLENET_OAUTH_OPTIONS);
		container.api = new DiscordApi({ container, ...DISCORD_API_OPTIONS });
		const returnToken = await super.login(token);
		const imageChannel = await this.channels.fetch(process.env.IMAGE_CHANNEL_ID);
		if (!imageChannel || !imageChannel.isTextBased) {
			throw new Error('Image channel not found or is not text based.');
		}
		container.imageChannel = imageChannel as TextChannel;
		// reset all connectTokens on startup
		if (process.env.NODE_ENV === 'production') {
			container.db.user.updateMany({
				data: {
					connectToken: null
				}
			});
		}
		this.application?.editRoleConnectionMetadataRecords(ROLE_CONNECTION_METADATA_RECORDS);
		return returnToken;
	}
	public override destroy() {
		container.db.$disconnect();
		this.logger.info('Disconnected from database.');
		return super.destroy();
	}
}

declare module '@sapphire/pieces' {
	interface Container {
		db: PrismaClient;
		discordOAuth: DiscordOAuth;
		battlenetOAuth: BattlenetOAuth;
		api: DiscordApi;
		imageChannel: TextChannel;
	}
}
