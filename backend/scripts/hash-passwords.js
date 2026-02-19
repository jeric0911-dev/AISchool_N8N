const bcrypt = require('bcryptjs');

// Sample passwords from the screenshot
const passwords = [
  '24242424', // evrent1
  '25252525', // evrent2
  '26262626', // evrent3
  '27272727', // evrent4
  '28282828'  // evrent5
];

console.log('Generating bcrypt hashes for sample passwords:');
console.log('==============================================');

passwords.forEach((password, index) => {
  const hash = bcrypt.hashSync(password, 12);
  console.log(`Password ${password} (User ${index + 1}):`);
  console.log(`Hash: ${hash}`);
  console.log('');
});

console.log('Copy these hashes to replace the placeholder in sample_users.sql');
