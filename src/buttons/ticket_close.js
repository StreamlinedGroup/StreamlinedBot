const { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require('discord.js')

module.exports = {
    data: {
        name: 'ticket_close'
    },
    async execute(interaction) {
        const actionRow = new ActionRowBuilder()
            .addComponents(new ButtonBuilder().setLabel('Close ticket').setEmoji('⚠️').setCustomId('ticket_close_confirm').setStyle(ButtonStyle.Danger))
        await interaction.reply({ content: 'Are you sure you want to close this ticket?', components: [actionRow], flags: MessageFlags.Ephemeral })
    }
}
