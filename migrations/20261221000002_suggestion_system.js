exports.up = async knex => {
    await knex.schema.createTable('suggestion_strikes', table => {
        table.charset('utf8mb4') // reasons may contain emoji
        table.increments('id')
        table.string('user', 20).notNullable()
        table.string('guild', 20).notNullable()
        table.string('moderator', 20).notNullable()
        table.string('reason', 1000)
        table.string('thread', 20)
        table.timestamp('date').notNullable().defaultTo(knex.fn.now())
        table.datetime('ban_until') // null = warning only, 9999-12-31 = permanent
        table.boolean('lifted').notNullable().defaultTo(false)
        table.boolean('revoked').notNullable().defaultTo(false)
        table.index(['guild', 'user'])
    })
    await knex.schema.createTable('suggestion_filter', table => {
        table.charset('utf8mb4')
        table.string('guild', 20).notNullable()
        table.string('term', 100).notNullable()
        table.primary(['guild', 'term'])
    })
}

exports.down = async knex => {
    await knex.schema.dropTable('suggestion_filter')
    await knex.schema.dropTable('suggestion_strikes')
}
