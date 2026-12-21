const fs = require('node:fs');
const path = require('node:path');
const { Client, Collection, GatewayIntentBits, MessageFlags } = require('discord.js');
const connection = require('./src/database/connection.js')
const express = require('express')
const { createProxyMiddleware } = require('http-proxy-middleware');
require('dotenv').config();

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildMembers] });

const app = express()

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

const proxy = createProxyMiddleware({
	target: 'https://discord.com/api', // target host with the same base path
});

app.get('/', (_req, res) => {
	res.redirect('https://playstreamlined.com')
})

client.once('clientReady', () => {
    console.log(`Logged in as ${client.user.tag}!`)
	// Cache all members so guildMemberUpdate has the old role state to compare against
	client.guilds.cache.forEach(guild => guild.members.fetch().catch(console.error))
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

client.on('threadCreate', async thread => {
	if (thread.parent.name == 'suggestions') {
		const suggestionMessage = await thread.fetchStarterMessage();
		if (suggestionMessage) {
			suggestionMessage.react('<:upvote:1074049963123822592>').catch(() => {});
		}
	}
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

app.use('/api', proxy);
app.listen(3000);