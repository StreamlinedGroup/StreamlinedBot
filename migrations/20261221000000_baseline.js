// Tables as they existed before migrations were introduced.
// IF NOT EXISTS makes this a no-op on the existing database and a full setup on a fresh one.
const tables = [
`CREATE TABLE IF NOT EXISTS \`boosters\` (
  \`discordid\` int(64) NOT NULL,
  \`robloxid\` int(64) NOT NULL,
  \`time\` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  \`active\` tinyint(1) DEFAULT 0,
  PRIMARY KEY (\`discordid\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci`,
`CREATE TABLE IF NOT EXISTS \`photocontest\` (
  \`id\` varchar(255) NOT NULL,
  \`messageid\` varchar(255) DEFAULT NULL,
  \`guild\` varchar(255) DEFAULT NULL,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci`,
`CREATE TABLE IF NOT EXISTS \`players\` (
  \`id\` int(11) NOT NULL AUTO_INCREMENT,
  \`userid\` varchar(255) NOT NULL,
  \`discordid\` varchar(255) NOT NULL,
  \`active\` tinyint(1) DEFAULT 0,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci`,
`CREATE TABLE IF NOT EXISTS \`settings\` (
  \`stringKey\` varchar(255) NOT NULL,
  \`value\` varchar(255) NOT NULL,
  \`guild\` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci`,
`CREATE TABLE IF NOT EXISTS \`strikes\` (
  \`id\` int(11) NOT NULL AUTO_INCREMENT,
  \`guild\` varchar(255) DEFAULT NULL,
  \`user\` varchar(255) DEFAULT NULL,
  \`reason\` text DEFAULT NULL,
  \`date\` datetime DEFAULT NULL,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
`CREATE TABLE IF NOT EXISTS \`values\` (
  \`stringKey\` varchar(255) NOT NULL,
  \`value\` varchar(255) NOT NULL,
  PRIMARY KEY (\`stringKey\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci`,
`CREATE TABLE IF NOT EXISTS \`voted\` (
  \`id\` varchar(255) NOT NULL,
  \`messageid\` varchar(255) DEFAULT NULL,
  \`guild\` varchar(255) DEFAULT NULL,
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb3 COLLATE=utf8mb3_general_ci`,
]

exports.up = async knex => {
    for (const sql of tables) await knex.raw(sql)
}

exports.down = async () => {}
