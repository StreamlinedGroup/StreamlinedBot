const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, EmbedBuilder, MessageFlags } = require('discord.js')
const { REASONS, findOpenTicket } = require('./ticket_moderation.js')

const MOD_ROLE_NAME = 'Moderator'
// Max upload size
const MAX_FILE_SIZE = 10 * 1024 * 1024

async function nextTicketNumber(channel) {
    const threads = [...(await channel.threads.fetchActive()).threads.values()]
    let archived
    do {
        archived = await channel.threads.fetchArchived({ type: 'private', limit: 100, before: archived?.threads.last() })
        threads.push(...archived.threads.values())
    } while (archived.hasMore)
    const numbers = threads.map(thread => Number(thread.name.match(/^ticket-(\d+)$/)?.[1] ?? 0))
    return Math.max(0, ...numbers) + 1
}

module.exports = {
    data: {
        name: 'ticket_modal'
    },
    async execute(interaction) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral })
    
        const ownTicket = await findOpenTicket(interaction.channel, interaction.user)
        if (ownTicket)
            return interaction.editReply(`You already have an open ticket: ${ownTicket}`)
        const reason = REASONS.find(r => r.value === interaction.fields.getStringSelectValues('reason')[0])
        const description = interaction.fields.getTextInputValue('description')
        const users = interaction.fields.getSelectedUsers('users')
        const evidence = interaction.fields.getUploadedFiles('evidence')

        const thread = await interaction.channel.threads.create({
            name: `ticket-${await nextTicketNumber(interaction.channel)}`,
            type: ChannelType.PrivateThread,
            invitable: false,
        })
        await thread.members.add(interaction.user)

        const embed = new EmbedBuilder()
            .setColor('#57F287')
            .setTitle('Ticket overview')
            .setAuthor({ name: interaction.user.tag, iconURL: interaction.user.displayAvatarURL() })
            .addFields(
                { name: 'Reason', value: reason.label },
                { name: 'Description', value: description },
                { name: 'Relevant users', value: users?.size ? users.map(u => `${u}`).join(', ') : 'None' },
            )
            .setTimestamp()
        const actionRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder().setLabel('Close').setEmoji('🔒').setCustomId('ticket_close').setStyle(ButtonStyle.Danger),
                new ButtonBuilder().setLabel('Close with reason').setEmoji('🔒').setCustomId('ticket_close_reason').setStyle(ButtonStyle.Danger),
            )
        const modRole = reason.pingMods && interaction.guild.roles.cache.find(role => role.name === MOD_ROLE_NAME)
        await thread.send({
            content: `Welcome ${interaction.user}! ${modRole ? `${modRole} ` : ''}A moderator will be with you shortly.`
                + (reason.pingMods && !evidence?.size ? '\nPlease post screenshots or other images as evidence in this thread.' : ''),
            embeds: [embed],
            components: [actionRow],
            allowedMentions: { users: [interaction.user.id], roles: modRole ? [modRole.id] : [] },
        })
        
        const files = evidence?.filter(file => file.size <= MAX_FILE_SIZE)
        if (files?.size)
            await thread.send({ content: 'Evidence:', files: files.map(file => file.url) }).catch(() =>
                thread.send('I could not attach the evidence from the form, please post it here.'))
        if (evidence && files.size < evidence.size)
            await thread.send('Some evidence files were larger than 10 MB and were not attached, please post them here.')
        await interaction.editReply(`Your ticket has been created: ${thread}`)
    }
}
