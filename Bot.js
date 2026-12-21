const fs = require('node:fs');
const path = require('node:path');
const { Client, Collection, GatewayIntentBits, MessageFlags } = require('discord.js');
const connection = require('./src/database/connection.js')
const suggestions = require('./src/utility/suggestions.js')
const roadmap = require('./src/utility/roadmap.js')
require('dotenv').config();

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildMembers] });

client.commands = new Collection();
const commandsPath = path.join(__dirname, 'src/commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
	const filePath = path.join(commandsPath, file);
	const command = require(filePath);
	// Set a new item in the Collection
	// With the key as the command name and the value as the exported module
	client.commands.set(command.data.name, command);
}

client.buttons = new Collection();
const buttonsPath = path.join(__dirname, 'src/buttons');
const buttonFiles = fs.readdirSync(buttonsPath).filter(file => file.endsWith('.js'));

for (const file of buttonFiles) {
	const filePath = path.join(buttonsPath, file);
	const button = require(filePath);
	// Set a new item in the Collection
	// With the key as the command name and the value as the exported module
	client.buttons.set(button.data.name, button);
}

client.once('clientReady', () => {
    console.log(`Logged in as ${client.user.tag}!`)
	// Cache all members so guildMemberUpdate has the old role state to compare against
	client.guilds.cache.forEach(guild => guild.members.fetch().catch(console.error))
	const liftBans = () => suggestions.liftExpiredBans(client).catch(console.error)
	liftBans()
	setInterval(liftBans, 10 * 60 * 1000)
});

client.on('interactionCreate', async interaction => {
	if (!interaction.isChatInputCommand() && !interaction.isContextMenuCommand()) return;

	const command = interaction.client.commands.get(interaction.commandName);

	if (!command) return;

	try {
		await command.execute(interaction);
	} catch (error) {
		console.error(error)
		if (interaction.deferred)
			await interaction.editReply({ content: 'There was an error while executing this command!' })
		else if (interaction.replied)
			await interaction.editReply({ content: 'There was an error while executing this command!' })
		else
			await interaction.reply({ content: 'There was an error while executing this command!', flags: MessageFlags.Ephemeral })
		
	}
})

client.on('interactionCreate', async interaction => {
	if (!interaction.isButton() && !interaction.isModalSubmit()) return

	const button = interaction.client.buttons.get(interaction.customId);
	
	if (!button) return
	try {
		await button.execute(interaction);
	} catch (error) {
		console.error(error)
		if (interaction.deferred)
			await interaction.editReply({ content: 'There was an error while executing this button!' })
		else if (interaction.replied)
			await interaction.followUp({ content: 'There was an error while executing this button!', flags: MessageFlags.Ephemeral })
		else
			await interaction.reply({ content: 'There was an error while executing this button!', flags: MessageFlags.Ephemeral })
		
	}
})

client.on('messageCreate', async message => {
    if(message.author.bot) return

    if (message.channel.name == 'creations'){
        if (message.attachments.size || message.embeds.length) {
            message.react('👍').catch((err) => {})
        } else {
            await message.delete().catch((err) => {})
			if (!message.member.dmChannel) {
				await message.member.createDM()
			}
			if (message.member.dmChannel)
				message.member.dmChannel.send(`Your message in creations was removed due to not containing any images/creations. If you wish to give feedback on someone's post you can do it in the dedicated thread.`).catch(err => {})
        }
	}
})

client.on('threadCreate', async (thread, newlyCreated) => {
	if (!newlyCreated || !suggestions.isSuggestionThread(thread)) return
	try {
		if (await suggestions.checkThread(thread)) return
	} catch (error) {
		console.error('Suggestion check failed:', error)
	}
	roadmap.replyIfOnRoadmap(thread).catch(console.error)
	const suggestionMessage = await thread.fetchStarterMessage().catch(() => null);
	if (suggestionMessage) {
		suggestionMessage.react('<:upvote:1074049963123822592>').catch(() => {});
	}
});

// Re-check suggestions when the title or the first message is edited, so a harmless post can't be edited into a train request
client.on('threadUpdate', (oldThread, newThread) => {
	if (oldThread.name !== newThread.name)
		suggestions.checkThread(newThread, true).catch(console.error)
});

client.on('messageUpdate', (oldMessage, newMessage) => {
	if (newMessage.id === newMessage.channelId) // a forum post's first message shares the thread's id
		suggestions.checkThread(newMessage.channel, true).catch(console.error)
});

const PROTECTED_ROLE_NAME = 'Alpha Player'

client.on('guildMemberUpdate', async (oldMember, newMember) => {
	const role = newMember.guild.roles.cache.find(r => r.name === PROTECTED_ROLE_NAME)
	if (!role) return

	if (!oldMember.roles.cache.has(role.id) || newMember.roles.cache.has(role.id)) return

	try {
		await newMember.roles.add(role, 'Re-adding role removed by Bloxlink')
	} catch (error) {
		console.error(`Failed to re-add ${PROTECTED_ROLE_NAME} to ${newMember.user.tag}:`, error)
		return
	}

	const channel = newMember.guild.channels.cache.find(c => c.name === 'botcommands' && c.isTextBased())
	if (channel)
		channel.send(`${newMember} Oops bloxlink removed your role, I added it back!`).catch(() => {})
})

client.login(process.env.DISCORD_TOKEN);
connection.connect()

process.on('unhandledRejection', error => {
	console.error('Unhandled promise rejection:', error);
});