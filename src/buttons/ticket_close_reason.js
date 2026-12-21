const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle } = require('discord.js')

module.exports = {
    data: {
        name: 'ticket_close_reason'
    },
    async execute(interaction) {
        const modal = new ModalBuilder()
            .setCustomId('ticket_close_reason_modal')
            .setTitle('Close ticket')
            .addLabelComponents(new LabelBuilder()
                .setLabel('Reason')
                .setTextInputComponent(new TextInputBuilder()
                    .setCustomId('reason')
                    .setStyle(TextInputStyle.Paragraph)
                    .setMaxLength(1000)))
        await interaction.showModal(modal)
    }
}
