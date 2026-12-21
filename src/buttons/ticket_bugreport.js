const { MessageFlags } = require('discord.js')

module.exports = {
    data: {
        name: 'ticket_bugreport'
    },
    async execute(interaction) {
        const bugChannel = interaction.guild.channels.cache.find(channel => channel.name === 'bug-reports')
        await interaction.reply({ content: `Please report bugs in ${bugChannel ?? '#bug-reports'}!`, flags: MessageFlags.Ephemeral })
    }
}
