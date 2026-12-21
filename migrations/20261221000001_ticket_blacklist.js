exports.up = knex => knex.schema.createTable('ticket_blacklist', table => {
    table.charset('utf8mb4') // reasons may contain emoji
    table.string('id', 20).notNullable()
    table.string('guild', 20).notNullable()
    table.string('reason', 1000)
    table.string('moderator', 20).notNullable()
    table.timestamp('date').notNullable().defaultTo(knex.fn.now())
    table.primary(['id', 'guild'])
})

exports.down = knex => knex.schema.dropTable('ticket_blacklist')
