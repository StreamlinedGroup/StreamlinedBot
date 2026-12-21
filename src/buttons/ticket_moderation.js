const { MessageFlags, FileUploadBuilder, ModalBuilder, LabelBuilder, StringSelectMenuBuilder, TextInputBuilder, TextInputStyle, UserSelectMenuBuilder } = require('discord.js')
const { getTicketOpener } = require('./ticket_close_confirm.js')
const ticketBlacklistHandler = require('./../database/ticketBlacklistHandler.js')

const REASONS = [
    { label: 'Scammer', description: 'Steam scam, Roblox scam, etc.', value: 'scammer', pingMods: true },
    { label: 'Harassment', description: 'A user is harassing you in the server', value: 'harassment', pingMods: true },
    { label: 'Rule breaking', description: 'A user is breaking the rules', value: 'rulebreaking', pingMods: true },
    { label: 'Question for the mods', description: 'You have a question', value: 'question', pingMods: false },
    { label: 'Other', description: 'Other moderation issues not mentioned above', value: 'other', pingMods: false },
]

async function findOpenTicket(channel, user) {
    const openTickets = (await channel.threads.fetchActive()).threads.filter(thread => /^ticket-\d+$/.test(thread.name))
    const openers = await Promise.all(openTickets.map(getTicketOpener))
    return [...openTickets.values()].find((thread, i) => openers[i]?.id === user.id)
}

module.exports = {
    REASONS,
    findOpenTicket,
    data: {
        name: 'ticket_moderation'
    },
    async execute(interaction) {
        if (await ticketBlacklistHandler.getEntry(interaction.user.id, interaction.guild.id))
            return interaction.reply({ content: 'You are blacklisted from opening tickets.', flags: MessageFlags.Ephemeral })

        const ownTicket = await findOpenTicket(interaction.channel, interaction.user)
        if (ownTicket)
            return interaction.reply({ content: `You already have an open ticket: ${ownTicket}`, flags: MessageFlags.Ephemeral })

        const modal = new ModalBuilder()
            .setCustomId('ticket_modal')
            .setTitle('Contact the moderators')
            .addLabelComponents(
                new LabelBuilder()
                    .setLabel('Reason for contact')
                    .setStringSelectMenuComponent(new StringSelectMenuBuilder()
                        .setCustomId('reason')
                        .setPlaceholder('Select a reason')
                        .addOptions(REASONS.map(({ label, description, value }) => ({ label, description, value })))),
                new LabelBuilder()
                    .setLabel('Description')
                    .setTextInputComponent(new TextInputBuilder()
                        .setCustomId('description')
                        .setStyle(TextInputStyle.Paragraph)
                        .setMaxLength(1000)),
                new LabelBuilder()
                    .setLabel('Relevant users')
                    .setDescription('Optional')
                    .setUserSelectMenuComponent(new UserSelectMenuBuilder()
                        .setCustomId('users')
                        .setRequired(false)
                        .setMaxValues(10)),
                new LabelBuilder()
                    .setLabel('Evidence')
                    .setDescription('Optional: screenshots or other images')
                    .setFileUploadComponent(new FileUploadBuilder()
                        .setCustomId('evidence')
                        .setRequired(false)
                        .setMaxValues(10)),
            )
        await interaction.showModal(modal)
    }
}
