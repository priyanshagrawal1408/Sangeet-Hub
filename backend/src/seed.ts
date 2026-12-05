import 'dotenv/config';
import { seedDevUsers } from './store';

async function main() {
  await seedDevUsers();
  console.log('Development seed prepared. Use an organizer or guest account from environment variables.');
}

main();
