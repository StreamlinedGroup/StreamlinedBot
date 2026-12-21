const { ContextMenuCommandBuilder, ApplicationCommandType, PermissionFlagsBits, MessageFlags, InteractionContextType } = require('discord.js')
const suggestions = require('./../utility/suggestions.js')

module.exports = {
    data: new ContextMenuCommandBuilder()
        .setName('Remove train suggestion')
        .setType(ApplicationCommandType.Message)
        .setContexts(InteractionContextType.Guild)
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(interaction) {
        const thread = interaction.channel
        if (!suggestions.isSuggestionThread(thread))
            return interaction.reply({ content: 'Use this on a post in the suggestions forum.', flags: MessageFlags.Ephemeral })
        await interaction.deferReply({ flags: MessageFlags.Ephemeral })
        const { number } = await suggestions.issueStrike(interaction.guild, thread.ownerId, 'Train suggestion', interaction.user.id, thread.id)
        // reply before deleting, the reply lives in the thread
        await interaction.editReply(`Gave <@${thread.ownerId}> strike ${number}, removing the post.`)
        await suggestions.removeTrainPost(thread)
    }
}
