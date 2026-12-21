const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags, InteractionContextType } = require('discord.js')
const suggestionHandler = require('./../database/suggestionHandler.js')
const suggestions = require('./../utility/suggestions.js')

const describe = strike => {
    const status = strike.revoked ? ' (revoked)' : ''
    const ban = !strike.ban_until ? 'warning' : new Date(strike.ban_until).getFullYear() === 9999 ? 'permanent ban' : `ban until <t:${Math.floor(new Date(strike.ban_until) / 1000)}:d>`
    return `#${strike.id} <t:${Math.floor(new Date(strike.date) / 1000)}:d> ${ban}${status} by <@${strike.moderator}>${strike.reason ? `: ${strike.reason}` : ''}`
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('suggestion')
        .setDescription('Manage the suggestions forum')
        .setContexts(InteractionContextType.Guild)
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addSubcommandGroup(group => group
            .setName('strike')
            .setDescription('Suggestion strikes: 1 warning, 2 week ban, 3 month ban, 4 permanent ban')
            .addSubcommand(subcommand => subcommand
                .setName('add')
                .setDescription('Give a user a suggestion strike')
                .addUserOption(option => option.setName('user').setDescription('User to strike').setRequired(true))
                .addStringOption(option => option.setName('reason').setDescription('Which rule they broke').setMaxLength(1000).setRequired(true)))
            .addSubcommand(subcommand => subcommand
                .setName('revoke')
                .setDescription('Revoke a strike, lifting its ban')
                .addIntegerOption(option => option.setName('id').setDescription('Strike id, see /suggestion strike history').setRequired(true)))
            .addSubcommand(subcommand => subcommand
                .setName('history')
                .setDescription('Show the suggestion strikes of a user')
                .addUserOption(option => option.setName('user').setDescription('User to look up').setRequired(true))))
        .addSubcommandGroup(group => group
            .setName('filter')
            .setDescription('Loco names and codes that get a suggestion removed')
            .addSubcommand(subcommand => subcommand
                .setName('add')
                .setDescription('Block a loco name or code')
                .addStringOption(option => option.setName('term').setDescription('Name or code, e.g. VIRM').setMaxLength(100).setRequired(true)))
            .addSubcommand(subcommand => subcommand
                .setName('remove')
                .setDescription('Unblock a loco name or code')
                .addStringOption(option => option.setName('term').setDescription('Name or code').setMaxLength(100).setRequired(true)))
            .addSubcommand(subcommand => subcommand
                .setName('list')
                .setDescription('List blocked loco names and codes'))),
    async execute(interaction) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral })
        const { guild, options } = interaction
        const user = options.getUser('user')
        const term = options.getString('term')?.trim()
        switch (`${options.getSubcommandGroup()} ${options.getSubcommand()}`) {
        case 'strike add': {
            const { id, number, penalty, dmSent } = await suggestions.issueStrike(guild, user.id, options.getString('reason'), interaction.user.id)
            await interaction.editReply(`Gave ${user} strike ${number} (#${id}). ${penalty}${dmSent ? '' : '\nCould not DM them.'}`)
            break
        }
        case 'strike revoke': {
            const strike = await suggestionHandler.getStrike(options.getInteger('id'), guild.id)
            if (!strike || strike.revoked)
                return interaction.editReply('No active strike with that id.')
            await suggestions.revokeStrike(guild, strike)
            await interaction.editReply(`Revoked strike #${strike.id} of <@${strike.user}>.`)
            break
        }
        case 'strike history': {
            const strikes = await suggestionHandler.history(user.id, guild.id)
            const embed = new EmbedBuilder()
                .setColor('#FF470F')
                .setTitle(`Suggestion strikes of ${user.tag}`)
                .setDescription(strikes.map(describe).join('\n').slice(0, 4096) || 'No strikes.')
            await interaction.editReply({ embeds: [embed] })
            break
        }
        case 'filter add':
            await suggestionHandler.addTerm(guild.id, term)
            await interaction.editReply(`Suggestions mentioning \`${term}\` in the title are now removed, and in the text sent for review.`)
            break
        case 'filter remove':
            await interaction.editReply(await suggestionHandler.removeTerm(guild.id, term) ? `Removed \`${term}\`.` : `\`${term}\` was not in the filter.`)
            break
        case 'filter list': {
            const terms = await suggestionHandler.listTerms(guild.id)
            await interaction.editReply(terms.length ? terms.map(t => `\`${t}\``).join(', ').slice(0, 2000) : 'The filter is empty.')
            break
        }
        }
    }
}
