const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, SlashCommandBuilder, PermissionFlagsBits, MessageFlags, InteractionContextType } = require('discord.js')

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ticketpanel')
        .setDescription('Post the ticket panel in this channel')
        .setContexts(InteractionContextType.Guild)
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    async execute(interaction) {
        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder().setLabel('Moderation').setEmoji('🛡️').setCustomId('ticket_moderation').setStyle(ButtonStyle.Primary),
                new ButtonBuilder().setLabel('Make a suggestion').setEmoji('💡').setCustomId('ticket_suggestion').setStyle(ButtonStyle.Secondary),
                new ButtonBuilder().setLabel('Make a bug report').setEmoji('🐛').setCustomId('ticket_bugreport').setStyle(ButtonStyle.Secondary),
            )
        const embed = new EmbedBuilder()
            .setColor('#57F287')
            .setTitle('Contact a moderator')
            .setDescription('If you need to report a discord related issue, feel free to open a ticket and a moderator will get to you as soon as possible.')
        await interaction.channel.send({ embeds: [embed], components: [actionRow] })
        await interaction.reply({ content: 'Ticket panel posted!', flags: MessageFlags.Ephemeral })
    }
}
