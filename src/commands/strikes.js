const { SlashCommandBuilder, EmbedBuilder, MessageFlags, InteractionContextType } = require('discord.js')
const suggestionHandler = require('./../database/suggestionHandler.js')

const timestamp = (date, style) => `<t:${Math.floor(new Date(date) / 1000)}:${style}>`

module.exports = {
    data: new SlashCommandBuilder()
        .setName('strikes')
        .setDescription('See your own suggestion strikes')
        .setContexts(InteractionContextType.Guild),
    async execute(interaction) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral })
        const strikes = (await suggestionHandler.history(interaction.user.id, interaction.guild.id)).filter(strike => !strike.revoked)
        const activeBan = strikes.find(strike => !strike.lifted && strike.ban_until && new Date(strike.ban_until) > new Date())

        let status = 'You can post suggestions.'
        if (activeBan) status = new Date(activeBan.ban_until).getFullYear() === 9999
            ? 'You are permanently banned from posting suggestions.'
            : `You are banned from posting suggestions until ${timestamp(activeBan.ban_until, 'f')}.`

        // moderator is left out on purpose so users don't go after the mod who struck them
        const lines = strikes.map((strike, i) => `**Strike ${i + 1}** ${timestamp(strike.date, 'd')}${strike.reason ? `: ${strike.reason}` : ''}`)
        const embed = new EmbedBuilder()
            .setColor(activeBan ? '#FF470F' : '#57F287')
            .setTitle('Your suggestion strikes')
            .setDescription(`${status}\n\n${lines.join('\n') || 'You have no strikes.'}`.slice(0, 4096))
            .setFooter({ text: 'Strike 1 is a warning, 2 is a week ban, 3 a month ban, 4 permanent. Appeal through a moderation ticket.' })
        await interaction.editReply({ embeds: [embed] })
    }
}
