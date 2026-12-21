const { EmbedBuilder, MessageFlags } = require('discord.js')

async function getTicketOpener(thread) {
    const firstMessages = await thread.messages.fetch({ after: thread.id, limit: 5 })
    return firstMessages.reverse().find(message => message.mentions.users.size)?.mentions.users.first()
}

async function closeTicket(interaction, reason) {
    await interaction.reply({ content: 'Closing ticket...', flags: MessageFlags.Ephemeral })
    const embed = new EmbedBuilder()
        .setColor('#FF470F')
        .setTitle('Ticket closed')
        .setDescription(`Closed by ${interaction.user}`)
        .setTimestamp()
    if (reason) embed.addFields({ name: 'Reason', value: reason })
    await interaction.channel.send({ embeds: [embed] })

    const user = await getTicketOpener(interaction.channel)
    if (user)
        await user.send(`Your ticket **${interaction.channel.name}** in ${interaction.guild.name} has been closed.${reason ? `\nReason: ${reason}` : ''}`).catch(() => {
            interaction.followUp({ content: `I could not send a DM to ${user}, their DMs are closed!`, flags: MessageFlags.Ephemeral })
        })
    await interaction.channel.setLocked(true)
    await interaction.channel.setArchived(true)
}

module.exports = {
    closeTicket,
    getTicketOpener,
    data: {
        name: 'ticket_close_confirm'
    },
    async execute(interaction) {
        await closeTicket(interaction)
    }
}
