const { MessageFlags } = require('discord.js')

module.exports = {
    data: {
        name: 'ticket_suggestion'
    },
    async execute(interaction) {
        await interaction.reply({ content: 'We are currently not accepting suggestions, sorry!', flags: MessageFlags.Ephemeral })
    }
}
