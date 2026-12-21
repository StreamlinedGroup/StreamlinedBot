const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags, InteractionContextType } = require('discord.js')
const ticketBlacklistHandler = require('./../database/ticketBlacklistHandler.js')

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ticketblacklist')
        .setDescription('Manage who is blocked from opening tickets')
        .setContexts(InteractionContextType.Guild)
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addSubcommand(subcommand =>
            subcommand
                .setName('add')
                .setDescription('Block a user from opening tickets')
                .addUserOption(option => option.setName('user').setDescription('User to blacklist').setRequired(true))
                .addStringOption(option => option.setName('reason').setDescription('Reason for the blacklist').setMaxLength(1000).setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('remove')
                .setDescription('Allow a user to open tickets again')
                .addUserOption(option => option.setName('user').setDescription('User to remove from the blacklist').setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('list')
                .setDescription('List blacklisted users')),
    async execute(interaction) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral })
        const user = interaction.options.getUser('user')
        switch (interaction.options.getSubcommand()) {
        case 'add':
            await ticketBlacklistHandler.add(user.id, interaction.guild.id, interaction.options.getString('reason'), interaction.user.id)
            await interaction.editReply(`${user} can no longer open tickets.`)
            break
        case 'remove':
            if (await ticketBlacklistHandler.remove(user.id, interaction.guild.id))
                await interaction.editReply(`${user} can open tickets again.`)
            else
                await interaction.editReply(`${user} is not blacklisted.`)
            break
        case 'list':
            const entries = await ticketBlacklistHandler.list(interaction.guild.id)
            const lines = entries.map(entry => `<@${entry.id}> by <@${entry.moderator}> <t:${Math.floor(new Date(entry.date) / 1000)}:d>${entry.reason ? `: ${entry.reason}` : ''}`)
            const embed = new EmbedBuilder()
                .setColor('#FF470F')
                .setTitle('Ticket blacklist')
                .setDescription(lines.join('\n').slice(0, 4096) || 'Nobody is blacklisted.')
            await interaction.editReply({ embeds: [embed] })
            break
        }
    }
}
