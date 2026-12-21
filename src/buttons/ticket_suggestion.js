const { MessageFlags, ChannelType } = require('discord.js')

module.exports = {
    data: {
        name: 'ticket_suggestion'
    },
    async execute(interaction) {
        const forum = interaction.guild.channels.cache.find(channel => channel.type === ChannelType.GuildForum && channel.name === 'suggestions')
        await interaction.reply({ content: forum ? `Suggestions go in ${forum}, please read the pinned rules first!` : 'We are currently not accepting suggestions, sorry!', flags: MessageFlags.Ephemeral })
    }
}
