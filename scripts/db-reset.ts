import { closeDb, resetDb } from '../src/server/db'

resetDb()
closeDb()
console.info('LankaPrint assessment database reset and seeded.')
