const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits, MessageFlags } = require('discord.js')
const suggestionHandler = require('../database/suggestionHandler.js')
const { classify } = require('./trainFilter.js')
const roadmap = require('./roadmap.js')

const FORUM_NAME = 'suggestions'
const BANNED_ROLE_NAME = 'Suggestions Banned'
const LOG_CHANNEL_NAME = 'bot-logs'
const BAN_DAYS = [null, 7, 30] // strike 1 warns, 2 and 3 ban for this many days, 4+ is permanent

const isSuggestionThread = thread => thread?.parent?.type === ChannelType.GuildForum && thread.parent.name === FORUM_NAME
const findRole = guild => guild.roles.cache.find(role => role.name === BANNED_ROLE_NAME)
const findLog = guild => guild.channels.cache.find(channel => channel.name === LOG_CHANNEL_NAME && channel.isTextBased())
const dm = (user, content) => user.send(content).then(() => true, () => false)

function log(guild, embed, buttons = []) {
    const channel = findLog(guild)
    if (!channel) return console.error(`No #${LOG_CHANNEL_NAME} channel in ${guild.name}`)
    const components = buttons.length ? [new ActionRowBuilder().addComponents(buttons)] : []
    return channel.send({ embeds: [embed], components }).catch(console.error)
}

// Buttons only carry a fixed customId, so the log embed footer holds the ids the buttons act on
const postEmbed = (thread, body) => new EmbedBuilder()
    .setTitle(thread.name)
    .setDescription(body?.slice(0, 2000) || '*No text*')
    .addFields({ name: 'Author', value: `<@${thread.ownerId}>` })
    .setFooter({ text: `user:${thread.ownerId} post:${thread.id}` })
    .setTimestamp()

exports.parseLogFooter = message => {
    const [, userId, threadId] = message.embeds[0]?.footer?.text.match(/user:(\d+) post:(\d+)/) ?? []
    return { userId, threadId }
}

const button = (customId, label, style) => new ButtonBuilder().setCustomId(customId).setLabel(label).setStyle(style)

async function setBanRole(guild, userId, banned, reason) {
    const role = findRole(guild)
    if (!role) return console.error(`No ${BANNED_ROLE_NAME} role in ${guild.name}`)
    const member = await guild.members.fetch(userId).catch(() => null)
    if (!member) return // left the server; the threadCreate check catches them if they rejoin
    await (banned ? member.roles.add(role, reason) : member.roles.remove(role, reason)).catch(console.error)
}

exports.issueStrike = async (guild, userId, reason, moderatorId, threadId = null) => {
    const number = await suggestionHandler.countStrikes(userId, guild.id) + 1
    const days = number <= BAN_DAYS.length ? BAN_DAYS[number - 1] : 'permanent'
    const id = await suggestionHandler.addStrike(userId, guild.id, reason, moderatorId, threadId, days)

    let penalty = 'This is a warning.'
    if (days === 'permanent') penalty = 'You are permanently banned from posting suggestions.'
    else if (days) penalty = `You are banned from posting suggestions until <t:${Math.floor(Date.now() / 1000) + days * 86400}:f>.`
    if (days) await setBanRole(guild, userId, true, `Suggestion strike ${number}`)

    const user = await guild.client.users.fetch(userId)
    const dmSent = await dm(user, `You received suggestion strike ${number} in ${guild.name}: ${reason}\n${penalty}\nIf you think this is a mistake, you can appeal by opening a moderation ticket.`)

    await log(guild, new EmbedBuilder()
        .setColor('#FF470F')
        .setTitle(`Strike #${id}: strike ${number} for ${user.tag}`)
        .setDescription(`${user}: ${reason}\n${penalty}${dmSent ? '' : '\n⚠️ Could not DM the user.'}`)
        .addFields({ name: 'Moderator', value: `<@${moderatorId}>` })
        .setTimestamp())
    return { id, number, penalty, dmSent }
}

exports.revokeStrike = async (guild, strike) => {
    await suggestionHandler.revoke(strike.id, guild.id)
    if (!await suggestionHandler.hasActiveBan(strike.user, guild.id))
        await setBanRole(guild, strike.user, false, `Suggestion strike #${strike.id} revoked`)
    const user = await guild.client.users.fetch(strike.user).catch(() => null)
    if (user) await dm(user, `One of your suggestion strikes in ${guild.name} was revoked. Use /strikes to see where you stand.`)
}

exports.liftExpiredBans = async client => {
    for (const strike of await suggestionHandler.expiredBans()) {
        await suggestionHandler.markLifted(strike.id)
        const guild = client.guilds.cache.get(strike.guild)
        if (guild && !await suggestionHandler.hasActiveBan(strike.user, strike.guild)) {
            await setBanRole(guild, strike.user, false, 'Suggestion ban expired')
            const user = await client.users.fetch(strike.user).catch(() => null)
            if (user) await dm(user, `Your suggestion ban in ${guild.name} has ended, you can post suggestions again.`)
        }
    }
}

exports.removeTrainPost = async (thread, starter) => {
    starter ??= await thread.fetchStarterMessage().catch(() => null)
    const copy = `**${thread.name}**\n${starter?.content ?? ''}`.slice(0, 1500)
    await thread.delete('Train suggestion')
    const user = await thread.client.users.fetch(thread.ownerId)
    await dm(user, `Your suggestion was removed because we don't accept train suggestions: all upcoming trains are on the public loco list, see the pinned post in <#${thread.parentId}>.\nHere is a copy of your post:\n>>> ${copy}`)
}

// Returns true if the post was removed
exports.checkThread = async (thread, isEdit = false) => {
    if (!isSuggestionThread(thread)) return false
    const { guild } = thread
    const owner = await guild.members.fetch(thread.ownerId).catch(() => null)
    const exempt = owner?.permissions.has(PermissionFlagsBits.ModerateMembers)

    if (!exempt && !isEdit && await suggestionHandler.hasActiveBan(thread.ownerId, guild.id)) {
        // the role is normally enough, this catches members who left and rejoined to lose it
        await thread.delete('Author is banned from suggestions')
        await setBanRole(guild, thread.ownerId, true, 'Re-applying suggestion ban')
        if (owner) await dm(owner.user, `You are currently banned from posting suggestions in ${guild.name}, so your post was removed.`)
        return true
    }

    const starter = await thread.fetchStarterMessage().catch(() => null)
    const body = starter?.content ?? ''
    const verdict = exempt ? null : classify(thread.name, body, await suggestionHandler.listTerms(guild.id))
    if (verdict) {
        // a loco that is already on the roadmap gets pointed there instead of removed
        const planned = await roadmap.findMatches(`${thread.name}\n${body}`, { vehiclesOnly: true })
        if (planned.length) {
            if (!isEdit) await roadmap.reply(thread, planned)
            return false
        }
    }
    if (verdict === 'block') {
        const embed = postEmbed(thread, starter?.content).setColor('#FF470F').setAuthor({ name: 'Train suggestion removed automatically' })
        await exports.removeTrainPost(thread, starter)
        await log(guild, embed, [button('suggestion_strike', 'Give strike', ButtonStyle.Danger), button('suggestion_ignore', 'No strike', ButtonStyle.Secondary)])
        return true
    }
    if (verdict === 'review' && !isEdit)
        await log(guild, postEmbed(thread, starter?.content).setColor('#FFA500').setAuthor({ name: 'Possible train suggestion' }).setURL(thread.url), [
            button('suggestion_delete', 'Remove', ButtonStyle.Primary),
            button('suggestion_delete_strike', 'Remove + strike', ButtonStyle.Danger),
            button('suggestion_ignore', 'Ignore', ButtonStyle.Secondary),
        ])
    if (!isEdit) await roadmap.reply(thread, await roadmap.findMatches(thread.name))
    return false
}

// Shared by the mod-log buttons
exports.handleLogButton = async (interaction, { remove, strike }) => {
    if (!interaction.memberPermissions.has(PermissionFlagsBits.ModerateMembers))
        return interaction.reply({ content: 'You are not allowed to do this.', flags: MessageFlags.Ephemeral })
    await interaction.deferUpdate()
    const { userId, threadId } = exports.parseLogFooter(interaction.message)
    const results = []
    if (remove) {
        const thread = await interaction.guild.channels.fetch(threadId).catch(() => null)
        if (thread) {
            await exports.removeTrainPost(thread)
            results.push('removed the post')
        } else results.push('the post was already gone')
    }
    if (strike) {
        const { number } = await exports.issueStrike(interaction.guild, userId, 'Train suggestion', interaction.user.id, threadId)
        results.push(`gave strike ${number}`)
    }
    await interaction.editReply({ content: `${interaction.user} ${results.join(' and ') || 'took no action'}.`, components: [] })
}

exports.isSuggestionThread = isSuggestionThread
